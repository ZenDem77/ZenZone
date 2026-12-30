import { DAGGER_BOLT, DAGGER_CLONE, DAGGER_CUTS, DAGGER_FEEL, DAGGER_NEVER_THERE, DAGGER_WISPS } from '../../data/dagger/effects.js';
import { DAGGER_DOMAIN_CUTS } from '../../data/dagger/place.js';
import { BoltFlash } from './BoltFlash.js';
import { ChainLash } from './ChainLash.js';
import { CutLight } from './CutLight.js';
import { DashStreak } from './DashStreak.js';
import { GallowsArt } from './GallowsArt.js';
import { ShadowArt } from './ShadowArt.js';
import { Wisps } from './Wisps.js';

const RADIANS = Math.PI / 180;
const SEEDS = 9973;

export class DaggerArt {
  static seed() {
    return 1 + Math.floor(Math.random() * SEEDS);
  }

  static toward(from, to) {
    return Math.atan2(to.y - from.y, to.x - from.x);
  }

  static ahead({ x, y }, angle, distance) {
    return { x: x + Math.cos(angle) * distance, y: y + Math.sin(angle) * distance };
  }

  static cut(player, id, part, { target = null, angle, size = 1, strength = 1 }, world) {
    const { turn, long, shift = 0, bow = 0, wide = 1, shards = 0 } = DAGGER_CUTS.strokes[id][part];
    const { least, most, body } = DAGGER_CUTS.grow;
    const at = target ?? DaggerArt.ahead(player, angle, DAGGER_CUTS.air);
    const grown = size * (target?.radius ? Math.min(most, Math.max(least, target.radius / body)) : 1);
    const line = angle + turn * RADIANS;
    const place = DaggerArt.ahead(at, line + Math.PI / 2, shift * grown);
    world.effects.add(new CutLight({ ...place, angle: line, long: long * grown, bow, wide: wide * size, shards, seed: DaggerArt.seed(), strength, owner: player }));
  }

  static cuts(player, id, options, world) {
    DAGGER_CUTS.strokes[id].forEach((_, part) => DaggerArt.cut(player, id, part, options, world));
  }

  static bolt(player, from, to, kind, world, options = {}) {
    const { sizes, offshoots, dark } = DAGGER_BOLT;
    world.effects.add(new BoltFlash(from, to, { seed: DaggerArt.seed(), size: sizes[kind], offshoots: offshoots[kind], dark: dark.kinds.includes(kind), owner: player, ...options }));
  }

  static behind(player, target, angle, world) {
    const at = target ?? DaggerArt.ahead(player, angle, DAGGER_CUTS.air);
    DaggerArt.stretch(player, at, at, angle, 'behind', world);
  }

  static crossing(player, { from, to }, kind, world) {
    DaggerArt.stretch(player, from, to, DaggerArt.toward(from, to), kind, world);
  }

  static stretch(player, from, to, angle, kind, world) {
    const [before, past] = DAGGER_BOLT.reach[kind];
    DaggerArt.bolt(player, DaggerArt.ahead(from, angle, before), DaggerArt.ahead(to, angle, past), kind, world);
  }

  static smoke(player, spots, kind, world, angle = null) {
    world.effects.add(new Wisps(spots, kind, { seed: DaggerArt.seed(), angle, owner: player }));
  }

  static puff(player, kind, world) {
    DaggerArt.smoke(player, [{ x: player.x, y: player.y }], kind, world);
  }

  static trail(player, from, to, duration, world) {
    const distance = Math.hypot(to.x - from.x, to.y - from.y);
    const count = Math.floor(distance / DAGGER_WISPS.trail.gap);
    if (count === 0) return;
    const spots = Array.from({ length: count }, (_, index) => {
      const share = (index + 0.5) / count;
      return { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share, late: duration * share };
    });
    DaggerArt.smoke(player, spots, 'trail', world, DaggerArt.toward(to, from));
  }

  static shadow(player, shadow, { hits }, world) {
    if (!shadow) return;
    const { id, x, y, target } = shadow;
    const facing = target ? DaggerArt.toward(shadow, target) : player.aimAngle;
    shadow.print = world.effects.add(new ShadowArt(player, { pose: { id, time: hits[0] }, x, y, facing }));
  }

  static leftover(player, { x, y }, target, world) {
    const { id, time } = DAGGER_NEVER_THERE;
    const print = world.effects.add(new ShadowArt(player, { pose: { id, time }, x, y, facing: DaggerArt.toward({ x, y }, target) }));
    print?.burn();
    DaggerArt.smoke(player, [{ x, y }], 'burn', world);
  }

  static shadowCut(player, shadow, world) {
    const { size, strength } = DAGGER_CUTS.shadow;
    const { id, target, left, print } = shadow;
    print?.lunge(target, left <= 0);
    if (left <= 0) DaggerArt.smoke(player, [shadow], 'burn', world);
    DaggerArt.cut(player, id, 0, { target, angle: DaggerArt.toward(shadow, target), size, strength }, world);
    world.sound(DAGGER_CUTS.shadow.sound, { at: target });
  }

  static line(player, { x, y }, angle, { long, wide = 1, shards = 0, bow = 0, strength = 1 }, world) {
    world.effects.add(new CutLight({ x, y, angle, long, bow, wide, shards, seed: DaggerArt.seed(), strength, owner: player }));
  }

  static domainPose(key, index, target) {
    const { turn, shadow } = DAGGER_DOMAIN_CUTS;
    const id = key === 'E' ? shadow.lash : shadow.poses[index % shadow.poses.length];
    return [id, shadow.time, DaggerArt.ahead(target, index * turn + Math.PI, shadow.far), target];
  }

  static domainDash(player, from, to, target, world) {
    const { cut } = DAGGER_DOMAIN_CUTS;
    const { finished } = player.cuts.row;
    const { level, forks } = DAGGER_DOMAIN_CUTS.streak;
    const grown = Math.min(4, finished);
    DaggerArt.streak(player, from, to, world, { size: 1 + level.size * grown, forks: forks.count + forks.more * grown, target });
    DaggerArt.line(player, target, DaggerArt.toward(from, to) + Math.PI / 2, cut, world);
    world.sound(cut.sound, { at: target, gain: 1 + level.gain * grown, pitch: 1 - level.pitch * grown });
  }

  static streak(player, from, to, world, options = {}) {
    const seed = DaggerArt.seed();
    world.effects.add(new DashStreak(from, to, { seed, owner: player, ...options }));
    player.place.trace.line(from, to, seed);
  }

  static domainChain(player, index, target, world) {
    const { lash } = DAGGER_DOMAIN_CUTS;
    world.effects.add(new ChainLash(player, target, { side: index % 2 === 0 ? 1 : -1, colors: player.dagger.chain, owner: player }));
    player.place.trace.bind(target, DaggerArt.toward(player, target));
    world.sound(lash.sound, { at: target });
  }

  static domainEcho(player, key, index, target, world) {
    const { turn, again, shadow } = DAGGER_DOMAIN_CUTS;
    const [id, time, { x, y }] = DaggerArt.domainPose(key, index, target);
    const print = world.effects.add(new ShadowArt(player, { pose: { id, time }, x, y, facing: index * turn }));
    print?.lunge(target, true);
    DaggerArt.line(player, target, index * turn + 1.2, { ...again, strength: shadow.strength }, world);
  }

  static leap(player, target, world) {
    const { above } = DAGGER_DOMAIN_CUTS.finish.execution;
    world.effects.add(new DashStreak(player, { x: target.x, y: target.y - above }, { seed: DaggerArt.seed(), owner: player }));
  }

  static star(player, part, target, { long, size }, world) {
    const angle = part * DAGGER_DOMAIN_CUTS.star;
    DaggerArt.streak(player, DaggerArt.ahead(target, angle + Math.PI, long + target.radius), DaggerArt.ahead(target, angle, long + target.radius), world, { size, forks: DAGGER_DOMAIN_CUTS.streak.forks.star });
  }

  static finisher(player, id, part, target, world) {
    const { sound, bolt, feel, ...art } = DAGGER_DOMAIN_CUTS.finish[id];
    if (id === 'thousand') DaggerArt.star(player, part, target, art, world);
    if (id === 'gallows') player.place.trace.hoist(target);
    if (id === 'gallows') world.effects.add(new GallowsArt(target, { colors: player.dagger.chain, owner: player }));
    if (id === 'execution') DaggerArt.line(player, target, Math.PI / 2, art, world);
    if (part > 0) return;
    const above = { x: target.x, y: target.y - (art.above ?? 130) - target.radius };
    DaggerArt.bolt(player, above, { x: target.x, y: target.y + target.radius }, bolt, world);
    DaggerArt.feel(feel, world);
    world.sound(sound, { at: target });
  }

  static clones(player, clones, kind, world) {
    const { wisps, sound } = DAGGER_CLONE[kind];
    DaggerArt.smoke(player, clones, wisps, world);
    world.sound(sound, { at: clones[0] });
  }

  static cloneCut(player, clone, world) {
    const { size, strength, sound } = DAGGER_CLONE.strike;
    const { target, body } = clone;
    DaggerArt.cut(player, body.cut, 0, { target, angle: DaggerArt.toward(clone, target), size, strength }, world);
    world.sound(sound, { at: target });
  }

  static feel(kind, world, { stop, shake, zoom } = DAGGER_FEEL[kind]) {
    world.playHeavyImpact({ hitStop: stop, shake });
    if (zoom) world.camera.zoomPunch(zoom);
  }

  static feelEcho(player, world) {
    DaggerArt.feel('echo', world);
    player.heavyVisual.strike(DAGGER_FEEL.echo.dark);
  }

  static feelHeavy(player, phase, world) {
    const feel = DAGGER_FEEL.heavy[phase];
    DaggerArt.feel('heavy', world, feel);
    if (feel.dark) player.heavyVisual.strike(feel.dark);
  }
}
