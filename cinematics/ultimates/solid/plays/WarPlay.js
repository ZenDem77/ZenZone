import { Comfort } from '../../../../systems/Comfort.js';
import { Vec } from '../../../worldEnd/solid/gl/Vec.js';
import { Track } from '../../../worldEnd/Track.js';
import { SolidPlay } from '../SolidPlay.js';

export class WarPlay extends SolidPlay {
  plan() {
    const { pebbles, slabs, chips, flecks, embers, arcs } = this.script;
    const thrown = ({ count, reach, size, up, out, spin }) => this.many(count, (random) => {
      const angle = random.range(0, Math.PI * 2);
      const far = random.range(...reach);
      return { way: [Math.cos(angle), 0, Math.sin(angle)], far, size: random.range(...size), up: random.range(...up), out: random.range(...out), axis: [random.range(-1, 1), random.range(-1, 1), random.range(-1, 1)], turn: random.range(0, 6), spin: random.range(-spin, spin), late: far * 0.004 };
    });
    this.slabs = thrown(slabs);
    this.chips = thrown(chips);
    this.pebbles = this.many(pebbles.count, (random) => {
      const angle = random.range(0, Math.PI * 2);
      const far = random.range(...pebbles.reach);
      return { spot: [Math.cos(angle) * far, 0, Math.sin(angle) * far], size: random.range(...pebbles.size), high: random.range(...pebbles.high), from: random.range(...pebbles.from), axis: [random.range(-1, 1), 1, random.range(-1, 1)], turn: random.range(0, 6) };
    });
    this.flecks = this.planBits(flecks.count);
    this.embers = this.planBits(embers.count);
    this.puffs = this.planBits(40);
    this.kick = this.planBits(16);
    this.arcList = this.planArcs(arcs);
  }

  high(time) {
    return Track.at(this.script.hero.high, time);
  }

  stones(time, rocks) {
    const { land } = this.beats;
    const { heart } = this;
    if (time < land) {
      this.pebbles.forEach(({ spot, size, high, from, axis, turn }) => {
        const rise = Track.ease('rest', Track.ramp(time, from, from + this.script.pebbles.rise));
        if (rise > 0) rocks.add(Vec.add(Vec.add(heart, spot), [0, high * rise + 0.05 * Math.sin(time * 6 + turn) - size, 0]), size, axis, turn + time * 1.6);
      });
      return;
    }
    [[this.slabs, this.script.slabs], [this.chips, this.script.chips]].forEach(([list, { pull }]) => list.forEach(({ way, far, size, up, out, axis, turn, spin, late }) => {
      const age = time - land - late;
      if (age <= 0) return;
      const flight = Math.min(age, (2 * up) / pull);
      const at = Vec.add(heart, way, far + out * flight);
      rocks.add([at[0], Math.max(-size * 0.35, up * flight - 0.5 * pull * flight * flight - size * 0.3), at[2]], size, axis, turn + spin * flight);
    }));
  }

  heat(time) {
    return this.at('heat', time);
  }

  charge(time) {
    return Track.pulse(time, 0.5, 1, 3.2) * 0.8;
  }

  foe(enemy, index, time) {
    const age = this.after(time) - 0.02;
    if (age <= 0 || !this.hits(enemy)) {
      const shake = Track.smooth(time, 2.1, 2.3) * 0.05 * Comfort.shake;
      return { lift: shake * Math.abs(Math.sin(time * 40 + index * 2)), lean: 0 };
    }
    const flight = Track.ramp(age, 0, 0.36);
    return { lift: 4 * 2.1 * flight * (1 - flight), lean: Math.sin(flight * Math.PI) * (index % 2 ? 0.7 : -0.7) };
  }

  lamps(time) {
    const { ground, high, color } = this.script.lamp;
    return [
      { at: Vec.add(this.heart, [0.1, Track.at(high, time), 0.4]), power: Track.at(ground, time), color },
      { at: [0, this.high(time) + 1.4, 0.7], power: time > 2.34 && time < 2.9 ? 9 : 0, color },
    ];
  }

  sky(time) {
    return { ...super.sky(time), uOpen: [1, this.at('open', time)] };
  }

  floor(time) {
    const { reach, wide, glow } = this.script.crack;
    return { ...super.floor(time), uCrack: [this.heart[0], this.heart[2], Track.at(reach, time), Track.at(glow, time)], uRift: [Track.at(wide, time), 0, 0, 0] };
  }

  air(time) {
    const { reach, thick, high, plume, bound } = this.script.smoke;
    return { uHeart: this.heart, uShaft: [Track.at(reach, time), Track.at(thick, time), Track.at(high, time), Track.at(plume, time)], uAim: this.aim, uBound: bound };
  }

  slashes(time, hero) {
    const { arcs, chop } = this.script;
    const age = (time - chop.from) / chop.life;
    const swings = this.arcs(time, this.arcList, arcs);
    if (age <= 0 || age >= 1) return swings;
    const ahead = [hero.model[8], hero.model[9], hero.model[10]].map((value) => -value);
    const flat = Vec.unit([ahead[0], 0, ahead[2]]);
    const { size, wide, power } = chop;
    return [...swings, { heart: [0, this.high(time) + 0.9, 0], across: Vec.scale(flat, size), along: [0, size * 1.25, 0], from: 2.3, to: 2.3 - 2.9 * Track.ease('out', Math.min(1, age * 2.3)), wide, age: age * 0.7, seed: 4, power, cover: 0.6, lean: 2 }];
  }

  lens(time, eye) {
    const { from, life, wide, color } = this.script.tear;
    const age = (time - from) / life;
    const tear = age >= 0 && age < 1 ? wide * (1 - Track.ease('in', age)) : 0;
    const aim = [0, time < this.beats.strikes ? 0.8 : this.high(time) + 0.6, 0];
    return { ...super.lens(time), ...this.aimed(eye, aim), ...this.ring(eye, this.heart, time, this.script.ring), uTear: [tear, 0, 0, 0], uTearColor: color };
  }

  glows(time, streaks, eye) {
    const { embers, flecks } = this.script;
    this.float(streaks, this.embers, time, { ...embers, at: this.heart, rise: 1.6, share: Track.smooth(time, 0.3, 0.8) * (1 - Track.smooth(time, 3.05, 3.28)) });
    this.spray(streaks, this.flecks, time, { ...flecks, at: Vec.add(this.heart, [0, 0.2, 0]), from: this.beats.land });
    if (time > 2.36 && time < 2.9) {
      const high = this.high(time);
      const before = this.high(time - 0.05);
      this.embers.slice(0, 12).forEach(({ angle, speed }) => {
        const side = [Math.cos(angle) * (0.25 + speed * 0.7), 0.4 + speed, Math.sin(angle) * (0.25 + speed * 0.7)];
        streaks.add(Vec.add(side, [0, before + (before - high) * 1.5, 0]), Vec.add(side, [0, high, 0]), 0.004, [1.5, 0.5, 0.14], 1, 0.03);
      });
    }
    const age = (time - this.beats.land) / 0.16;
    if (age >= 0 && age < 1) SolidPlay.star(streaks, eye, Vec.add(this.heart, [0, 0.7, 0]), 6 * (1 - age), [4, 1.9, 0.7], 0.3);
  }

  dust(time, dust) {
    this.blast(dust, this.kick, time, { at: this.heart, from: 2.35, life: 0.5, reach: 4, high: 1.2, size: 0.9, strength: 0.6 });
    this.blast(dust, this.puffs, time, { at: this.heart, from: this.beats.land, life: 0.55, reach: 14, high: 4.6, size: 2.2, strength: 0.8 });
  }
}
