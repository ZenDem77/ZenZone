import { DAGGER_HEAD } from '../../../data/dagger/model.js';
import { DAGGER_SOLID } from '../../../data/dagger/solid.js';
import { Tint } from '../../worldEnd/Tint.js';
import { Frame } from '../../worldEnd/solid/gl/Frame.js';
import { Vec } from '../../worldEnd/solid/gl/Vec.js';
import { LinkChain } from '../../worldEnd/solid/shapes/LinkChain.js';
import { Track } from '../../worldEnd/Track.js';
import { SolidPlay } from '../../ultimates/solid/SolidPlay.js';
import { BoltShape } from './BoltShape.js';
import { ChainShape } from './ChainShape.js';
import { DaggerPlay } from './DaggerPlay.js';

const TAU = Math.PI * 2;
const HEART = [0, 1, 0];
const { standing: STANDING } = DAGGER_SOLID;

export class NowherePlay extends DaggerPlay {
  static trial(state, stage) {
    const { x, y } = state.player;
    return { settings: stage, origin: { x, y }, center: { x, y }, angle: 0, targets: [] };
  }

  plan() {
    const { crown, bolt, streaks, sparks } = this.script;
    this.middle = this.heart;
    this.reach = this.settings.radius;
    this.arcs = Array.from({ length: crown.count }, (_, index) => ({ angle: ((index + 0.5) / crown.count) * TAU, late: (index * 0.37) % 0.24, turn: index * 2.4 }));
    this.main = BoltShape.path(Vec.add(this.heart, bolt.from), Vec.add(this.heart, [0, 1.7, 0]), { seed: 7 });
    this.forks = BoltShape.branches(this.main, { seed: 9, count: bolt.forks, long: [1.2, 3.4] });
    this.bits = this.planBits(sparks.count);
    this.colors = streaks.colors.map((color) => Vec.scale(Tint.linear(color), streaks.power));
    this.streaks = DaggerPlay.seeded(streaks.seed, streaks.count, (random, index) => ({ angle: ((index + random.next()) / streaks.count) * TAU, far: random.range(...streaks.reach), high: random.range(...streaks.high), wide: random.range(...streaks.wide), late: random.range(0, 0.5), bend: random.range(-0.7, 0.7), color: this.colors[index % this.colors.length] }));
  }

  radius(time) {
    const { spread: [from, to], drain: [start] } = this.beats;
    if (time < start - 0.2) return 0;
    const pool = this.at('pool', time);
    return pool + (this.full - pool) * Track.ease('soft', Track.ramp(time, from, to));
  }

  flames(time) {
    const { spread: [from] } = this.beats;
    return { middle: this.middle, radius: this.radius(time), size: Track.smooth(time, from, from + 0.18) * (1 - Track.smooth(time, this.view.leave[0], this.view.leave[1])) };
  }

  chains(time, { iron }) {
    this.crowned(time, iron);
    this.stand(time, iron);
  }

  crowned(time, iron) {
    const { chains: [from, to], face } = this.beats;
    if (time < from || time >= face) return;
    const { high, out, size, top } = this.script.crown;
    const shot = Track.ramp(time, from, to);
    const peak = Vec.add(this.middle, [0, high, 0]);
    this.arcs.forEach(({ angle, late, turn }) => {
      const share = Track.ease('out', Track.ramp(shot, late, 1));
      if (share <= 0.02) return;
      const foot = this.foot(angle);
      const middle = Vec.add(foot, [Math.cos(angle) * out, high * 1.12, Math.sin(angle) * out]);
      const curve = LinkChain.curve(foot, middle, Vec.add(peak, [Math.cos(turn) * top, Math.sin(turn * 2) * top * 0.4, Math.sin(turn) * top]));
      const long = Vec.length(Vec.sub(foot, peak)) * 1.28 * share;
      iron.add((t) => curve(t * share), ChainShape.count(long, size), size);
    });
  }

  stand(time, iron) {
    const { face, land } = this.beats;
    if (time < face) return;
    const raised = Track.smooth(time, land, face) * (1 - Track.smooth(time, ...this.view.leave));
    const high = STANDING.high * raised;
    if (high < 0.3) return;
    DaggerPlay.standing().forEach(({ angle, phase }) => {
      const foot = this.foot(angle);
      const sway = Math.sin(time * 1.1 + phase) * STANDING.sway;
      iron.add((t) => [foot[0] + Math.cos(angle) * STANDING.lean * t + sway * Math.sin(t * Math.PI), high * t, foot[2] + Math.sin(angle) * STANDING.lean * t], ChainShape.count(high, STANDING.size), STANDING.size);
    });
  }

  bolts(time, shape) {
    const { width, power } = this.script.bolt;
    const { land, face } = this.beats;
    if (time < land || time >= face) return;
    const lit = Track.at(power, time);
    shape.add(this.main, width, { power: lit, thin: 0.6 });
    this.forks.forEach((fork) => shape.add(fork, width * 0.42, { power: lit * 0.8 }));
  }

  lamps(time) {
    const { clap, front, bolt, color } = this.script.lamp;
    const { spread: [from] } = this.beats;
    const back = Vec.add(this.heart, this.aim, -2.4);
    return [
      { at: Vec.add(this.heart, [0, 2.2, 0]), power: Track.at(clap, time) + Track.at(bolt, time), color },
      { at: [back[0], 1.1, back[2]], power: time > from ? Track.at(front, time) : 0, color },
    ];
  }

  glows(time, streaks, eye, hero) {
    this.renderStreaks(time, streaks);
    this.renderClap(time, streaks, eye, hero);
    this.renderEyes(time, streaks, eye, hero);
  }

  renderStreaks(time, streaks) {
    const { from, to, long } = this.script.streaks;
    const flow = Track.ramp(time, from, to);
    if (flow <= 0 || flow >= 1) return;
    const spot = ({ angle, far, high, bend }, share) => {
      const reach = far * (1 - share ** 1.9);
      const turn = angle + bend * (reach / far);
      return [this.heart[0] + Math.cos(turn) * reach, 0.04 + high * (1 - share) ** 0.7 * Math.min(1, reach / 1.4), this.heart[2] + Math.sin(turn) * reach];
    };
    this.streaks.forEach((streak) => {
      const share = Track.ramp(flow, streak.late, streak.late + 0.5);
      if (share <= 0 || share >= 1) return;
      const power = Math.sin(share * Math.PI) ** 0.6;
      const steps = 4;
      for (let step = 0; step < steps; step++) {
        const [a, b] = [share - long * ((step + 1) / steps), share - long * (step / steps)].map((at) => spot(streak, Math.max(0, at)));
        streaks.add(a, b, streak.wide * (1 - step / steps) * 0.7, Vec.scale(streak.color, power * (1 - step / (steps + 1))), 0.6, streak.wide * (1 - step / steps));
      }
    });
  }

  renderClap(time, streaks, eye, hero) {
    const { clap } = this.beats;
    const age = time - clap;
    if (age < 0 || age > 0.36) return;
    const spot = Vec.mix(...hero.weapon.blades.map((frame) => Frame.carry(Frame.join(hero.model, frame), hero.weapon.tip.map((value) => value * 0.42))), 0.5);
    this.spray(streaks, this.bits, time, { ...this.script.sparks, at: spot });
    SolidPlay.star(streaks, eye, spot, 1.1 * Math.min(1, age * 40) * (1 - age / 0.36) ** 2, [3, 3.5, 4.4], 0.4);
  }

  static eyesOf(hero, look) {
    const { at: [x, y, z] } = DAGGER_HEAD.eyes;
    return [1, -1].map((side) => Frame.carry(hero.model, Vec.add(Vec.turn(Vec.sub([x * side, y, z * 1.06], HEART), [0, 1, 0], -look), HEART)));
  }

  renderEyes(time, streaks, eye, hero) {
    const { eyes: [from], face } = this.beats;
    const { trail, steps, wide, color, star, power } = this.script.eyes;
    const lit = Track.at(power, time);
    if (time < face || lit <= 0) return;
    const spots = Array.from({ length: steps + 1 }, (_, step) => NowherePlay.eyesOf(hero, this.hero(Math.max(face, time - (trail * step) / steps), 0).look));
    [0, 1].forEach((side) => {
      if (time > from) for (let step = 0; step < steps; step++) streaks.add(spots[step + 1][side], spots[step][side], wide * (1 - (step + 1) / (steps + 1)), Vec.scale(color, lit * (1 - step / steps)), 0.7, wide * (1 - step / (steps + 1)));
      SolidPlay.star(streaks, eye, spots[0][side], star * lit, Vec.scale(color, lit), 0, 4);
    });
  }
}
