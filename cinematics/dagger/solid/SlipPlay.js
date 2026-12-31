import { DAGGER_SLIP } from '../../../data/dagger/slip.js';
import { SOLID_ULTIMATE } from '../../../data/ultimates/solid.js';
import { Comfort } from '../../../systems/Comfort.js';
import { SolidPlay } from '../../ultimates/solid/SolidPlay.js';
import { Tint } from '../../worldEnd/Tint.js';
import { Track } from '../../worldEnd/Track.js';
import { Vec } from '../../worldEnd/solid/gl/Vec.js';
import { BoltShape } from './BoltShape.js';
import { ChainShape } from './ChainShape.js';
import { DaggerPlay } from './DaggerPlay.js';
import { NowherePlay } from './NowherePlay.js';

const TAU = Math.PI * 2;
const AWAY = [0, -60, 0];
const { unit } = SOLID_ULTIMATE;

export class SlipPlay extends DaggerPlay {
  static trial(state, stage) {
    const { x, y } = state.player;
    const target = { x: x + 110, y, radius: 22, alive: false };
    return { settings: stage, origin: { x, y }, center: { x: target.x, y }, angle: 0, targets: [], target, spot: { x: target.x + 60, y }, kind: 'red' };
  }

  plan() {
    const { target, spot, kind } = this.ultimate;
    const { burst, spray, smoke } = this.script;
    this.middle = this.heart;
    this.reach = this.settings.radius;
    this.size = target.radius / unit;
    this.big = Math.max(1, this.size / 0.95);
    this.back = this.ground.place(spot);
    const line = Vec.sub(this.back, this.heart);
    this.line = Vec.length(line) > 0.05 ? Vec.unit(line) : this.aim;
    this.tone = Vec.scale(Tint.linear(DAGGER_SLIP.tones[kind]), this.script.arc.power);
    this.bits = this.planBits(spray.count);
    this.shreds = this.planBits(spray.count);
    this.puffs = this.planBits(smoke.count);
    this.forks = DaggerPlay.seeded(37, burst.count, (random, index) => {
      const angle = ((index + random.range(0.2, 0.8)) / burst.count) * TAU;
      const way = [Math.cos(angle), random.range(-0.1, 0.7), Math.sin(angle)];
      const from = Vec.add(this.heart, [0, this.size, 0]);
      return BoltShape.path(Vec.add(from, way, this.size), Vec.add(from, way, this.size + random.range(...burst.long)), { seed: 50 + index, steps: 4, jag: 0.2 });
    });
  }

  radius() {
    return 0;
  }

  drain(time) {
    const [share, reach, soft, dark] = super.drain(time);
    return [share, reach + Vec.length(this.heart), soft, dark];
  }

  shot(time) {
    const { at, look, fov, roll = [[0, 0]], from = 'hero', lined = false } = this.shotAt(time);
    const way = lined ? this.line : this.aim;
    const side = [-way[2], 0, way[0]];
    const turn = side[2] >= 0 ? 1 : -1;
    const big = from === 'heart' ? this.big : 1;
    const base = from === 'heart' ? this.heart : [0, 0, 0];
    const place = ([x, y, z]) => Vec.add(Vec.add([base[0], base[1] + y * big, base[2]], side, x * turn * big), way, z * big);
    return { at: place(Track.at(at, time)), look: place(Track.at(look, time)), fov: Track.at(fov, time), roll: Track.at(roll, time) };
  }

  yaw(time) {
    return time < this.beats.appear ? this.aimYaw : Math.atan2(this.line[0], this.line[2]);
  }

  hero(time, top) {
    const pose = super.hero(time, top);
    if (time < this.beats.vanish) return pose;
    return { ...pose, at: time < this.beats.appear ? AWAY : this.back };
  }

  subject(time) {
    return time < this.beats.chain[0] ? [0, 1, 0] : Vec.add(this.heart, [0, this.size, 0]);
  }

  unveiled(eye, spot, time, room = 0) {
    const own = Vec.length(Vec.sub(spot, Vec.add(this.heart, [0, this.size, 0])));
    return own < this.size * 0.5 ? 1 : super.unveiled(eye, spot, time, room);
  }

  flames() {
    return { middle: this.middle, radius: 1, size: 0 };
  }

  path(time) {
    const { turns, lead, slack, tight, dark, hand, wave } = this.script.wrap;
    const { appear, land } = this.beats;
    const pulled = Track.ease('out', Track.ramp(time, land, land + 0.05));
    const radius = this.size * (slack + (tight - slack) * pulled);
    const angle = Math.atan2(this.line[2], this.line[0]);
    const coil = (share) => {
      const turned = angle + share * turns * TAU;
      return [this.heart[0] + Math.cos(turned) * radius, this.size * (0.35 + 1.3 * share), this.heart[2] + Math.sin(turned) * radius];
    };
    const shown = Track.smooth(time, appear - 0.02, appear + 0.1);
    const from = Vec.mix(Vec.add(Vec.add(this.back, this.line, dark), [0, 1.9, 0]), Vec.add(Vec.add(this.back, this.line, -hand[0]), [0, hand[1], 0]), shown);
    const start = coil(0);
    return (t) => {
      if (t >= lead) return coil((t - lead) / (1 - lead));
      const share = t / lead;
      return Vec.add(Vec.mix(from, start, share), [0, Math.sin(share * Math.PI) * wave * (1 - pulled) * Math.sin(time * 14 + share * 5), 0]);
    };
  }

  long() {
    const { turns, slack } = this.script.wrap;
    return turns * TAU * this.size * slack + Vec.length(Vec.sub(this.back, this.heart));
  }

  chains(time, { iron, hot }) {
    const { chain, crawl, land } = this.beats;
    const flown = Track.ease('out', Track.ramp(time, ...chain));
    if (flown <= 0.03) return;
    const { size, pulse, glow } = this.script.wrap;
    const line = this.path(time);
    const count = ChainShape.count(this.long() * flown, size);
    const struck = time >= land && time < land + glow;
    const head = struck ? 1 : Track.ramp(time, ...crawl) * (1 + pulse);
    const [from, to] = struck ? [0, 1] : [Math.max(0, head - pulse), Math.min(1, head)];
    [[0, Math.min(from, flown), iron], [from, to, hot], [to, flown, iron]].forEach(([start, end, shape]) => {
      const links = Math.round(count * (end - start));
      if (links > 1) shape.add((t) => line(start + (end - start) * t), links, size);
    });
  }

  bolts(time, shape) {
    const { crawl, land } = this.beats;
    const { burst, arcs } = this.script;
    const after = time - land;
    if (after >= 0 && after < burst.life) this.forks.forEach((fork) => shape.add(fork, burst.width, { power: (1 - after / burst.life) * 1.3 }));
    const lit = Track.ramp(time, ...crawl);
    if (lit <= 0 || lit >= 1 || Comfort.reduceFlashes) return;
    const line = this.path(time);
    const step = Math.floor((time - crawl[0]) / arcs.every);
    [0, 1].forEach((back) => {
      const start = Math.max(0, lit - arcs.long * (1 + back));
      const points = Array.from({ length: 9 }, (_, index) => Vec.add(line(start + ((lit - start) * index) / 8), [Math.sin(step * 7 + index * 5) * arcs.wild, Math.sin(step * 3 + index * 9) * arcs.wild, Math.cos(step * 5 + index * 4) * arcs.wild]));
      shape.add(points, arcs.width, { power: 1 - back * 0.4, thin: 1 });
    });
  }

  lamps(time) {
    const { chain, strike, color } = this.script.lamp;
    const side = Vec.add(Vec.add(this.heart, this.line, 0.4), [0, this.size * 1.6, 0]);
    return [
      { at: side, power: Track.at(chain, time) * this.big, color },
      { at: Vec.scale(this.heart, 0.4).map((value, axis) => (axis === 1 ? 1.4 : value)), power: Track.at(strike, time), color: Vec.unit(this.tone) },
    ];
  }

  glows(time, streaks, eye, hero) {
    const { land, crawl, appear } = this.beats;
    this.renderArc(time, streaks);
    const { spray, spark, eyes } = this.script;
    const from = Vec.add(this.heart, [0, this.size, 0]);
    this.spray(streaks, this.bits, time, { ...spray, at: from, from: land });
    this.spray(streaks, this.shreds, time, { ...spray, at: from, from: land, color: this.tone });
    const lit = Track.ramp(time, ...crawl);
    if (lit > 0 && lit < 1) SolidPlay.star(streaks, eye, this.path(time)(lit), spark.size * (0.8 + 0.6 * lit), spark.color, time * 9);
    if (time < appear || time > land + 0.1) return;
    const shine = Track.at(eyes.power, time);
    NowherePlay.eyesOf(hero, 0).forEach((spot) => SolidPlay.star(streaks, eye, spot, eyes.size * shine, Vec.scale(eyes.color, shine), 0, 4));
  }

  renderArc(time, streaks) {
    const { still, cut } = this.beats;
    const { span, wide, high, steps, lean, fade } = this.script.arc;
    const drawn = time < cut[0] ? 0.16 * Track.ramp(time, ...still) : 0.16 + 0.84 * Track.ease('out', Track.ramp(time, ...cut));
    const left = 1 - Track.ramp(time, cut[1], cut[1] + fade);
    if (drawn <= 0 || left <= 0) return;
    const reach = Vec.length(this.heart);
    const base = Math.atan2(-this.aim[2], -this.aim[0]) - span / 2;
    const spot = (share) => {
      const angle = base + span * share;
      return [this.heart[0] + Math.cos(angle) * reach, high + lean * (0.5 - share), this.heart[2] + Math.sin(angle) * reach];
    };
    const thick = (share) => wide * Math.sin(Math.PI * Math.min(1, (share / drawn) * 0.86)) + 0.01;
    for (let step = 0; step < steps; step++) {
      const [a, b] = [(step / steps) * drawn, ((step + 1) / steps) * drawn];
      const power = left * (0.25 + 0.75 * (step / steps));
      streaks.add(spot(a), spot(b), thick(a), Vec.scale(this.tone, power), 0.5, thick(b));
      streaks.add(spot(a), spot(b), thick(a) * 0.25, Vec.scale([3, 3, 3], power), 0.7, thick(b) * 0.25);
    }
  }

  dust(time, dust) {
    const { smoke, puff } = this.script;
    this.blast(dust, this.puffs, time, { ...smoke, at: [0, 0.2, 0], from: smoke.from });
    this.blast(dust, this.puffs, time, { ...smoke, at: this.back, from: this.beats.appear - 0.08 });
    this.blast(dust, this.puffs, time, { ...puff, at: this.heart, from: this.beats.land });
  }
}
