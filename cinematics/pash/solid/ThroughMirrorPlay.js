import { PASH_SOLID } from '../../../data/pash/solid.js';
import { Track } from '../../worldEnd/Track.js';
import { Vec } from '../../worldEnd/solid/gl/Vec.js';
import { BreathPlay } from './BreathPlay.js';

const { bubbles: BUBBLES, colors: COLORS, under: UNDER } = PASH_SOLID;
const TAU = Math.PI * 2;

export class ThroughMirrorPlay extends BreathPlay {
  constructor(...parts) {
    super(...parts);
    this.span = Math.min(1.5, Math.max(0.85, Vec.length(this.spot) / 8));
    this.bubbles = this.many(BUBBLES.seed, BUBBLES.count, (random) => ({ angle: random.range(0, TAU), far: Math.sqrt(random.next()) * BUBBLES.reach, start: random.next(), speed: random.range(...BUBBLES.speed), size: random.range(...BUBBLES.size), phase: random.range(0, TAU) }));
  }

  aimOf() {
    const { boss, spots: { start } } = this.scene;
    const way = [start.x - boss.x, 0, start.y - boss.y];
    return Vec.length(way) < 1 ? super.aimOf() : Vec.unit(way);
  }

  strikeSpot() {
    return this.scene.spots.start;
  }

  heroHigh(time) {
    const { punch, burst } = this.beats;
    return time < punch || time >= burst ? super.heroHigh() : this.at(this.script.hero.deep, time);
  }

  tumble(time) {
    return time < this.beats.burst ? 0 : this.scene.body.spin;
  }

  echo(time, below) {
    const { echo } = this.script;
    const { under, burst } = this.beats;
    if (time >= burst || (below && time < under)) return null;
    const pose = this.posed(echo.pose, time);
    const cloth = { sway: [Math.sin(time * 2.6) * 0.16, 0.12 + Math.cos(time * 2.1) * 0.1], flutter: 0.03 };
    const own = { ...pose, ...cloth, robed: this.scene.boss.robed, echo: 1, expression: 'calm', glow: this.at(echo.glow, time) };
    if (time < under) return { ...own, at: [0, 0, 0], yaw: this.aimYaw };
    return { ...own, at: this.local(this.at(echo.at, time), this.spot), yaw: this.aimYaw };
  }

  winds(time) {
    const { lifting, falling, rising } = this.script;
    const { punch, hit } = this.beats;
    const found = [];
    const hold = this.at(lifting.opacity, time);
    const hero = this.place(this.scene.player, this.heroHigh(time));
    if (time < punch && hold > 0.003) found.push({ kind: 'lifting', at: Vec.add(Vec.add(hero, this.aim, -1.25), [0, -0.45, 0]), aim: this.aim, size: lifting.size, opacity: hold, speed: 0.8, worn: 0.12 });
    const fall = this.at(falling.opacity, time);
    if (time < hit && fall > 0.003) found.push({ kind: 'storm', at: Vec.add(this.spot, [0, this.at(falling.high, time) + falling.size * falling.long * 0.8, 0]), aim: [0, -1, 0], up: this.aim, size: falling.size, long: falling.long, opacity: fall, speed: 3, worn: this.at(falling.worn, time), bright: this.at(falling.bright, time) });
    const rise = this.at(rising.opacity, time);
    if (time >= hit && rise > 0.003) {
      const size = this.at(rising.size, time);
      found.push({ kind: 'storm', at: Vec.add(hero, [0, -size * rising.below, 0]), aim: [0, 1, 0], up: Vec.scale(this.aim, -1), size, long: 1, opacity: rise * 0.9, speed: 3.4, worn: this.at(rising.worn, time), bright: 1.3 });
    }
    return found;
  }

  broken(time) {
    const { size, hole, light } = this.script.broken;
    return { size: this.at(size, time), hole: this.at(hole, time), light: this.at(light, time) };
  }

  glows(time, streaks, pash, below) {
    if (!below) {
      super.glows(time, streaks);
      return;
    }
    const { hit } = this.beats;
    const push = Track.ramp(time, hit, this.beats.burst);
    this.bubbles.forEach(({ angle, far, start, speed, size, phase }) => {
      const high = -BUBBLES.tall + ((start * BUBBLES.tall + time * speed * (1 + push * 2)) % BUBBLES.tall);
      if (high > -0.1) return;
      const reach = far * (1 - push * 0.4);
      const spot = Vec.add(this.spot, [Math.cos(angle) * reach + Math.sin(time * 5 + phase) * 0.12, high, Math.sin(angle) * reach + Math.cos(time * 4 + phase) * 0.12]);
      streaks.add(spot, Vec.add(spot, [0, size * (0.4 + push * 6), 0]), size, Vec.scale([0.5, 0.52, 0.62], 0.7), 0.35);
    });
  }

  lamps(time) {
    const { hole, light } = this.broken(time);
    if (light <= 0.01) return [];
    const { hit, burst } = this.beats;
    const hero = this.place(this.scene.player, this.heroHigh(time));
    const struck = time >= hit && time < burst ? 1 - Track.ramp(time, hit, burst) * 0.6 : 0;
    return [{ at: Vec.add(this.spot, [0, time < burst ? -0.6 : 0.6, 0]), power: light * hole * 2.2, color: COLORS.hot }, { at: Vec.add(hero, [0, -0.8, 0]), power: struck * 9, color: COLORS.hot }];
  }

  air(time, below) {
    if (!below) return super.air(time);
    return { uHeart: this.spot, uAim: [0, 1, 0], uShaft: [0, 0, this.broken(time).hole, this.at(this.script.shaft, time)], uBolt: [0, 0, 0, 0], uBound: [26, UNDER.water] };
  }
}
