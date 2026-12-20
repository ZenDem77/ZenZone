import { Client } from '@colyseus/sdk';
import { SignJWT } from 'jose';
import { CONFIG } from '../../data/config.js';
import { ServerEnv } from '../src/ServerEnv.js';
import { AdminClient } from '../src/persistence/AdminClient.js';
import { CharacterStore } from '../src/persistence/CharacterStore.js';
import { LobbyRegistry } from '../src/social/LobbyRegistry.js';

const option = (name, fallback) => {
  const index = process.argv.indexOf(`--${name}`);
  return index === -1 ? fallback : process.argv[index + 1];
};
const names = [option('a', null), option('b', null)];
const url = option('url', `http://localhost:${CONFIG.net.server.port}`);
const skipExpiry = process.argv.includes('--skip-expiry');
if (names.includes(null)) {
  console.error('Usage: node server/scripts/test-social.mjs --a <test account> --b <second account> [--skip-expiry]  (server running with SUPABASE_JWT_SECRET=test-secret; only account a gets a temporary slot 3)');
  process.exit(1);
}

ServerEnv.loadLocalFile();
const env = ServerEnv.read();
const db = AdminClient.create(env);
const store = new CharacterStore(db);
const ids = [];
for (const name of names) {
  const { data } = await db.from('profiles').select('user_id').ilike('username', name).maybeSingle();
  if (!data) throw new Error(`no profile ${name}`);
  ids.push(data.user_id);
}
const [idA, idB] = ids;
if (await store.get(idA, 3)) throw new Error(`${names[0]} already has slot 3; this test only uses an empty slot`);

let failures = 0;
const check = (label, ok, detail = '') => {
  if (!ok) failures++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${detail ? `  (${detail})` : ''}`);
};
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const token = (userId) => new SignJWT({ role: 'authenticated' }).setProtectedHeader({ alg: 'HS256' }).setSubject(userId)
  .setIssuer(`${env.supabaseUrl}/auth/v1`).setAudience('authenticated').setIssuedAt().setExpirationTime('10m')
  .sign(new TextEncoder().encode('test-secret'));

const join = async (userId) => {
  const client = new Client(url);
  client.auth.token = await token(userId);
  const room = await client.joinOrCreate(CONFIG.net.homeRoom, { protocolVersion: CONFIG.net.protocolVersion });
  const peer = { client, room, userId, inbox: [], players: new Map(), lobby: undefined, replies: new Map(), next: 1, closedCode: null };
  ['welcome', 'pong', 'incoming', 'requestClosed'].forEach((type) => room.onMessage(type, (message) => peer.inbox.push({ type, message })));
  room.onMessage('players', (list) => list.forEach((entry) => peer.players.set(entry.userId, entry)));
  room.onMessage('player', (entry) => peer.players.set(entry.userId, entry));
  room.onMessage('lobby', (message) => { peer.lobby = message.lobby; peer.inbox.push({ type: 'lobby', message }); });
  room.onMessage('reply', (reply) => peer.replies.get(reply.id)?.(reply));
  room.onLeave((code) => { peer.closedCode = code; });
  peer.ask = (type, payload = {}) => new Promise((resolve) => {
    const id = peer.next++;
    peer.replies.set(id, resolve);
    room.send('request', { ...payload, type, id });
  });
  peer.take = async (type, predicate = () => true, ms = 3000) => {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      const index = peer.inbox.findIndex((entry) => entry.type === type && predicate(entry.message));
      if (index !== -1) return peer.inbox.splice(index, 1)[0].message;
      await wait(20);
    }
    return null;
  };
  peer.statusOf = (userId) => peer.players.get(userId)?.status;
  peer.until = async (predicate, ms = 3000) => {
    const end = Date.now() + ms;
    while (!predicate() && Date.now() < end) await wait(20);
    return predicate();
  };
  await peer.until(() => peer.players.size > 0 && peer.lobby !== undefined);
  return peer;
};

const lobbies = new LobbyRegistry();
const lobby = lobbies.create('boss', 'h');
['m1', 'm2'].forEach((member) => lobbies.add(lobby, member));
check('lobby counts pending invites toward 4', lobbies.isFull(lobby, 1) && !lobbies.isFull(lobby, 0));
check('host leaving disbands the lobby', lobbies.remove('h').disbanded && lobbies.of('m1') === null);

let a = await join(idA);
let b = await join(idB);
try {
  check('player list has both players', a.players.has(idB) && b.players.has(idA), `${a.players.size} players`);
  check('both show online', await a.until(() => a.statusOf(idB) === 'online') && b.statusOf(idA) === 'online');
  check('list carries pvp wins and losses', Number.isInteger(a.players.get(idB)?.wins) && Number.isInteger(a.players.get(idB)?.losses));

  let reply = await a.ask('challenge', { userId: idA });
  check('cannot challenge yourself', reply.error === 'selfInvite');
  reply = await a.ask('challenge', { userId: idB });
  const incoming = await b.take('incoming');
  check('pvp request reaches the target', reply.ok && incoming?.kind === 'pvp' && incoming.from.userId === idA, `expires in ${incoming?.expiresIn?.toFixed(1)}s`);
  reply = await a.ask('challenge', { userId: idB });
  check('duplicate request refused', reply.error === 'alreadyInvited');
  await b.ask('respond', { requestId: incoming.id, accept: false });
  const declined = await a.take('requestClosed');
  check('decline tells the sender', declined?.reason === 'declined' && declined.outgoing === true);

  reply = await a.ask('invite', { userId: idB });
  const invite = await b.take('incoming');
  check('boss invite creates a lobby for the host', reply.ok && reply.data.lobby.hostId === idA && a.lobby?.kind === 'boss');
  check('host shows in lobby', await b.until(() => b.statusOf(idA) === 'lobby'));
  reply = await b.ask('challenge', { userId: idA });
  check('busy player cannot be challenged', reply.error === 'playerBusy');
  reply = await b.ask('respond', { requestId: invite.id, accept: true });
  check('accept joins the lobby', reply.ok && reply.data.lobby.members.length === 2 && await b.until(() => b.lobby?.members.length === 2));
  check('host is told it was accepted', (await a.take('requestClosed'))?.reason === 'accepted');
  check('both show in lobby', await a.until(() => a.statusOf(idB) === 'lobby' && a.statusOf(idA) === 'lobby'));
  await b.ask('leaveLobby');
  check('member leaving updates the host', await a.until(() => a.lobby?.members.length === 1) && await a.until(() => a.statusOf(idB) === 'online'));

  await a.ask('invite', { userId: idB });
  const second = await b.take('incoming');
  await a.ask('leaveLobby');
  const cancelled = await b.take('requestClosed');
  check('host leaving cancels its invites', cancelled?.reason === 'cancelled' && cancelled.id === second?.id);
  check('host back online', await b.until(() => b.statusOf(idA) === 'online'));

  await a.ask('challenge', { userId: idB });
  await b.take('incoming');
  await b.room.leave();
  const offline = await a.take('requestClosed');
  check('target going offline closes the request', offline?.reason === 'offline');
  check('offline status broadcast', await a.until(() => a.statusOf(idB) === 'offline'));
  b = await join(idB);
  check('back online', await a.until(() => a.statusOf(idB) === 'online'));

  await a.ask('challenge', { userId: idB });
  const pvp = await b.take('incoming');
  reply = await b.ask('respond', { requestId: pvp.id, accept: true });
  check('accepted pvp request opens a 2-player lobby', reply.ok && reply.data.lobby.kind === 'pvp' && reply.data.lobby.hostId === idA && reply.data.lobby.capacity === 2);
  const replaced = await join(idB);
  check('second login gets its lobby back', replaced.lobby?.kind === 'pvp');
  check('older session is kicked', await b.until(() => b.closedCode === CONFIG.net.closeCodes.elsewhere), `code ${b.closedCode}`);
  b = replaced;
  check('lobby kept after the kick', await a.until(() => a.statusOf(idB) === 'lobby'));
  await a.ask('leaveLobby');
  const disbanded = await b.take('lobby', (message) => message.reason === 'disbanded');
  check('host leaving disbands for the other player', disbanded?.lobby === null && disbanded.name === names[0]);

  await store.create(idA, 3, 'melee');
  const soloClient = new Client(url);
  soloClient.auth.token = await token(idA);
  const solo = await soloClient.create(CONFIG.net.soloRoom, { protocolVersion: CONFIG.net.protocolVersion, slot: 3 });
  check('solo status broadcast', await b.until(() => b.statusOf(idA) === 'solo'));
  await b.ask('invite', { userId: idA });
  const soloInvite = await a.take('incoming');
  check('solo player can be invited', soloInvite?.kind === 'boss');
  let soloClosed = null;
  solo.onLeave((code) => { soloClosed = code; });
  reply = await a.ask('respond', { requestId: soloInvite.id, accept: true });
  check('accepting closes the solo run', reply.ok && await a.until(() => soloClosed === CONFIG.net.closeCodes.replaced), `code ${soloClosed}`);
  const blocked = await soloClient.create(CONFIG.net.soloRoom, { protocolVersion: CONFIG.net.protocolVersion, slot: 3 }).then(() => null, (error) => error.code);
  check('no solo run while in a lobby', blocked === CONFIG.net.closeCodes.inLobby, `code ${blocked}`);
  await b.ask('leaveLobby');
  await a.until(() => a.lobby === null);

  if (!skipExpiry) {
    const sent = await a.ask('challenge', { userId: idB });
    const requestId = sent.data?.requestId;
    await b.take('incoming');
    const started = Date.now();
    const expiredA = await a.take('requestClosed', (message) => message.id === requestId, (CONFIG.net.social.requestExpiry + 3) * 1000);
    const expiredB = await b.take('requestClosed', (message) => message.id === requestId, 2000);
    const seconds = (Date.now() - started) / 1000;
    check(`request expires after ${CONFIG.net.social.requestExpiry}s for both`, expiredA?.reason === 'expired' && expiredB?.reason === 'expired' && Math.abs(seconds - CONFIG.net.social.requestExpiry) < 1, `${seconds.toFixed(1)}s`);
  }
} finally {
  await a.room.leave().catch(() => {});
  await b.room.leave().catch(() => {});
  await wait(800);
  if (await store.get(idA, 3)) await store.remove(idA, 3);
}
console.log(failures ? `\n${failures} check(s) failed` : '\nSocial test passed');
process.exit(failures ? 1 : 0);
