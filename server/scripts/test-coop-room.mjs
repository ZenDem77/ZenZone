import { Client } from '@colyseus/sdk';
import { SignJWT } from 'jose';
import { CONFIG } from '../../data/config.js';
import { COOP_BOSSES } from '../../data/bosses.js';
import { ServerEnv } from '../src/ServerEnv.js';
import { AdminClient } from '../src/persistence/AdminClient.js';
import { CharacterStore } from '../src/persistence/CharacterStore.js';
import { MatchStore } from '../src/persistence/MatchStore.js';
import { CoopResults } from '../src/persistence/CoopResults.js';

const option = (name, fallback) => {
  const index = process.argv.indexOf(`--${name}`);
  return index === -1 ? fallback : process.argv[index + 1];
};
const names = [option('a', null), option('b', null)];
const slotB = Number(option('slot-b', 3));
const url = option('url', `http://localhost:${CONFIG.net.server.port}`);
if (names.includes(null)) {
  console.error('Usage: node server/scripts/test-coop-room.mjs --a <test account> --b <second account> [--slot-b 3]  (server running with SUPABASE_JWT_SECRET=test-secret; account a gets a temporary slot 3, account b\'s slot is only read)');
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
const rowB = async () => (await db.from('characters').select('*').eq('user_id', idB).eq('slot', slotB).maybeSingle()).data;
const before = await rowB();
if (!before) throw new Error(`${names[1]} has no slot ${slotB}`);
const startedAt = new Date().toISOString();

let failures = 0;
const check = (label, ok, detail = '') => {
  if (!ok) failures++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${detail ? `  (${detail})` : ''}`);
};
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const token = (userId) => new SignJWT({ role: 'authenticated' }).setProtectedHeader({ alg: 'HS256' }).setSubject(userId)
  .setIssuer(`${env.supabaseUrl}/auth/v1`).setAudience('authenticated').setIssuedAt().setExpirationTime('10m')
  .sign(new TextEncoder().encode('test-secret'));
const until = async (predicate, ms = 4000) => {
  const end = Date.now() + ms;
  while (!predicate() && Date.now() < end) await wait(25);
  return predicate();
};

const home = async (userId) => {
  const client = new Client(url);
  client.auth.token = await token(userId);
  const room = await client.joinOrCreate(CONFIG.net.homeRoom, { protocolVersion: CONFIG.net.protocolVersion });
  const peer = { client, room, userId, players: new Map(), lobby: undefined, incoming: [], replies: new Map(), next: 1 };
  room.onMessage('players', (list) => list.forEach((entry) => peer.players.set(entry.userId, entry)));
  room.onMessage('player', (entry) => peer.players.set(entry.userId, entry));
  room.onMessage('lobby', ({ lobby }) => { peer.lobby = lobby; });
  room.onMessage('incoming', (request) => peer.incoming.push(request));
  ['welcome', 'pong', 'requestClosed'].forEach((type) => room.onMessage(type, () => {}));
  room.onMessage('reply', (reply) => peer.replies.get(reply.id)?.(reply));
  peer.ask = (type, payload = {}) => new Promise((resolve) => {
    const id = peer.next++;
    const timer = setTimeout(() => resolve({ ok: false, error: 'timeout' }), 8000);
    peer.replies.set(id, (reply) => {
      clearTimeout(timer);
      resolve(reply);
    });
    room.send('request', { ...payload, type, id });
  });
  await until(() => peer.players.size > 0 && peer.lobby !== undefined);
  return peer;
};

const joinCoop = async (userId, roomId) => {
  const client = new Client(url);
  client.auth.token = await token(userId);
  const room = await client.joinById(roomId, { protocolVersion: CONFIG.net.protocolVersion });
  const seat = { room, started: null, snapshots: [], ended: null, bossMaxHp: null, closed: null };
  room.onMessage('coopStarted', (message) => { seat.started = message; });
  room.onMessage('snapshot', (snapshot) => {
    seat.snapshots.push(snapshot);
    snapshot.entries.filter((entry) => entry.type === 'Boss').forEach((entry) => { seat.bossMaxHp = entry.full.maxHp; });
  });
  room.onMessage('coopEnded', (message) => { seat.ended = message; });
  room.onLeave((code) => { seat.closed = code; });
  return seat;
};

const matchIds = new Set();
let a = null;
let b = null;
try {
  await store.create(idA, 3, 'melee');
  const results = new CoopResults(store, new MatchStore(db));
  const recorded = await results.record({ bossId: 'warden', result: 'win', participants: [{ userId: idA, slot: 3, stats: { downed: false, damage: 1 } }] });
  matchIds.add(recorded.matchId);
  const wins = (await db.from('characters').select('coop_bosses_defeated').eq('user_id', idA).eq('slot', 3).single()).data.coop_bosses_defeated;
  check('a win adds to coopBossesDefeated on the slot', wins.warden === 1, JSON.stringify(wins));
  const match = (await db.from('match_participants').select('outcome, slot').eq('match_id', recorded.matchId)).data;
  check('match and participant rows written', match.length === 1 && match[0].outcome === 'win' && match[0].slot === 3);
  check('reward hook runs with nothing granted yet', Array.isArray(recorded.rewards) && recorded.rewards.length === 0);

  a = await home(idA);
  b = await home(idB);
  await a.ask('invite', { userId: idB });
  await until(() => b.incoming.length > 0);
  await b.ask('respond', { requestId: b.incoming[0].id, accept: true });
  check('both in the boss lobby', await until(() => a.lobby?.members.length === 2));
  check('lobby starts with the first boss', a.lobby.bossId === 'warden');
  let reply = await b.ask('setBoss', { bossId: 'warden' });
  check('only the host picks the boss', reply.error === 'notHost');
  reply = await a.ask('pickSlot', { slot: 2 });
  check('cannot pick an empty slot', reply.error === 'noCharacterInSlot');
  reply = await a.ask('setReady', { ready: true });
  check('cannot ready without a slot', reply.error === 'pickSlotFirst');
  await a.ask('pickSlot', { slot: 3 });
  await b.ask('pickSlot', { slot: slotB });
  await a.ask('setReady', { ready: true });
  reply = await a.ask('startRun');
  check('cannot start until everyone is ready', reply.error === 'notAllReady');
  await b.ask('setReady', { ready: true });
  check('lobby shows picks and ready', await until(() => a.lobby.members.every((member) => member.pick && member.ready)));
  reply = await a.ask('startRun');
  const roomId = reply.data?.lobby?.match?.roomId;
  check('host starts the run', reply.ok && typeof roomId === 'string');
  check('both show in a match', await until(() => a.players.get(idB)?.status === 'match' && b.players.get(idA)?.status === 'match'));
  reply = await b.ask('leaveLobby');
  check('cannot leave the lobby during the run', reply.error === 'runInProgress');

  const seatA = await joinCoop(idA, roomId);
  const seatB = await joinCoop(idB, roomId);
  check('both get the run start', await until(() => seatA.started && seatB.started) && seatA.started.members.length === 2);
  check('2-player scaling: boss HP x2', await until(() => seatA.bossMaxHp !== null) && seatA.bossMaxHp === COOP_BOSSES.warden.stats.hp * 2, `${seatA.bossMaxHp}`);
  const coop = () => seatA.snapshots.at(-1)?.coop;
  check('snapshots carry both players and the boss target', await until(() => coop()?.members.length === 2 && seatA.snapshots.at(-1).lists.players.length === 2));
  check('each client is told which player is theirs', seatA.snapshots.at(-1).lists.player !== seatB.snapshots.at(-1)?.lists.player);
  await seatB.room.leave();
  check('leaving counts as downed', await until(() => coop()?.members.find((member) => member.userId === idB)?.downed === true));
  check('the one who left is back in the lobby', await until(() => a.players.get(idB)?.status === 'lobby'));
  check('the run fails when everyone is down', await until(() => seatA.ended !== null, 90000), seatA.ended?.result);
  check('result is a fail', seatA.ended?.result === 'fail');
  check('lobby back to setup after the run', await until(() => a.lobby?.match === null && a.players.get(idA)?.status === 'lobby'));
  const after = await rowB();
  check(`${names[1]}'s slot untouched by a fail`, after.updated_at === before.updated_at && after.revision === before.revision && JSON.stringify(after.coop_bosses_defeated) === JSON.stringify(before.coop_bosses_defeated));
  let refused = null;
  await joinCoop(idB, roomId).catch((error) => { refused = error.code; });
  check('a player who left cannot rejoin the run', refused === CONFIG.net.errorCodes.unauthorized, `code ${refused}`);
  await seatA.room.leave();
} catch (error) {
  console.log('ERROR', error.stack);
  failures++;
} finally {
  await a?.ask('leaveLobby').catch(() => {});
  await b?.ask('leaveLobby').catch(() => {});
  await a?.room.leave().catch(() => {});
  await b?.room.leave().catch(() => {});
  await wait(500);
  const { data: rows } = await db.from('match_participants').select('match_id').in('user_id', [idA, idB]);
  const { data: recent } = await db.from('match_results').select('id').eq('mode', 'coop').gte('created_at', startedAt);
  const mine = new Set((rows ?? []).map((row) => row.match_id));
  (recent ?? []).filter((row) => mine.has(row.id)).forEach((row) => matchIds.add(row.id));
  if (matchIds.size) await db.from('match_results').delete().in('id', [...matchIds]);
  if (await store.get(idA, 3)) await store.remove(idA, 3);
}
console.log(failures ? `\n${failures} check(s) failed` : '\nCo-op room test passed');
process.exit(failures ? 1 : 0);
