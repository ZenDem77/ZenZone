import { pack, unpack } from 'msgpackr';
import { CONFIG } from '../../data/config.js';
import { SoloGame } from '../../world/SoloGame.js';
import { InputFrame } from '../../world/InputFrame.js';
import { SnapshotWriter } from '../../net/SnapshotWriter.js';
import { SnapshotReader } from '../../net/SnapshotReader.js';
import { NetCodec } from '../../net/NetCodec.js';

let failures = 0;
const check = (label, ok, detail = '') => {
  if (!ok) failures++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${detail ? `  (${detail})` : ''}`);
};

const renderViews = process.argv.includes('--views');
let views = null;
if (renderViews) {
  const anything = new Proxy(function anything() {}, {
    get: (target, key) => (key === Symbol.toPrimitive ? () => 0 : key === 'width' || key === 'height' ? 10 : anything),
    apply: () => anything,
    set: () => true,
  });
  globalThis.document = { createElement: () => ({ getContext: () => anything, width: 0, height: 0 }) };
  const { ViewRegistry } = await import('../../views/ViewRegistry.js');
  views = { registry: new ViewRegistry(), ctx: anything };
}

const run = (classId) => {
  const game = new SoloGame({
    slot: 1, version: CONFIG.save.version, classId, level: 15, levelProgress: 0, inventory: {}, difficulty: 1,
    playtime: 0, bossesDefeated: [], checkpoints: {}, moment: null,
  }, 9);
  const writer = new SnapshotWriter();
  const reader = new SnapshotReader();
  let events = [];
  game.events.listen((type, data) => events.push({ tick: game.tick, type, data: NetCodec.encodeEvent(data, writer.idOf) }));
  let bytes = 0;
  let snapshots = 0;
  let maxBytes = 0;
  let worst = 0;
  let eventCount = 0;
  let unresolved = 0;
  let renderErrors = 0;
  const bot = (g) => {
    if (g.area === 'end') {
      g.choose(g.end.result === 'win' ? 'stay' : 'revive');
      return new InputFrame();
    }
    const target = g.world.enemies.find((enemy) => enemy.alive);
    if (!target) return new InputFrame();
    const presses = { attack: g.clock };
    if (g.tick % 90 === 0) presses.dash = g.clock;
    if (g.tick % 45 === 0) presses.defend = g.clock;
    return new InputFrame({ move: { x: target.x - g.player.x, y: target.y - g.player.y }, aim: { x: target.x, y: target.y }, attackDown: g.tick % 120 < 100, presses });
  };
  for (let tick = 0; tick < 60 * 90; tick++) {
    if (tick === 60 * 45) {
      game.player.x = game.map.entrance.x;
      game.player.y = game.map.entrance.y;
    }
    game.update(bot(game));
    if (tick % CONFIG.net.snapshot.every !== 0) continue;
    const wire = pack(writer.build(game, events));
    events = [];
    bytes += wire.length;
    maxBytes = Math.max(maxBytes, wire.length);
    snapshots++;
    const snapshot = unpack(wire);
    reader.apply(snapshot, tick / 60);
    snapshot.events.forEach((event) => {
      eventCount++;
      const decoded = reader.decodeEvent(event);
      Object.values(decoded.data).forEach((value) => {
        if (value === null) unresolved++;
      });
    });
    const pairs = [[game.player, reader.resolve(snapshot.lists.player)]];
    game.world.enemies.forEach((enemy) => {
      if (game.player && Math.hypot(enemy.x - game.player.x, enemy.y - game.player.y) <= CONFIG.net.snapshot.farRadius) pairs.push([enemy, reader.resolve(writer.idOf(enemy))]);
    });
    pairs.forEach(([real, copy]) => {
      if (!real) return;
      if (!copy) {
        worst = Infinity;
        return;
      }
      worst = Math.max(worst, Math.abs(real.x - copy.x), Math.abs(real.y - copy.y), Math.abs(real.hp - copy.hp));
    });
    if (views) {
      const entities = [reader.resolve(snapshot.lists.player), ...reader.list(snapshot.lists.enemies), ...reader.list(snapshot.lists.projectiles), ...reader.list(snapshot.lists.drops)].filter(Boolean);
      entities.forEach((entity) => {
        try {
          const view = views.registry.of(entity);
          view.updateRealtime?.(1 / 20, snapshot.clock, { enemies: reader.list(snapshot.lists.enemies), map: game.world.map, effects: views.ctx });
          view.render(views.ctx, snapshot.clock, { enemies: reader.list(snapshot.lists.enemies) });
        } catch (error) {
          renderErrors++;
          if (renderErrors <= 3) console.log(`  render error on ${entity.constructor.name}: ${error.message}`);
        }
      });
    }
  }
  return { game, bytes, snapshots, maxBytes, worst, eventCount, unresolved, renderErrors };
};

for (const classId of ['melee', 'ranged']) {
  const result = run(classId);
  const average = Math.round(result.bytes / result.snapshots);
  console.log(`\n${classId}: ${result.snapshots} snapshots, average ${average} B, largest ${result.maxBytes} B, ${Math.round(average * 20 / 1024)} KB/s at 20 Hz, ${result.eventCount} events, reached ${result.game.area}`);
  check(`${classId}: copies match the server exactly`, result.worst === 0, `largest difference ${result.worst}`);
  check(`${classId}: event references resolve`, result.unresolved === 0, `${result.unresolved} unresolved`);
  if (views) check(`${classId}: every copy draws through its view`, result.renderErrors === 0, `${result.renderErrors} errors`);
}

console.log(failures === 0 ? '\nNet codec test passed.' : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
