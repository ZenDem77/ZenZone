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
if (!username) {
  console.error('Usage: node server/scripts/test-solo-session.mjs --user <test account> [--slot 3]  (server running with SUPABASE_JWT_SECRET=test-secret)');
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

const frameAt = (move, aim) => new InputFrame({ move, aim });
const maxStep = 40;

await store.create(userId, slot, 'melee');
try {
  const session = await SoloSession.join(connection, slot);
  session.prediction.world.use(new MapWorld(new TimeSystem(), 1));
  let maxCorrection = 0;
  const smooth = session.prediction.smooth.bind(session.prediction);
  session.prediction.smooth = (before) => {
    const previous = { ...session.prediction.offset };
    smooth(before);
    maxCorrection = Math.max(maxCorrection, Math.hypot(session.prediction.offset.x - previous.x, session.prediction.offset.y - previous.y));
  };
  check('joins and applies the first snapshot', session.player !== null && session.snapshot.area === 'map', session.snapshot?.area);
  const areas = [];
  const eventTypes = {};
  session.on('area', (snapshot) => areas.push(snapshot.area));
  session.on('events', (events) => events.forEach(({ type }) => { eventTypes[type] = (eventTypes[type] ?? 0) + 1; }));
  const startX = session.player.x;
  const startTick = session.snapshot.tick;
  const startTime = performance.now();
  const clocks = [];
  let lastClock = -Infinity;
  let backwards = 0;
  let jumps = 0;
  let previousX = session.player.x;
  let ready = 0;
  let sameTick = 0;
  let farthest = 0;
  let died = false;
  for (let i = 0; i < 240; i++) {
    const clock = session.advance();
    if (session.timeline.queue.length > 0) ready++;
    if (clock !== null) {
      if (clock < lastClock - 1e-9) backwards++;
      lastClock = clock;
      clocks.push(clock);
    }
    if (!session.player) {
      died = true;
      break;
    }
    const x = session.player.x;
    const direction = Math.floor(i / 30) % 2 === 0 ? 1 : -1;
    farthest = Math.max(farthest, Math.abs(x - startX));
    if (Math.abs(x - previousX) > maxStep) jumps++;
    previousX = x;
    session.sendInput(frameAt({ x: direction, y: 0 }, { x: x + 100 * direction, y: session.player.y }));
    if ((session.player.x - x) * direction > 0) sameTick++;
    session.prediction.decay(1 / 60);
    await wait(1000 / 60);
  }
  console.log(`server rate: ${((session.snapshot.tick - startTick) / ((performance.now() - startTime) / 1000)).toFixed(1)} ticks/s`);
  check('clock never runs backwards', backwards === 0, `${backwards} steps back`);
  check('clock advanced about 4 s', clocks.at(-1) - clocks[0] > 3, `${(clocks.at(-1) - clocks[0]).toFixed(2)} s`);
  check('character stayed alive for the walk', !died);
  check('player moved from server inputs', farthest > 60, `${farthest.toFixed(0)} px`);
  check('no large position jumps (interpolated)', jumps === 0, `${jumps} jumps`);
  check('a next snapshot is ready to interpolate toward on most frames', ready / 240 > 0.9, `${Math.round(ready / 2.4)}%`);
  check('prediction moves the player on the same tick as the input', sameTick / 240 > 0.9, `${Math.round(sameTick / 2.4)}%`);
  check('reconciliation corrections stay small while walking', maxCorrection < 12, `${maxCorrection.toFixed(1)} px max`);
  for (let i = 0; i < 40; i++) {
    session.advance();
    session.sendInput(frameAt({ x: 0, y: 0 }, { x: 0, y: 0 }));
    await wait(1000 / 60);
  }
  const server = session.timeline.latest.resolve(session.snapshot.lists.player);
  const latestServer = session.timeline.latest.resolve(session.prediction.playerId);
  check('prediction settles on the server position', Math.hypot(session.player.x - latestServer.x, session.player.y - latestServer.y) < 1, `${session.player.x.toFixed(1)} vs ${latestServer.x.toFixed(1)}`);
  check('display copy of the player is the predicted one', server === null || session.lists.player === session.prediction.player);
  check('lists resolve enemies', session.lists.enemies.length > 0 && session.lists.enemies.every((enemy) => enemy && Number.isFinite(enemy.x)), `${session.lists.enemies.length} enemies`);

  session.pause(true);
  await wait(400);
  session.advance();
  const pausedClock = session.advance();
  await wait(400);
  session.advance();
  check('server clock stops while paused', Math.abs(session.advance() - pausedClock) < 1e-9);
  session.pause(false);
  await wait(300);
  check('clock resumes after unpause', session.advance() > pausedClock);

  const before = session.player.level;
  let result = null;
  session.on('levelUp', (message) => { result = message; });
  session.levelUp({ nothing: 1 });
  await wait(300);
  check('rejected level-up answers with 0 and resyncs', result?.gained === 0 && session.player.level === before);

  session.leave();
  await wait(500);
  check('leave closes the room', session.closed);
  console.log('areas seen:', areas.join(', ') || 'none', '| events:', Object.entries(eventTypes).map(([k, v]) => `${k}:${v}`).join(' ') || 'none');
} finally {
  await wait(300);
  await store.remove(userId, slot);
}
console.log(failures ? `\n${failures} check(s) failed` : '\nSolo session test passed');
process.exit(failures ? 1 : 0);
