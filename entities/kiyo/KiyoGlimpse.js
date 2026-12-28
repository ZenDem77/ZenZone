import { KIYO_BODY } from '../../data/kiyo/body.js';
import { KIYO_LAKE } from '../../data/kiyo/lake.js';
import { KiyoPose } from './KiyoPose.js';
import { KiyoWake } from './KiyoWake.js';

const TAU = Math.PI * 2;
const { step: STEP, girth, gone } = KIYO_BODY;

export class KiyoGlimpse {
  constructor(kind, center, angle, turn, look = KIYO_LAKE.glimpses.looks[kind]) {
    Object.assign(this, { kind, center, angle, turn, look, age: 0, wake: new KiyoWake() });
    this.stations = this.shape();
  }

  get alive() {
    return this.age < this.look.time;
  }

  get progress() {
    return Math.min(1, this.age / this.look.time);
  }

  get swell() {
    const { rise = 0.3 } = this.look;
    const { progress } = this;
    return KiyoPose.ease(Math.min(progress / rise, (1 - progress) / rise));
  }

  get length() {
    return Math.max(0, (this.look.stations ?? 0) - 1) * STEP;
  }

  update(dt) {
    this.age += dt;
    const before = this.crest;
    this.stations = this.shape();
    const { crest, look } = this;
    const moved = crest && before ? Math.hypot(crest.x - before.x, crest.y - before.y) / dt : 0;
    this.wake.update(dt, crest, moved, { width: look.wake ?? 0, on: Boolean(look.wake) && this.swell > 0.2 });
  }

  get crest() {
    const { stations, kind } = this;
    if (!stations.length) return null;
    return kind === 'shadow' ? stations[Math.floor(stations.length * 0.2)] : stations.reduce((best, spot) => (spot.z > best.z ? spot : best));
  }

  pointAt(distance) {
    const { center, angle, turn, look } = this;
    const bend = look.bend ?? KIYO_LAKE.glimpses.bend;
    const sweep = distance / bend;
    const forward = Math.sin(sweep) * bend;
    const aside = (1 - Math.cos(sweep)) * bend * turn;
    return { x: center.x + Math.cos(angle) * forward - Math.sin(angle) * aside, y: center.y + Math.sin(angle) * forward + Math.cos(angle) * aside };
  }

  shape() {
    const { kind, look } = this;
    if (!look.stations) return [];
    return kind === 'tail' ? this.tail() : this.trunk();
  }

  trunk() {
    const { look, age, progress, swell, length } = this;
    const { stations: count, high, travel = 0, slide = 0, waves = 0, rate = 0, low = 0, thick = 1 } = look;
    const moved = (progress - 0.5) * travel;
    return Array.from({ length: count }, (_, index) => {
      const part = index / (count - 1);
      const ends = Math.sin(Math.PI * part) ** 0.7 * swell;
      const lift = waves ? low + (high - low) * Math.max(0, Math.sin(part * waves * TAU + age * rate)) : high;
      return { ...this.pointAt(length / 2 - index * STEP + moved), along: index * STEP - age * slide, radius: girth.trunk * thick, z: gone + (lift - gone) * ends };
    });
  }

  tail() {
    const { look, age, swell, center, angle, turn } = this;
    const { stations: count, high, curl, rate } = look;
    let at = angle;
    let point = { x: center.x - Math.cos(angle) * count * STEP * 0.45, y: center.y - Math.sin(angle) * count * STEP * 0.45 };
    return Array.from({ length: count }, (_, index) => {
      const part = index / (count - 1);
      const out = { ...point, along: index * STEP, radius: KiyoPose.taper(part), z: gone + (high * part ** 0.6 + 2.9 * KiyoPose.ease(part / 0.4)) * swell };
      at += turn * (curl * part * part + 0.16 * Math.sin(age * rate - part * 4)) * 0.6;
      point = { x: point.x + Math.cos(at) * STEP, y: point.y + Math.sin(at) * STEP };
      return out;
    });
  }

  get eyes() {
    const { look, kind, center, angle, age } = this;
    if (kind !== 'eyes') return null;
    const { open, time, blink } = look;
    const shown = Math.min(KiyoPose.ease(age / open), KiyoPose.ease((time - age) / open));
    const shut = Math.max(0, 1 - Math.abs(age - blink.at) / blink.time);
    return { skull: { ...center, angle, radius: look.size }, open: shown * (1 - shut) };
  }

  get bubbles() {
    const { look, age, kind } = this;
    if (kind !== 'bubbles') return [];
    return Array.from({ length: look.count }, (_, index) => {
      const share = index / look.count;
      const born = share * look.time * 0.7;
      const wander = Math.sin(index * 2.4) * 16;
      const point = this.pointAt((share - 0.5) * look.travel);
      return { x: point.x + wander, y: point.y + Math.cos(index * 3.1) * 12, size: 3 + (index % 4) * 2, age: (age - born) / 0.7 };
    }).filter((bubble) => bubble.age > 0 && bubble.age < 1);
  }
}
