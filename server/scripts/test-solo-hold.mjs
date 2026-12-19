import { Client } from '@colyseus/sdk';
import { SignJWT } from 'jose';
import { CONFIG } from '../../data/config.js';
import { ServerEnv } from '../src/ServerEnv.js';
import { AdminClient } from '../src/persistence/AdminClient.js';
import { CharacterStore } from '../src/persistence/CharacterStore.js';
import { SoloSession } from '../../systems/online/SoloSession.js';
import { InputFrame } from '../../world/InputFrame.js';
import { MapWorld } from '../../world/MapWorld.js';
import { TimeSystem } from '../../systems/TimeSystem.js';

const option = (name, fallback) => {
  const index = process.argv.indexOf(`--${name}`);
  return index === -1 ? fallback : process.argv[index + 1];
};
const username = option('user', null);
const slot = Number(option('slot', 3));
const url = option('url', `http://localhost:${CONFIG.net.server.port}`);
const testExpiry = process.argv.includes('--expiry');
if (!username) {
  console.error('Usage: node server/scripts/test-solo-hold.mjs --user <test account> [--slot 3] [--expiry]  (server running with SUPABASE_JWT_SECRET=test-secret)');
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
const health = async () => (await fetch(`${url}/health`)).json();
const waitFor = async (test, seconds) => {
  const until = Date.now() + seconds * 1000;
  while (Date.now() < until) {
    if (await test()) return true;
    await wait(100);
  }
  return false;
};
const connection = {
  async createClient() {
    const client = new Client(url);
    client.auth.token = await new SignJWT({ role: 'authenticated' }).setProtectedHeader({ alg: 'HS256' }).setSubject(userId)
      .setIssuer(`${env.supabaseUrl}/auth/v1`).setAudience('authenticated').setIssuedAt().setExpirationTime('10m')
      .sign(new TextEncoder().encode('test-secret'));
    return client;
  },
  withTimeout: (promise) => promise,
};
const open = async () => {
  const session = await SoloSession.join(connection, slot);
  session.prediction.world.use(new MapWorld(new TimeSystem(), 1));
  return session;
};
const walk = async (session, seconds) => {
  for (let i = 0; i < seconds * 60; i++) {
    session.advance();
    const direction = Math.floor(i / 30) % 2 === 0 ? 1 : -1;
    if (session.player) session.sendInput(new InputFrame({ move: { x: direction, y: 0 }, aim: { x: session.player.x + 100 * direction, y: session.player.y } }));
    await wait(1000 / 60);
  }
};
const latest = (session) => session.timeline.latest.resolve(session.snapshot.lists.player);
const newestTick = (session) => session.timeline.queue.at(-1)?.tick ?? session.snapshot.tick;
const enemyKey = (session) => session.timeline.latest.list(session.snapshot.lists.enemies).slice(0, 5).map((enemy) => `${Math.round(enemy.x)},${Math.round(enemy.y)}`).join(' ');

await store.create(userId, slot, 'melee');
let session = null;
try {
  session = await open();
  await walk(session, 1.5);
  await wait(200);
  session.advance();
  const before = { x: latest(session).x, tick: newestTick(session), enemies: enemyKey(session) };

  const firstAfterDrop = new Promise((resolve) => {
    let dropped = false;
    session.room.onDrop(() => { dropped = true; });
    session.room.onMessage('snapshot', (snapshot) => {
      if (dropped) {
        dropped = false;
        resolve(snapshot);
      }
    });
  });
  session.room.connection.close(4010);
  check('client notices the drop', await waitFor(() => session.dropped, 3));
  check('server holds the room', await waitFor(async () => (await health()).soloHeld === 1, 3));
  const saved = await store.get(userId, slot);
  check('position saved on disconnect', saved?.moment && Math.abs(saved.moment.x - before.x) < 20, `${saved?.moment?.x?.toFixed(1)} vs ${before.x.toFixed(1)}`);
  check('SDK reconnects to the held room', await waitFor(() => !session.dropped && !session.closed, 20));
  const resumed = await firstAfterDrop;
  check('fresh full snapshot after reconnect', resumed.entries.some((entry) => entry.full && entry.id === resumed.lists.player));
  check('world was frozen while held (no ticks lost)', resumed.tick - before.tick < 30, `${resumed.tick - before.tick} ticks`);
  await waitFor(() => {
    session.advance();
    return session.snapshot && latest(session);
  }, 5);
  const after = { x: latest(session).x, tick: session.snapshot.tick };
  check('player resumes where they were', Math.abs(after.x - before.x) < 20, `${before.x.toFixed(1)} -> ${after.x.toFixed(1)}`);
  check('input works again after reconnect', await (async () => {
    const start = latest(session).x;
    await walk(session, 0.5);
    await wait(300);
    session.advance();
    return Math.abs(latest(session).x - start) > 10;
  })());

  await wait(200);
  session.advance();
  const beforeHandOver = { x: latest(session).x, tick: newestTick(session), enemies: enemyKey(session) };
  let closedCode = null;
  session.on('closed', (code) => { closedCode = code; });
  session.room.reconnection.enabled = false;
  session.room.connection.close(4010);
  check('without SDK reconnection the client sees a drop code', await waitFor(() => closedCode !== null, 5) && SoloSession.dropCode(closedCode), `code ${closedCode}`);
  check('server still holds the room', await waitFor(async () => (await health()).soloHeld === 1, 3));
  session = await open();
  await wait(300);
  session.advance();
  check('a new connection takes over the held game', Math.abs(latest(session).x - beforeHandOver.x) < 20 && session.snapshot.tick - beforeHandOver.tick < 60, `x ${beforeHandOver.x.toFixed(1)} -> ${latest(session).x.toFixed(1)}, ticks +${session.snapshot.tick - beforeHandOver.tick}`);
  check('enemies were not respawned', enemyKey(session) === beforeHandOver.enemies);
  const status = await health();
  check('only one solo room afterwards', status.soloRooms === 1 && status.soloHeld === 0, `rooms ${status.soloRooms}, held ${status.soloHeld}`);

  if (testExpiry) {
    session.room.reconnection.enabled = false;
    session.room.connection.close(4010);
    await waitFor(async () => (await health()).soloHeld === 1, 3);
    console.log(`waiting ${CONFIG.net.persistence.disconnectHold + 3} s for the hold to expire…`);
    await wait((CONFIG.net.persistence.disconnectHold + 3) * 1000);
    const ended = await health();
    check('held room closes after the hold', ended.soloRooms === 0 && ended.soloHeld === 0, `rooms ${ended.soloRooms}`);
    session = await open();
    check('joining after expiry starts fresh from the save', session.snapshot.tick < 30, `tick ${session.snapshot.tick}`);
  }
  session.leave();
  check('leaving closes the room', await waitFor(async () => (await health()).soloRooms === 0, 5));
} finally {
  session?.leave();
  await wait(500);
  await store.remove(userId, slot);
}
console.log(failures ? `\n${failures} check(s) failed` : '\nSolo hold test passed');
process.exit(failures ? 1 : 0);
