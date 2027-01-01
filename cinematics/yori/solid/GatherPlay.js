import { SOLID_ULTIMATE } from '../../../data/ultimates/solid.js';
import { YORI_SOLID } from '../../../data/yori/solid.js';
import { Easing } from '../../Easing.js';
import { Track } from '../../worldEnd/Track.js';
import { Frame } from '../../worldEnd/solid/gl/Frame.js';
import { Vec } from '../../worldEnd/solid/gl/Vec.js';
import { StarPlay } from './StarPlay.js';

const { gathering: GATHERING, pulled: PULLED, gust: GUST, ring: RING, leap: LEAP, colors: COLORS } = YORI_SOLID;
const { unit } = SOLID_ULTIMATE;
const TAU = Math.PI * 2;
const MIDDLE = 0.5;

export class GatherPlay extends StarPlay {
  constructor(script, scene, ground) {
    super(script, scene, ground);
    const away = Vec.length(this.place(scene.player));
    this.span = Math.max(1, (away + 60) / 98);
    this.grains = this.many(PULLED.seed, PULLED.count, (random) => ({ angle: random.range(0, TAU), reach: random.range(...PULLED.reach), high: random.range(...PULLED.high), shift: random.next(), pace: random.range(0.7, 1.3), size: random.range(...PULLED.size) }));
    this.gusts = this.many(GUST.seed, GUST.count, (random, index) => ({ wave: index % 3, angle: random.range(0, TAU), pace: random.range(0.55, 1), high: random.range(...GUST.high), size: random.range(...GUST.size), curl: random.range(0.1, 0.5) }));
  }

  get home() {
    return this.scene.spot;
  }

  get leaves() {
    return false;
  }

  bossYaw(time) {
    const { start, spot } = this.scene;
    const way = [spot.x - start.x, 0, spot.y - start.y];
    const gone = Track.smooth(time, this.beats.leap * 0.35, this.beats.leap);
    if (Vec.length(way) < 1) return this.aimYaw;
    const from = Math.atan2(-way[0], -way[2]);
    return this.aimYaw + Math.atan2(Math.sin(from - this.aimYaw), Math.cos(from - this.aimYaw)) * (1 - gone);
  }

  starAt(time) {
    const { high, ahead } = this.script.star;
    return this.local([0, this.at(high, time), this.at(ahead, time)]);
  }

  star(time) {
    return time < this.beats.turn ? null : super.star(time);
  }

  get backBlades() {
    return this.scene.time < this.beats.call ? [0, 1, 2, 3] : [];
  }

  loose(time, yori) {
    const { beats, scene: { star, turn } } = this;
    if (time < beats.call || time >= beats.turn) return [];
    const { orbit, push, most, spin, bob, out, each, size } = GATHERING;
    const radius = (star.radius / unit) * size;
    const whole = this.starFrame({ at: this.starAt(time), size: radius, turn, tilt: this.at(this.script.star.tilt, time) });
    return [1, 2, 3, 4].map((number) => {
      const index = number - 1;
      const left = Math.max(0, beats[`lock${number}`] - time);
      const slot = turn + (index / 4) * TAU;
      const shown = Easing.inOut(this.ramp(time, beats.call + index * each, beats.call + index * each + out));
      const angle = slot - left * orbit;
      const [along, across] = whole.spun(angle);
      const own = left * spin;
      const x = Vec.add(Vec.scale(along, Math.cos(own)), across, Math.sin(own));
      const z = Vec.add(Vec.scale(across, Math.cos(own)), along, -Math.sin(own));
      const middle = Vec.add(Vec.add(whole.at, along, radius * (MIDDLE + Math.min(most, left * push))), [0, 1, 0], Math.sin(left * 7 + index) * bob * Math.min(1, left * 4));
      const scale = radius * (0.72 + 0.28 * shown);
      const held = Frame.of({ at: Vec.add(middle, x, -scale * MIDDLE), x, y: whole.axes.y, z, scale });
      const back = yori.slot(index);
      return { frame: StarPlay.blend(back, held, shown), heat: 0.15 + 0.85 * this.ramp(time, beats[`lock${number}`], beats[`lock${number}`] + 0.12), wide: star.wide * 0.5 + 0.5, curl: 1 - (1 - star.curl) * shown };
    });
  }

  locked(time) {
    return [1, 2, 3, 4].filter((number) => time >= this.beats[`lock${number}`]);
  }

  hubShown(time) {
    return Track.smooth(time, this.beats.lock1 - 0.1, this.beats.lock1 + 0.05);
  }

  hub(time) {
    const { beats, scene: { star, turn } } = this;
    if (time < beats.lock1 - 0.1 || time >= beats.turn) return null;
    const whole = this.starFrame({ at: this.starAt(time), size: (star.radius / unit) * GATHERING.size * this.hubShown(time), turn, tilt: this.at(this.script.star.tilt, time) });
    return { frame: whole.hub, heat: 0.25 * this.locked(time).length };
  }

  lampAt(time) {
    return this.starAt(time);
  }

  extraLamps(time) {
    const last = this.locked(time).at(-1);
    if (!last || time > this.beats.grow) return [];
    const age = time - this.beats[`lock${last}`];
    return [{ at: this.starAt(time), power: 26 * Math.max(0, 1 - age / 0.16) ** 2, color: COLORS.hot }];
  }

  swirl(time) {
    const { beats } = this;
    return Math.max(Track.smooth(time, beats.call, beats.lock2) * 0.9, 0) * (1 - Track.smooth(time, beats.draw, beats.still));
  }

  front(time) {
    const { beats } = this;
    const age = time - beats.grow;
    if (age <= 0 || age > 1.7) return [0, 0];
    return [3 + 44 * (1 - (1 - age / 1.7) ** 2), (1 - age / 1.7) * 0.35];
  }

  glows(time, streaks) {
    const { beats } = this;
    super.glows(time, streaks);
    this.locked(time).forEach((number) => this.spray(streaks, { at: this.starAt(time), age: time - beats[`lock${number}`], wide: 0.7 }));
  }

  sand(time, streaks) {
    const { beats } = this;
    const heart = this.place(this.home);
    const pull = Track.smooth(time, beats.call, beats.lock1) * (1 - Track.smooth(time, beats.grow, beats.pass));
    const tone = Vec.scale(COLORS.dust, 1.7);
    if (pull > 0.01) this.few(this.grains).forEach(({ angle, reach, high, shift, pace, size }) => {
      const { turn, time: life, long } = PULLED;
      const spot = (when) => {
        const share = ((when * pace) / life + shift) % 1;
        const far = reach * (1 - share) ** 0.8 + 0.4;
        const at = angle + turn * share * share * 2;
        return { share, at: [heart[0] + Math.cos(at) * far, high * (1 - share) * 0.5 + 5 * share ** 3, heart[2] + Math.sin(at) * far] };
      };
      const [from, to] = [spot(time - long), spot(time)];
      if (from.share <= to.share) streaks.add(from.at, to.at, size * 0.3, Vec.scale(tone, pull * Math.sin(to.share * Math.PI)), 0.8, size);
    });
    if (time > beats.grow && time < beats.still) this.few(this.gusts).forEach(({ wave, angle, pace, high, size, curl }) => {
      const age = time - beats.grow - wave * GUST.every;
      const share = age / GUST.time;
      if (share <= 0 || share >= 1) return;
      const spot = (when) => {
        const far = 2 + GUST.speed * pace * when * (1 - when * 0.3);
        const at = angle + curl * when * 2;
        return [heart[0] + Math.cos(at) * far, high * (0.3 + when), heart[2] + Math.sin(at) * far];
      };
      streaks.add(spot(Math.max(0, age - GUST.long)), spot(age), size * 0.4, Vec.scale(tone, (1 - share) * 1.5), 0.8, size);
    });
  }

  dust(time, dust) {
    const { beats, scene: { start } } = this;
    const heart = this.place(this.home);
    this.ringOf(dust, { at: this.place(start), age: time - 0.04, settings: { ...LEAP, reach: [0.6, LEAP.reach], size: [0.4, LEAP.size] } });
    this.ringOf(dust, { at: heart, age: time - beats.leap, settings: { ...LEAP, reach: [0.6, LEAP.reach * 1.4], size: [0.5, LEAP.size * 1.4] } });
    [0, 1, 2].forEach((wave) => this.ringOf(dust, { at: heart, age: time - beats.grow - wave * GUST.every, settings: RING }));
  }
}
