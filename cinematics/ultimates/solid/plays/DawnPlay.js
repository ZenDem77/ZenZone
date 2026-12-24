import { Vec } from '../../../worldEnd/solid/gl/Vec.js';
import { Frame } from '../../../worldEnd/solid/gl/Frame.js';
import { Track } from '../../../worldEnd/Track.js';
import { SOLID_ULTIMATE } from '../../../../data/ultimates/solid.js';
import { SolidPlay } from '../SolidPlay.js';

export class DawnPlay extends SolidPlay {
  plan() {
    const { swords, arcs, motes, flecks } = this.script;
    const { count = this.settings.art.swords, last, spread, lean, scale } = swords;
    const reach = this.settings.radius / SOLID_ULTIMATE.unit;
    this.swords = this.many(count, (random, index) => {
      const angle = index * 2.4;
      const out = [Math.cos(angle), 0, Math.sin(angle)];
      return {
        at: this.timeOf((index / count) * last), land: this.timeOf((index / count) * last + swords.fall),
        spot: Vec.add(this.heart, [out[0] * reach * spread[0], 0, out[2] * reach * spread[1]]),
        yaw: random.range(0, 3), pitch: out[2] * lean + random.range(-0.05, 0.05), roll: -out[0] * lean, scale: scale * random.range(0.85, 1.2), bits: this.planBits(12),
      };
    });
    this.arcList = this.planArcs(arcs);
    this.motes = this.planBits(motes.count);
    this.flecks = this.planBits(flecks.count);
    this.puffs = this.planBits(46);
    this.column = this.planBits(22);
    this.comets = this.planBits(this.script.comet.count);
  }

  wounds() {
    const { ruin } = this.script;
    const { sword } = ruin;
    return { ...ruin, bowls: [...this.swords.map(({ spot, land }) => ({ ...sword, at: [spot[0] - this.heart[0], spot[2] - this.heart[2]], from: land })), ...ruin.bowls] };
  }

  foe(enemy, index, time) {
    const hop = this.swords.reduce((sum, { land }) => sum + (time > land ? Math.exp(-(time - land) * 16) * Math.sin(Math.min(1, (time - land) * 14) * Math.PI) : 0), 0);
    const { lift, lean } = this.toss(enemy, index, time, this.script.ruin.toss);
    return { lift: lift + (time < this.beats.land ? hop * 0.22 : 0), lean: lean + (time < this.beats.land ? hop * 0.12 * (index % 2 ? 1 : -1) : 0) };
  }

  static planted(spot, { yaw, pitch, roll }, scale, away, sink) {
    const frame = Frame.turned({ at: [0, 0, 0], yaw, pitch, roll });
    const up = [frame[4], frame[5], frame[6]];
    return Frame.turned({ at: Vec.add(spot, up, away - sink * scale), yaw, pitch, roll, scale });
  }

  tipHigh(time) {
    const { from, high, ease, sink, scale, plunge } = this.script.giant;
    const { land } = this.beats;
    if (time >= land) return -sink * scale * Track.ease('out', Track.ramp(time, land, land + plunge));
    return (high - sink * scale) * (1 - Track.ease(ease, Track.ramp(time, this.timeOf(from), land)));
  }

  subject(time) {
    return Vec.add(this.heart, [0, Math.max(0, this.tipHigh(time)) + 0.6, 0]);
  }

  relics(time) {
    const { swords, giant } = this.script;
    const small = this.swords.filter(({ at }) => time > at).map(({ at, land, spot, scale, ...turn }) => ({
      frame: DawnPlay.planted(spot, turn, scale, swords.high * (1 - Track.ease('in', Track.ramp(time, at, land))), swords.sink),
      power: swords.power * (1 + 1.4 * Math.exp(-Math.max(0, time - land) * 9) * (time > land ? 1 : 0)),
      fade: 1 - Track.ramp(time, ...swords.fade),
    }));
    const from = this.timeOf(giant.from);
    if (time <= from) return small;
    const away = this.inking ? giant.high * (1 - Track.ease(giant.ease, Track.ramp(time, from, this.beats.land))) : this.tipHigh(time) + giant.sink * giant.scale;
    return [...small, { frame: DawnPlay.planted(this.heart, { yaw: giant.yaw, pitch: 0, roll: 0 }, giant.scale, away, giant.sink), power: Track.at(giant.power, time), fade: 1 - Track.ramp(time, ...giant.fade) }].filter(({ fade }) => fade > 0);
  }

  charge(time) {
    return Track.smooth(time, 0.55, 1);
  }

  lamps(time, hero) {
    const { lamp } = this.script;
    const tip = SolidPlay.bladePoint(hero, 0.7);
    const latest = this.swords.findLast(({ land }) => time > land);
    return [
      { at: Vec.add(this.heart, [0, Track.at(lamp.high, time), 0]), power: time < this.beats.ink ? 0 : Track.at(lamp.heart, time), color: lamp.color },
      { at: tip, power: lamp.hand * this.charge(time) * (1 - Track.smooth(time, 2.9, 3.2)), color: lamp.color },
      ...(latest ? [{ at: Vec.add(latest.spot, [0, 1, 0]), power: 60 * Math.exp(-(time - latest.land) * 8), color: lamp.color }] : []),
    ];
  }

  sky(time) {
    const { reach, power } = this.script.open;
    return { ...super.sky(time), uOpen: [Track.at(reach, time), Track.at(power, time)] };
  }

  floor(time) {
    const { reach, wide, glow, before } = this.script.crack;
    const early = this.inking ? 0 : Track.at(before, this.tempo.since(time));
    const open = early + (time > this.beats.land ? (reach - early) * Track.ease('out', Track.ramp(time, this.beats.land, this.beats.land + 0.08)) : 0);
    return { ...super.floor(time), uCrack: [this.heart[0], this.heart[2], open, Track.at(glow, time)], uRift: [wide, 0, 0, 0] };
  }

  air(time) {
    const { shaft: { wide, power, mist, bound }, walls, giant } = this.script;
    return { uHeart: this.heart, uShaft: [Track.at(wide, time), Track.at(power, time), Track.at(mist, time), Track.at(walls.power, time)], uAim: [Math.cos(giant.yaw), walls.long, -Math.sin(giant.yaw)], uBound: bound };
  }

  slashes(time) {
    return this.arcs(time, this.arcList, this.script.arcs);
  }

  lens(time, eye) {
    return { ...super.lens(time), ...this.aimed(eye, time < this.beats.strikes ? [0, 0.8, 0] : this.heart), ...this.ring(eye, this.heart, time, this.script.ring) };
  }

  glows(time, streaks, eye, hero) {
    const { motes, flecks } = this.script;
    const close = time < this.beats.strikes;
    this.float(streaks, this.motes, time, { ...motes, at: close ? [0, 0, 0] : this.heart, reach: close ? 4 : motes.reach, high: close ? 3.4 : motes.high, share: Track.smooth(time, 0.3, 0.8) * (1 - Track.smooth(time, 3.05, 3.28)) });
    this.spray(streaks, this.flecks, time, { ...flecks, at: Vec.add(this.heart, [0, 0.2, 0]), from: this.beats.land });
    this.swords.forEach(({ spot, land, bits }) => {
      this.spray(streaks, bits, time, { ...flecks, speed: [4, 12], life: 0.32, at: Vec.add(spot, [0, 0.1, 0]), from: land });
      const { life, high, wide, color } = this.script.pillar;
      const lit = 1 - (time - land) / life;
      if (lit > 0 && lit < 1) streaks.add(spot, Vec.add(spot, [0, high * (0.5 + 0.5 * lit), 0]), wide * lit, Vec.scale(color, lit * lit), 0.9, wide * lit * 0.25);
      const age = (time - land) / 0.14;
      if (age > 0 && age < 1) SolidPlay.star(streaks, eye, Vec.add(spot, [0, 0.3, 0]), 2.4 * (1 - age), [3, 1.7, 0.9]);
    });
    const shine = Track.pulse(time, 0.72, 0.9, 1.3);
    if (shine > 0) SolidPlay.star(streaks, eye, SolidPlay.bladePoint(hero, 0.92), 0.95 * shine, [3.4, 2.2, 1.3], 0.2);
  }

  gleam(time, streaks, eye) {
    const { hoops, sight } = this.script.slow;
    const hush = this.hush(time);
    const passed = this.tempo.since(time);
    const tip = Math.max(0, this.tipHigh(time));
    for (let index = 0; index < hoops.count; index++) {
      const born = hoops.first + index * hoops.gap;
      const age = (passed - born) / hoops.life;
      if (age <= 0 || age >= 1) continue;
      const high = this.tipHigh(this.tempo.at(born)) + 0.4;
      SolidPlay.hoop(streaks, { at: Vec.add(this.heart, [0, high + age * 0.8, 0]), across: [1, 0, 0], along: [0, 0, 1], reach: hoops.reach[0] + (hoops.reach[1] - hoops.reach[0]) * Track.ease('out', age), wide: hoops.wide * (1 - age * 0.7), color: Vec.scale(hoops.color, hush * (1 - age) ** 1.4), seed: index * 2.1 });
    }
    if (tip > 0.2) {
      const power = hush * Track.smooth(passed, ...sight.grow) * (0.8 + 0.2 * Math.sin(passed * 31));
      streaks.add(this.heart, Vec.add(this.heart, [0, tip, 0]), sight.wide, Vec.scale(sight.color, power), 0.5);
      SolidPlay.star(streaks, eye, Vec.add(this.heart, [0, 0.12, 0]), sight.star * power, sight.color, 0.3);
    }
    this.float(streaks, this.motes, passed, { ...this.script.motes, ...this.script.slow.motes, at: this.heart, share: hush });
  }

  dust(time, dust) {
    this.swords.forEach(({ spot, land, bits }) => this.blast(dust, bits, time, { at: spot, from: land, life: 0.5, reach: 2.6, high: 3.4, size: 0.85, strength: 0.8, heat: 1.3, cool: 5 }));
    this.surge(dust, time, this.script.ruin.surge);
    this.comet(dust, this.comets, time, (moment) => Vec.add(this.heart, [0, this.tipHigh(moment) + this.script.giant.sink * this.script.giant.scale, 0]), this.script.comet);
    this.blast(dust, this.puffs, time, { at: this.heart, from: this.beats.land, life: 0.46, reach: 15, high: 2.6, size: 1.9, strength: 0.85, shell: 0.7, heat: 1.2, cool: 4, fade: 1 });
    this.blast(dust, this.column, time, { at: this.heart, from: this.beats.land, life: 0.42, reach: 5.5, high: 9, size: 1.6, strength: 0.8, heat: 1.5, cool: 3, fade: 1.1 });
  }
}
