import { Comfort } from '../../../../systems/Comfort.js';
import { Vec } from '../../../worldEnd/solid/gl/Vec.js';
import { Track } from '../../../worldEnd/Track.js';
import { SolidPlay } from '../SolidPlay.js';

export class WarPlay extends SolidPlay {
  plan() {
    const { pebbles, flecks, embers, arcs, fountain, spurts, inkSlabs, inkChips } = this.script;
    this.thrown = [inkSlabs, inkChips].map(({ count, reach, size, up, out, spin, pull }) => ({ pull, list: this.many(count, (random) => {
      const angle = random.range(0, Math.PI * 2);
      const far = random.range(...reach);
      return { way: [Math.cos(angle), 0, Math.sin(angle)], far, size: random.range(...size), up: random.range(...up), out: random.range(...out), axis: [random.range(-1, 1), random.range(-1, 1), random.range(-1, 1)], turn: random.range(0, 6), spin: random.range(-spin, spin), late: far * 0.004 };
    }) }));
    this.pebbles = this.many(pebbles.count, (random) => {
      const angle = random.range(0, Math.PI * 2);
      const far = random.range(...pebbles.reach);
      return { spot: [Math.cos(angle) * far, 0, Math.sin(angle) * far], size: random.range(...pebbles.size), high: random.range(...pebbles.high), from: random.range(...pebbles.from), axis: [random.range(-1, 1), 1, random.range(-1, 1)], turn: random.range(0, 6) };
    });
    this.flecks = this.planBits(flecks.count);
    this.embers = this.planBits(embers.count);
    this.puffs = this.planBits(44);
    this.kick = this.planBits(24);
    this.fountain = this.planBits(fountain.count);
    this.comets = this.planBits(this.script.comet.count);
    this.spurts = this.planBits(spurts.count);
    this.arcList = this.planArcs(arcs);
  }

  high(time) {
    return Track.at(this.script.hero.high, time);
  }

  ride(time) {
    return this.high(time);
  }

  subject(time) {
    return [0, this.high(time) + 1, 0];
  }

  stones(time, rocks, eye) {
    if (time < this.beats.land) this.hover(time, rocks);
    else super.stones(time, rocks, eye);
  }

  hover(time, rocks) {
    this.pebbles.forEach(({ spot, size, high, from, axis, turn }) => {
      const rise = Track.ease('rest', Track.ramp(time, from, from + this.script.pebbles.rise));
      if (rise > 0) rocks.add(Vec.add(Vec.add(this.heart, spot), [0, high * rise + 0.05 * Math.sin(time * 6 + turn) - size, 0]), size, axis, turn + time * 1.6);
    });
  }

  inkStones(time, rocks) {
    const { land } = this.beats;
    if (time < land) {
      this.hover(time, rocks);
      return;
    }
    this.thrown.forEach(({ list, pull }) => list.forEach(({ way, far, size, up, out, axis, turn, spin, late }) => {
      const age = time - land - late;
      if (age <= 0) return;
      const flight = Math.min(age, (2 * up) / pull);
      const at = Vec.add(this.heart, way, far + out * flight);
      rocks.add([at[0], Math.max(-size * 0.35, up * flight - 0.5 * pull * flight * flight - size * 0.3), at[2]], size, axis, turn + spin * flight);
    }));
  }

  line(share) {
    const [from, to] = this.script.fountain.long;
    return Vec.add(this.heart, this.aim, from + (to - from) * share);
  }

  heat(time) {
    return this.at('heat', time);
  }

  charge(time) {
    return Track.pulse(time, 0.5, 1, 3.2) * 0.8;
  }

  foe(enemy, index, time) {
    if (time < this.beats.land) {
      const shake = Track.smooth(time, 2.1, 2.3) * 0.05 * Comfort.shake;
      return { lift: shake * Math.abs(Math.sin(time * 40 + index * 2)), lean: 0 };
    }
    return this.toss(enemy, index, time, this.script.ruin.toss);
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
    this.renderSpurts(time, streaks);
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

  gleam(time, streaks) {
    const { hoops, motes } = this.script.slow;
    const hush = this.hush(time);
    const passed = this.tempo.since(time);
    for (let index = 0; index < hoops.count; index++) {
      const born = hoops.first + index * hoops.gap;
      const age = (passed - born) / hoops.life;
      if (age <= 0 || age >= 1) continue;
      SolidPlay.hoop(streaks, { at: [0, this.high(this.tempo.at(born)) + 0.3 + age * 1.6, 0], across: [1, 0, 0], along: [0, 0, 1], reach: hoops.reach[0] + (hoops.reach[1] - hoops.reach[0]) * Track.ease('out', age), wide: hoops.wide * (1 - age * 0.7), color: Vec.scale(hoops.color, hush * (1 - age) ** 1.4), seed: index * 2.1 });
    }
    this.float(streaks, this.embers, passed, { ...this.script.embers, ...motes, at: [0, this.high(time) - motes.high * 0.5, 0], share: hush });
  }

  renderSpurts(time, streaks) {
    const { life, speed, size, color } = this.script.spurts;
    this.spurts.forEach(({ angle, speed: share, lift, wide, late }) => {
      const age = time - this.beats.land - 0.02 - share * 0.09;
      const own = life * (0.5 + 0.5 * late);
      if (age <= 0 || age >= own) return;
      const rate = speed[0] + (speed[1] - speed[0]) * lift;
      const lean = [Math.cos(angle) * 0.28, 1, Math.sin(angle) * 0.28];
      const spot = (moment) => Vec.add(Vec.add(this.line(share), lean, (rate * (1 - Math.exp(-4 * moment))) / 4), [0, -9 * moment * moment, 0]);
      streaks.add(spot(Math.max(0, age - 0.03)), spot(age), size * wide * 0.3, Vec.scale(color, (1 - age / own) ** 1.2), 0.8, size * wide);
    });
  }

  dust(time, dust) {
    const { land } = this.beats;
    this.blast(dust, this.kick, time, { at: this.heart, from: 2.36, life: 0.5, reach: 6.5, high: 2, size: 1.2, strength: 0.85, shell: 0.6, heat: 1.2, cool: 4 });
    this.blast(dust, this.puffs, time, { at: this.heart, from: land, life: 0.44, reach: 17, high: 4, size: 2, strength: 0.9, shell: 0.72, heat: 1.1, cool: 4, fade: 1 });
    this.surge(dust, time, this.script.ruin.surge);
    this.comet(dust, this.comets, time, (moment) => [0, this.high(moment) + 1, 0], this.script.comet);
    const { life, high, size, strength, heat } = this.script.fountain;
    this.fountain.forEach(({ angle, speed, lift, wide, turn, seed }) => {
      const age = (time - land - 0.02 - speed * 0.09) / life;
      if (age <= 0 || age >= 1) return;
      const out = Track.ease('out', age);
      dust.add(Vec.add(Vec.add(this.line(speed), this.right, Math.cos(angle) * (0.4 + out * 1.7)), [0, high * lift * out + 0.4, 0]), size * wide * (0.45 + out), this.script.colors.smoke, strength * Math.min(1, age * 14) * (1 - age), seed, { turn: turn + age, stretch: 1.1, heat: heat * (1 - age) ** 2.4 });
    });
  }
}
