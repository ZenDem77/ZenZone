import { CONFIG } from '../../data/config.js';
import { KATANA_PARRY } from '../../data/katana/combat.js';
import { FLICKER_SCENE } from '../../data/katana/flicker.js';
import { MOON } from '../../data/katana/moon.js';
import { BODY_CUT, GUST, KATANA_SLASHES, LINE_CUTS, SLASH_COLORS } from '../../data/katana/slashes.js';
import { LineCut } from './LineCut.js';
import { BodySplit } from './BodySplit.js';
import { MoonCut } from './MoonCut.js';
import { MoonGhost } from './MoonGhost.js';
import { SlashCut } from './SlashCut.js';
import { StillWorld } from './StillWorld.js';

const SEEDS = 97;

export class KatanaArt {
  static seed() {
    return 1 + Math.floor(Math.random() * SEEDS);
  }

  static slashShape(move, lit) {
    const shape = KATANA_SLASHES[move];
    if (!lit) return shape;
    const { thick, glow, life, dust } = MOON.light.slash;
    return { ...shape, lit, thick: shape.thick * thick, glow: shape.glow * glow, life: shape.life * life, dust: shape.dust + dust };
  }

  static slash(player, move, angle, reach, world) {
    const shape = KatanaArt.slashShape(move, player.moon.full);
    world.effects.add(new SlashCut({ x: player.x, y: player.y, angle, reach, shape, anchor: player, seed: KatanaArt.seed() }));
    const half = Math.abs(shape.sweep[1] - shape.sweep[0]) * (Math.PI / 360);
    KatanaArt.sweepGround(player, angle, reach, half, world);
  }

  static sweepGround({ x, y }, angle, reach, half, world) {
    const { gap, most, radius, time } = GUST;
    const count = Math.min(most, Math.max(2, Math.ceil((half * 2 * reach) / gap)));
    for (let index = 0; index < count; index++) {
      const at = angle - half + (half * 2 * (index + 0.5)) / count;
      const spot = { x: x + Math.cos(at) * reach * 0.82, y: y + Math.sin(at) * reach * 0.82 };
      world.effects.gust(spot.x, spot.y, radius, time);
      if (index % 2 === 0) world.water?.splash('drop', spot, world);
    }
  }

  static moonDraw(player, { angle, reach, arcDegrees, phase }, world) {
    world.effects.add(new MoonCut({ x: player.x, y: player.y, angle, reach, arcDegrees, phase, view: world.camera.visibleBounds(), seed: KatanaArt.seed() }));
    for (const share of phase > 1 ? [1, 0.62] : [1]) KatanaArt.sweepGround(player, angle, reach * share, (arcDegrees * Math.PI) / 360, world);
  }

  static line(from, to, settings, world, options = {}) {
    if (Math.hypot(to.x - from.x, to.y - from.y) < 4) return;
    world.effects.add(new LineCut({ from: { x: from.x, y: from.y }, to: { x: to.x, y: to.y }, settings, seed: KatanaArt.seed(), ...options }));
  }

  static aimCut(enemy, line) {
    enemy.cutLine = line;
  }

  static forgetCut(enemy) {
    enemy.cutLine = null;
  }

  static sliced(enemy, line, { heavy, late, main }, world) {
    const settings = late ? LINE_CUTS.late : heavy ? LINE_CUTS.heavyMark : LINE_CUTS.mark;
    const reach = enemy.radius * settings.over * (main ? 1 : 0.8);
    const ends = [-1, 1].map((side) => ({ x: Math.cos(line) * reach * side, y: Math.sin(line) * reach * side }));
    world.effects.add(new LineCut({ from: ends[0], to: ends[1], anchor: enemy, settings, seed: KatanaArt.seed(), dust: heavy ? 9 : 5 }));
    if (!enemy.alive) return;
    KatanaArt.forgetCut(enemy);
    if (enemy.controlShare === undefined || enemy.controlShare >= 1) world.effects.add(new BodySplit(enemy, line, { wait: late ? settings.wait + settings.line : 0, strength: heavy ? BODY_CUT.heavy : 1 }));
  }

  static rush(player, from, to, { count, life, opacity }, world, origin = player) {
    for (let index = 0; index < count; index++) {
      const share = index / count;
      world.effects.add(new MoonGhost(player, { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share, life, opacity: opacity * (0.4 + 0.6 * share), wait: share * 0.08, origin, clock: world.game.clock }));
    }
  }

  static flickerOpen({ from, to, along, distance }, marks, world) {
    const { late, thick, dust, ring } = FLICKER_SCENE.open;
    marks.forEach(({ ends }, index) => {
      const last = index === marks.length - 1;
      KatanaArt.line(ends[0], ends[1], last ? LINE_CUTS.flicker : { ...LINE_CUTS.flicker, wait: index * late, thick: thick[index % 2], stars: 12 }, world, { night: last || index % 2 === 0, dust: last ? dust * 4 : dust });
    });
    world.effects.ring((from.x + to.x) / 2, (from.y + to.y) / 2, SLASH_COLORS.silver, ring);
    for (let at = 0; at < distance; at += GUST.gap) world.effects.gust(from.x + along.x * at, from.y + along.y * at, GUST.radius, GUST.time);
  }

  static flickerAgain({ from, to }, world) {
    KatanaArt.line(to, from, LINE_CUTS.flickerAgain, world, { night: true, dust: FLICKER_SCENE.open.dust * 3 });
  }

  static leaveGhost(player, world) {
    const { x, y } = player.dashOrigin;
    world.effects.add(new MoonGhost(player, { x, y, life: 0.6, opacity: 0.85, wait: 0, cut: Math.random() * 1.2 - 0.6, clock: world.game.clock }));
  }

  static parry(player, { from, to, attacker, source, perfect }, world) {
    const { shake, sparks, still, stop, slow, zoom } = KATANA_PARRY;
    const kind = perfect ? 'perfect' : 'normal';
    const angle = Math.atan2(to.y - from.y, to.x - from.x);
    const meet = source.radius ? { x: (from.x + source.x) / 2, y: (from.y + source.y) / 2 } : from;
    world.effects.fanSparks(meet.x, meet.y, angle, SLASH_COLORS.silver, sparks[kind]);
    KatanaArt.line({ x: from.x - Math.cos(angle) * 20, y: from.y - Math.sin(angle) * 20 }, { x: to.x + Math.cos(angle) * 14, y: to.y + Math.sin(angle) * 14 }, perfect ? LINE_CUTS.passPerfect : LINE_CUTS.pass, world);
    KatanaArt.rush(player, from, to, { count: perfect ? 5 : 3, life: perfect ? 0.5 : 0.28, opacity: perfect ? 0.5 : 0.34 }, world);
    world.sound('parry');
    world.sound(perfect ? 'katanaParryPerfect' : 'katanaParry');
    if (perfect) {
      world.effects.add(new StillWorld(world.camera, still, meet));
      world.muffle?.(still.enter + still.hold);
      if (source !== attacker && source.radius) KatanaArt.cutShot(source, angle, world);
    } else world.effects.ring(meet.x, meet.y, CONFIG.theme.telegraph.gold, KATANA_PARRY.ring);
    world.game.time.play([{ type: 'stop', duration: stop[kind] }, ...(perfect ? [{ type: 'slow', duration: slow.duration, factor: slow.factor }] : [])]);
    world.camera.zoomPunch(zoom[kind]);
    world.camera.shake(shake[kind]);
  }

  static cutShot(shot, angle, world) {
    const reach = shot.radius * 3;
    KatanaArt.line({ x: shot.x - Math.cos(angle + 0.7) * reach, y: shot.y - Math.sin(angle + 0.7) * reach }, { x: shot.x + Math.cos(angle + 0.7) * reach, y: shot.y + Math.sin(angle + 0.7) * reach }, LINE_CUTS.shot, world);
  }
}
