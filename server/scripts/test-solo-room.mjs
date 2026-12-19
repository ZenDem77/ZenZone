import { Client } from '@colyseus/sdk';
import { SignJWT } from 'jose';
import { CONFIG } from '../../data/config.js';
import { ServerEnv } from '../src/ServerEnv.js';
import { AdminClient } from '../src/persistence/AdminClient.js';
import { CharacterStore } from '../src/persistence/CharacterStore.js';
import { SnapshotReader } from '../../net/SnapshotReader.js';
import { InputCodec } from '../../net/InputCodec.js';

const option = (name, fallback) => {
  const index = process.argv.indexOf(`--${name}`);
  return index === -1 ? fallback : process.argv[index + 1];
};
const username = option('user', null);
const slot = Number(option('slot', 3));
const url = option('url', `http://localhost:${CONFIG.net.server.port}`);
if (!username) {
  console.error('Usage: node server/scripts/test-solo-room.mjs --user <test account> [--slot 3]  (server running with SUPABASE_JWT_SECRET=test-secret)');
  process.exit(1);
}

ServerEnv.loadLocalFile();
const env = ServerEnv.read();
const db = AdminClient.create(env);
const store = new CharacterStore(db);
const { data: profile } = await db.from('profiles').select('user_id').ilike('username', username).maybeSingle();
if (!profile) throw new Error(`no profile ${username}`);
const userId = profile.user_id;
if (await store.get(userId, slot)) throw new Error(`${username} already has slot ${slot}; this test only uses an empty slot`);

let failures = 0;
const check = (label, ok, detail = '') => {
  if (!ok) failures++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${detail ? `  (${detail})` : ''}`);
};
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const token = () => new SignJWT({ role: 'authenticated' }).setProtectedHeader({ alg: 'HS256' }).setSubject(userId)
  .setIssuer(`${env.supabaseUrl}/auth/v1`).setAudience('authenticated').setIssuedAt().setExpirationTime('10m')
  .sign(new TextEncoder().encode('test-secret'));

const join = async () => {
  const client = new Client(url);
  client.auth.token = await token();
  const room = await client.joinOrCreate(CONFIG.net.soloRoom, { protocolVersion: CONFIG.net.protocolVersion, slot });
  const state = { reader: new SnapshotReader(), snapshots: 0, last: null, events: {}, started: null, left: null, bytes: 0 };
  room.onMessage('started', (message) => { state.started = message; });
  room.onMessage('levelUpResult', (message) => { state.levelUp = message; });
  room.onMessage('snapshot', (snapshot) => {
    state.snapshots++;
    state.last = snapshot;
    state.reader.apply(snapshot, Date.now() / 1000);
    if (state.snapshots === 1) state.firstPlayer = { ...state.reader.resolve(snapshot.lists.player) };
    snapshot.events.forEach((event) => {
      state.events[event.type] = (state.events[event.type] ?? 0) + 1;
      state.reader.decodeEvent(event);
    });
  });
  room.onLeave((code) => { state.left = code; });
  return { room, state };
};

try {
  await store.create(userId, slot, 'melee');
  const first = await join();
  await wait(500);
  check('joined and received the first snapshot', first.state.snapshots > 0 && first.state.started?.slot === slot);
  const player = () => first.state.reader.resolve(first.state.last.lists.player);
  const startX = player().x;
  check('enemies arrived', first.state.last.lists.enemies.length > 0, `${first.state.last.lists.enemies.length}`);
  let seq = 0;
  const sendFor = async (seconds, input) => {
    const end = Date.now() + seconds * 1000;
    while (Date.now() < end) {
      first.room.send('input', [InputCodec.encode(seq++, input())]);
      await wait(1000 / 60);
    }
  };
  await sendFor(1.5, () => ({ move: { x: 1, y: 0 }, aim: { x: 0, y: 0 }, attackDown: false, uiBlocked: false, pressed: [] }));
  await wait(200);
  check('moving right moves the player on the server', player().x > startX + 50, `${Math.round(startX)} -> ${Math.round(player().x)}`);
  check('server acknowledges inputs', first.state.last.ack > seq - 30, `ack ${first.state.last.ack} of ${seq}`);
  check('snapshots arrive at about 20 per second', first.state.snapshots > 25, `${first.state.snapshots}`);
  await sendFor(1, () => ({ move: { x: 0, y: 0 }, aim: { x: player().x + 100, y: player().y }, attackDown: true, uiBlocked: false, pressed: seq % 20 === 0 ? ['attack', 'dash'] : [] }));
  await wait(200);
  check('actions produce events', (first.state.events.sound ?? 0) > 0, JSON.stringify(first.state.events));
  first.room.send('levelUp', { shard1: 999 });
  await wait(300);
  check('level up without materials is refused', first.state.levelUp?.gained === 0);
  first.room.send('pause', true);
  await wait(200);
  const pausedTick = first.state.last.clock;
  await wait(400);
  check('pause stops the game clock', first.state.last.paused === true && first.state.last.clock === pausedTick);
  first.room.send('pause', false);
  await wait(300);
  const second = await join();
  await wait(800);
  check('a second solo session replaces the first', first.state.left === CONFIG.net.closeCodes.replaced, `code ${first.state.left}`);
  const saved = await store.get(userId, slot);
  const lastSeen = player();
  check('the replaced session saved its position', saved.moment && Math.hypot(saved.moment.x - lastSeen.x, saved.moment.y - lastSeen.y) < 30, `${Math.round(saved.moment?.x)},${Math.round(saved.moment?.y)} vs last seen ${Math.round(lastSeen.x)},${Math.round(lastSeen.y)}`);
  const start = second.state.firstPlayer;
  check('the new session starts where the old one stopped', Math.abs(start.x - saved.moment.x) < 0.001 && Math.abs(start.y - saved.moment.y) < 0.001 && Math.abs(start.hp - Math.max(1, saved.moment.hp)) < 0.001, `start ${start.x},${start.y} hp ${start.hp} vs saved ${saved.moment.x},${saved.moment.y} hp ${saved.moment.hp}`);
  second.room.send('leave');
  await wait(800);
  check('leaving closes the room', second.state.left === CONFIG.net.closeCodes.finished, `code ${second.state.left}`);
  const health = await (await fetch(`${url}/health`)).json();
  check('no solo rooms left open', health.soloRooms === 0, `${health.soloRooms}`);
} finally {
  await store.remove(userId, slot);
  check('test character removed', (await store.get(userId, slot)) === null);
}

console.log(failures === 0 ? '\nSolo room test passed.' : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
