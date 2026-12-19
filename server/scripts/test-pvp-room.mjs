import { Client } from '@colyseus/sdk';
import { SignJWT } from 'jose';
import { CONFIG } from '../../data/config.js';
import { ServerEnv } from '../src/ServerEnv.js';
import { AdminClient } from '../src/persistence/AdminClient.js';
import { CharacterStore } from '../src/persistence/CharacterStore.js';

const option = (name, fallback) => {
  const index = process.argv.indexOf(`--${name}`);
  return index === -1 ? fallback : process.argv[index + 1];
};
const names = [option('a', null), option('b', null)];
const slotB = Number(option('slot-b', 3));
const drops = process.argv.includes('--drops');
const url = option('url', `http://localhost:${CONFIG.net.server.port}`);
if (names.includes(null)) {
  console.error('Usage: node server/scripts/test-pvp-room.mjs --a <test account> --b <second account> [--slot-b 3] [--drops]  (server running with SUPABASE_JWT_SECRET=test-secret; account a gets a temporary slot 3, account b\'s slot is only read; both accounts\' PvP stats are restored afterwards)');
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
const slotRow = async () => (await db.from('characters').select('*').eq('user_id', idB).eq('slot', slotB).maybeSingle()).data;
const slotBefore = await slotRow();
if (!slotBefore) throw new Error(`${names[1]} has no slot ${slotB}`);
const statsOf = async (userId) => (await db.from('player_stats').select('user_id, pvp_wins, pvp_losses').eq('user_id', userId).maybeSingle()).data;
const statsBefore = new Map([[idA, await statsOf(idA)], [idB, await statsOf(idB)]]);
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

const joinPvp = async (userId, roomId) => {
  const client = new Client(url);
  client.auth.token = await token(userId);
  const room = await client.joinById(roomId, { protocolVersion: CONFIG.net.protocolVersion });
  const seat = { room, started: null, last: null, ended: null, closed: null, players: 0 };
  room.onMessage('pvpStarted', (message) => { seat.started = message; });
  room.onMessage('snapshot', (snapshot) => {
    seat.last = snapshot;
    seat.players = snapshot.lists.players.length;
  });
  room.onMessage('pvpEnded', (message) => { seat.ended = message; });
  room.onLeave((code) => { seat.closed = code; });
  return seat;
};

const startMatch = async (a, b) => {
  await a.ask('setReady', { ready: true });
  await b.ask('setReady', { ready: true });
  await until(() => a.lobby?.match?.roomId && b.lobby?.match?.roomId, 8000);
  const roomId = a.lobby.match.roomId;
  return [await joinPvp(idA, roomId), await joinPvp(idB, roomId)];
};

let a = null;
let b = null;
try {
  await store.create(idA, 3, 'melee');
  a = await home(idA);
  b = await home(idB);
  const challenge = await a.ask('challenge', { userId: idB });
  await until(() => b.incoming.length > 0);
  await b.ask('respond', { requestId: challenge.data.requestId, accept: true });
  check('accepting a challenge opens a PvP lobby', await until(() => a.lobby?.kind === 'pvp' && b.lobby?.members.length === 2));
  check('default mode is save vs save', a.lobby.mode === 'save');
  check('only the challenger sets the mode', (await b.ask('setMode', { mode: 'standard' })).error === 'notHost');
  await a.ask('setMode', { mode: 'standard' });
  check('challenger switches to standard for both', await until(() => b.lobby?.mode === 'standard'));
  check('slot pick refused in standard', (await a.ask('pickSlot', { slot: 3 })).error === 'wrongMode');
  check('level outside 1-100 refused', (await a.ask('pickFighter', { classId: 'melee', level: 101 })).error === 'badPick');
  check('unknown class refused', (await a.ask('pickFighter', { classId: 'mage', level: 10 })).error === 'badPick');
  await a.ask('pickFighter', { classId: 'melee', level: 50 });
  await b.ask('pickFighter', { classId: 'ranged', level: 1 });
  check('standard picks show for both', await until(() => b.lobby.members.every((member) => member.pick)));
  await a.ask('setMode', { mode: 'save' });
  check('changing mode clears picks', await until(() => b.lobby.mode === 'save' && b.lobby.members.every((member) => !member.pick)));
  check('fighter pick refused in save vs save', (await a.ask('pickFighter', { classId: 'melee', level: 50 })).error === 'wrongMode');
  await a.ask('pickSlot', { slot: 3 });
  await b.ask('pickSlot', { slot: slotB });
  await a.ask('setReady', { ready: true });
  await b.ask('setReady', { ready: true });
  check('both ready starts a 3 s countdown', await until(() => a.lobby.startsIn > 0), `startsIn ${a.lobby.startsIn}`);
  await b.ask('setReady', { ready: false });
  check('un-ready cancels the countdown', await until(() => a.lobby.startsIn === null));
  await wait(CONFIG.pvp.startDelay * 1000 + 300);
  check('no match starts after a cancel', a.lobby.match === null);
  const t0 = Date.now();
  const [seatA, seatB] = await startMatch(a, b);
  check('match starts about 3 s after both are ready', Date.now() - t0 >= CONFIG.pvp.startDelay * 1000 - 300, `${Date.now() - t0} ms`);
  check('both show as in a match', await until(() => a.players.get(idB)?.status === 'match' && b.players.get(idA)?.status === 'match'));
  check('room sends both fighters', await until(() => seatA.started?.members.length === 2 && seatB.started));
  const fighterB = seatA.started.members.find((member) => member.userId === idB);
  check('save vs save uses the real slot class and level', fighterB.classId === slotBefore.class_id && fighterB.level === slotBefore.level, `${fighterB.classId} lv${fighterB.level}`);
  check('snapshots carry both players and round 1', await until(() => seatA.players === 2 && seatA.last?.pvp?.round === 1));
  check('round starts with a countdown', seatA.last.pvp.phase === 'countdown');
  check('fight phase after the countdown', await until(() => seatA.last?.pvp?.phase === 'fight', 5000));

  if (drops) {
    seatB.room.reconnection.enabled = false;
    seatB.room.connection.close(4010);
    check('a dropped player loses the round after 30 s', await until(() => seatA.last?.pvp?.members.find((member) => member.userId === idA)?.wins === 1, 34000));
    check('and the match after a second 30 s', await until(() => seatA.ended !== null, 40000), JSON.stringify(seatA.ended));
    check('drop forfeit winner', seatA.ended?.winnerId === idA && seatA.ended.reason === 'forfeit');
  } else {
    seatA.room.send('leave');
    check('leaving the match forfeits it', await until(() => seatB.ended !== null, 5000) && seatB.ended.winnerId === idB && seatB.ended.reason === 'forfeit', JSON.stringify(seatB.ended));
  }
  const winner = drops ? idA : idB;
  const loser = drops ? idB : idA;
  const expect = (userId, field) => (statsBefore.get(userId)?.[field] ?? 0) + 1;
  check('player list shows the new win and loss', await until(() => a.players.get(winner)?.wins === expect(winner, 'pvp_wins') && b.players.get(loser)?.losses === expect(loser, 'pvp_losses'), 6000),
    `${a.players.get(winner)?.wins}/${b.players.get(loser)?.losses}`);
  const statsWinner = await statsOf(winner);
  const statsLoser = await statsOf(loser);
  check('player_stats written by the server', statsWinner.pvp_wins === expect(winner, 'pvp_wins') && statsLoser.pvp_losses === expect(loser, 'pvp_losses'));
  const { data: results } = await db.from('match_results').select('id, details').eq('mode', 'pvp').gte('created_at', startedAt);
  const { data: rows } = await db.from('match_participants').select('user_id, outcome, slot').in('match_id', (results ?? []).map((row) => row.id));
  check('match_results row for the match', results?.length === 1 && results[0].details.mode === 'save', JSON.stringify(results?.[0]?.details));
  check('participants with win, loss and slots', rows?.length === 2 && rows.find((row) => row.user_id === winner)?.outcome === 'win' && rows.find((row) => row.user_id === loser)?.outcome === 'loss'
    && rows.find((row) => row.user_id === idB)?.slot === slotB);
  check('lobby is back for a rematch with picks kept', await until(() => a.lobby?.match === null && a.lobby.members.every((member) => member.pick && !member.ready)));
  check('statuses return to lobby', await until(() => a.players.get(idB)?.status === 'lobby'));
  await b.ask('leaveLobby');
  check('either player leaving closes a PvP lobby', await until(() => a.lobby === null && b.lobby === null));
  check(`${names[1]} slot unchanged`, JSON.stringify(await slotRow()) === JSON.stringify(slotBefore));
  await seatA.room.leave().catch(() => {});
  await seatB.room.leave().catch(() => {});
} catch (error) {
  console.log('ERROR', error.stack);
  failures++;
} finally {
  await a?.ask('leaveLobby').catch(() => {});
  await a?.room.leave().catch(() => {});
  await b?.room.leave().catch(() => {});
  await wait(500);
  const { data: recent } = await db.from('match_results').select('id').eq('mode', 'pvp').gte('created_at', startedAt);
  if (recent?.length) await db.from('match_results').delete().in('id', recent.map((row) => row.id));
  for (const [userId, row] of statsBefore) {
    if (row) await db.from('player_stats').upsert(row, { onConflict: 'user_id' });
    else await db.from('player_stats').delete().eq('user_id', userId);
  }
  const restored = [await statsOf(idA), await statsOf(idB)];
  console.log('stats restored', JSON.stringify(restored) === JSON.stringify([statsBefore.get(idA), statsBefore.get(idB)]));
  if (await store.get(idA, 3)) await store.remove(idA, 3);
}
console.log(failures ? `\n${failures} check(s) failed` : '\nPvP room test passed');
process.exit(failures ? 1 : 0);
