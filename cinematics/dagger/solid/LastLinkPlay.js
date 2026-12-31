import { DAGGER_SCENES } from '../../../data/dagger/scenes.js';
import { DAGGER_SOLID } from '../../../data/dagger/solid.js';
import { VOLLEY } from '../../../data/dagger/volley.js';
import { SOLID_ULTIMATE } from '../../../data/ultimates/solid.js';
import { Comfort } from '../../../systems/Comfort.js';
import { Vec } from '../../worldEnd/solid/gl/Vec.js';
import { Track } from '../../worldEnd/Track.js';
import { SolidPlay } from '../../ultimates/solid/SolidPlay.js';
import { ShadowCircle } from '../ShadowCircle.js';
import { BoltShape } from './BoltShape.js';
import { ChainShape } from './ChainShape.js';
import { DaggerGrips } from './DaggerGrips.js';
import { DaggerPlay } from './DaggerPlay.js';
import { NowherePlay } from './NowherePlay.js';

const TAU = Math.PI * 2;
const { unit } = SOLID_ULTIMATE;
const { standing: STANDING } = DAGGER_SOLID;

export class LastLinkPlay extends DaggerPlay {
  static trial(state, stage) {
    const { player } = state;
    const { x, y } = player;
    const target = { x: x + 150, y, radius: 22, alive: false };
    return { settings: stage, origin: { x, y }, center: { x, y }, angle: 0, targets: [], target, player, opener: player.ultimate, combos: VOLLEY.shadows.length - 1, spot: { x: x + 280, y } };
  }

  plan() {
    const { target, player, opener, targets, center, combos, spot } = this.ultimate;
    const { bolt, ground, shards, own } = this.script;
    this.strongest = combos === VOLLEY.shadows.length - 1;
    this.grown = VOLLEY.grow[combos];
    const [from, to] = [this.ground.place(this.ground.origin), this.ground.place(target)];
    const flat = Vec.sub(to, from);
    this.middle = this.ground.place(player.place?.center ?? center);
    this.reach = opener.settings.radius;
    this.heart = to;
    this.size = target.radius / unit;
    if (Vec.length(flat) > 0.05) this.aim = Vec.unit(flat);
    this.aimYaw = Math.atan2(-this.aim[0], -this.aim[2]);
    this.back = spot ? this.ground.place(spot) : [0, 0, 0];
    this.away = Vec.unit(Vec.sub(this.back, this.heart));
    this.posts = DaggerPlay.standing();
    this.dancers = ShadowCircle.arrange(player, target, combos).map(({ id, angle, x, y, order, rank }, index) => {
      const at = this.ground.place({ x, y });
      const way = Vec.unit(Vec.sub(to, at));
      return { id: DaggerGrips.name(id, index), at, way, yaw: Math.atan2(-way[0], -way[2]), far: Vec.length(Vec.sub(to, at)), order, angle, phase: index * 1.7, hitsAt: this.beats.volley[rank], slash: this.slash(at, way, rank) };
    });
    const line = spot ? this.away : this.aim;
    const start = Vec.add([0, own.high, 0], this.aim, -own.before);
    this.owned = BoltShape.path(start, Vec.add(Vec.add(this.back, [0, own.high, 0]), line, own.past * this.grown), { seed: 23, jag: own.jag });
    this.twigs = BoltShape.branches(this.owned, { seed: 17, count: Math.round(own.forks * this.grown), long: own.long, fall: 0.1 });
    this.near = targets.filter((enemy) => enemy !== target).slice(0, DAGGER_SCENES.last.others.most).map((enemy) => this.ground.place(enemy, 0.8));
    this.bits = this.planBits(shards.count);
    this.blown = this.planBits(26);
    this.trunk = this.struck();
    this.branches = BoltShape.branches(this.trunk, { seed: 13, count: bolt.forks, long: [2.2, 6] });
    this.cracks = DaggerPlay.seeded(29, ground.count, (random, index) => {
      const angle = ((index + random.range(0.15, 0.85)) / ground.count) * TAU;
      const reach = random.range(...ground.long);
      return BoltShape.path(Vec.add(this.heart, [Math.cos(angle) * 0.6, 0.05, Math.sin(angle) * 0.6]), Vec.add(this.heart, [Math.cos(angle) * reach, 0.05, Math.sin(angle) * reach]), { seed: 40 + index, steps: 4, jag: 0.12 }).map(([x, , z]) => [x, 0.05, z]);
    });
    this.jumps = this.near.map((spot, index) => BoltShape.path(Vec.add(this.heart, [0, 0.8, 0]), spot, { seed: 70 + index, steps: 4 }));
  }

  slash(at, way, rank) {
    const { beyond, high } = this.script.strike;
    return BoltShape.path(Vec.add(at, [0, high, 0]), Vec.add(Vec.add(this.heart, [0, high, 0]), way, this.size + beyond), { seed: 110 + rank, steps: 4, jag: 0.07 });
  }

  thunders(time) {
    const { again } = this.beats;
    return this.strongest && time >= again && time < again + this.script.bolt.life;
  }

  pulse(time, calm = this.script.more.calm) {
    const { again } = this.beats;
    return this.strongest && time >= again ? Math.exp(-(time - again) * calm) : 0;
  }

  struck() {
    const { from, back, jag } = this.script.bolt;
    const { at } = this.shot(this.beats.again + 0.01);
    const away = Vec.unit(Vec.sub(this.heart, [at[0], 0, at[2]]));
    const foot = Vec.add(this.heart, away, back + this.size);
    const side = [-away[2], 0, away[0]];
    return BoltShape.path(Vec.add(Vec.add([foot[0], from[1], foot[2]], side, from[0]), away, -from[2]), [foot[0], 0.02, foot[2]], { seed: 11, jag });
  }

  closes(time) {
    return time >= this.beats.face && time < this.beats.land;
  }

  subject(time) {
    if (this.closes(time)) return [0, 1.35, 0];
    return Vec.add(this.heart, [0, 0.8, 0]);
  }

  unveiled(eye, spot, time, room) {
    if (this.closes(time)) return super.unveiled(eye, spot, time, room);
    return Math.hypot(spot[0] - this.heart[0], spot[2] - this.heart[2]) < this.size ? 1 : super.unveiled(eye, spot, time, room);
  }

  shot(time) {
    const { lined, at, look, fov, roll } = this.shotAt(time);
    if (!lined) return super.shot(time);
    const way = this.away;
    const side = [-way[2], 0, way[0]];
    const place = ([x, y, z]) => Vec.add(Vec.add(Vec.add(this.back, [0, y, 0]), side, x), way, z);
    return { at: place(Track.at(at, time)), look: place(Track.at(look, time)), fov: Track.at(fov, time), roll: Track.at(roll, time) };
  }

  hero(time, top) {
    const pose = super.hero(time, top);
    const { land } = this.beats;
    if (time < land) return pose;
    return { ...pose, at: Vec.mix([0, 0, 0], this.back, Track.ramp(time, land, land + this.script.own.cross)), yaw: Math.atan2(-this.away[0], -this.away[2]) };
  }

  recent(time) {
    return this.dancers.reduce((latest, { hitsAt }) => (hitsAt <= time ? Math.max(latest, hitsAt) : latest), -9);
  }

  rocked(time) {
    return Math.exp(-(time - this.recent(time)) * this.script.strike.calm);
  }

  foe(enemy, index, time) {
    const { rock } = this.script.strike;
    return enemy === this.ultimate.target && time < this.beats.land ? { lift: 0, lean: Math.sin(this.recent(time) * 97) * rock * this.rocked(time) * Math.max(0.25, Comfort.shake) } : super.foe(enemy, index, time);
  }

  shake(time) {
    const { strike, more } = this.script;
    const own = super.shake(time) * (time < this.beats.land ? 1 : this.grown);
    return own + strike.shake * this.rocked(time) + more.shake * this.pulse(time);
  }

  brightness(time) {
    return super.brightness(time) + this.script.more.exposure * this.pulse(time);
  }

  lens(time, eye) {
    const lens = super.lens(time, eye);
    return { ...lens, uExposure: lens.uExposure + Comfort.flash(this.script.more.exposure * this.pulse(time)) };
  }

  flames(time) {
    return { middle: this.middle, radius: this.radius(time), size: Track.smooth(time, this.view.dive[0], this.view.dive[1]) };
  }

  floor(time) {
    const { reach, wide, from, grow, power } = this.script.crack;
    const { again } = this.beats;
    const { first, crack } = this.script.more;
    const further = Track.ease('out', Track.ramp(time, again, again + grow));
    const open = Track.ease('out', Track.ramp(time, from, from + grow)) * (this.strongest ? first + (1 - first) * further : this.grown);
    return { ...super.floor(time), uCrack: [this.heart[0], this.heart[2], reach * open, open > 0 ? Track.at(power, time) + crack * this.pulse(time) : 0], uRift: [wide, 0, 0, 0] };
  }

  sky(time) {
    return { ...super.sky(time), uOpen: [1, this.at('crown', time)] };
  }

  chains(time, shapes) {
    this.fall(time, shapes.iron);
    this.bind(time, shapes);
    this.yank(time, shapes);
  }

  yank(time, { iron, hot }) {
    const { pull: [from, to] } = this.beats;
    const { hand: [behind, high], fly, sag, size } = this.script.yank;
    const flown = Track.ease('out', Track.ramp(time, from, from + fly));
    if (flown <= 0.03) return;
    const start = Vec.add(Vec.add(this.back, [0, high, 0]), this.away, -behind);
    const goal = Vec.add(Vec.add(this.heart, [0, 0.95, 0]), this.away, this.size * 0.7);
    const end = Vec.mix(start, goal, flown);
    const slack = sag * (1 - Track.ease('out', Track.ramp(time, to - 0.1, to - 0.03)));
    const pointAt = (t) => Vec.add(Vec.mix(start, end, t), [0, -4 * t * (1 - t) * slack, 0]);
    (slack < 0.05 ? hot : iron).add(pointAt, ChainShape.count(Vec.length(Vec.sub(end, start)), size), size);
  }

  fall(time, iron) {
    const { loose: [from, to] } = this.beats;
    const { each } = this.script.fall;
    const { high: tall, size, lean, sway, pull, pile, out } = STANDING;
    const shown = Track.smooth(time, this.view.dive[0], this.view.dive[1]);
    this.posts.forEach(({ angle, order, phase }) => {
      const age = Math.max(0, time - (from + ((to - from - each) * order) / STANDING.count));
      const foot = this.foot(angle);
      const swing = Math.sin(time * 1.1 + phase) * sway * (age > 0 ? 0 : 1);
      const drop = (pull * age * age) / 2;
      const spin = angle + phase;
      iron.add((t) => {
        const high = tall * t * shown;
        const y = Math.max(0.06 + (age > 0 ? 0.05 * Math.sin(t * 40) ** 2 : 0), high - drop);
        const down = Math.min(1, Math.max(0, drop - high) / 3 + (y < 0.2 && age > 0 ? 0.6 : 0));
        const wave = age > 0 ? Math.sin(t * 7 + phase) * 0.5 * Math.min(1, age * 4) : 0;
        const coil = pile * down * (0.3 + 0.7 * ((t * 2.7) % 1));
        return [foot[0] + Math.cos(angle) * lean * t + swing * Math.sin(t * Math.PI) + wave * Math.sin(spin) + Math.cos(spin + t * 21) * coil * out * 0.5, y, foot[2] + Math.sin(angle) * lean * t + wave * Math.cos(spin) + Math.sin(spin + t * 21) * coil * 0.5];
      }, ChainShape.count(tall, size), size);
    });
  }

  handOf({ at, way }, time) {
    const { hand: [ahead, high] } = this.script.binds;
    const shake = this.tremble(time);
    return Vec.add(Vec.add(at, way, ahead), [Math.sin(time * 61 + at[0]) * shake, high, Math.cos(time * 53 + at[2]) * shake]);
  }

  tremble(time) {
    return this.script.circle.tremble * Track.ramp(time, this.beats.tight[1], this.beats.volley.at(-1)) ** 2 * Math.max(0.25, Comfort.shake);
  }

  lit({ hitsAt }, time) {
    return Track.ramp(time, hitsAt - this.script.binds.glow, hitsAt);
  }

  line(dancer, time) {
    const { tight } = this.beats;
    const glow = this.lit(dancer, time);
    const { sag, into, hum } = this.script.binds;
    const flown = Track.ease('out', Track.ramp(time, tight[0] + dancer.order * 0.05, tight[1]));
    const from = this.handOf(dancer, time);
    const goal = Vec.add(Vec.add(this.heart, dancer.way, -this.size * into), [0, 0.85, 0]);
    const to = Vec.mix(from, goal, flown);
    const pulled = Track.smooth(time, tight[0] + 0.1, tight[1]);
    const hung = sag * (1 - pulled) + 0.12 * (1 - glow) + Math.sin(time * 150 + dancer.phase) * hum * glow;
    const middle = Vec.add(Vec.mix(from, to, 0.5), [0, 1, 0], flown < 1 ? hung * 0.8 : -hung);
    const [a, b, c] = [from, middle, to];
    return { flown, long: Vec.length(Vec.sub(to, from)), pointAt: (t) => Vec.add(Vec.add(Vec.scale(a, (1 - t) ** 2), b, 2 * t * (1 - t)), c, t * t) };
  }

  bind(time, { iron, hot }) {
    const { tight: [from] } = this.beats;
    if (time < from) return;
    const { size } = this.script.binds;
    this.dancers.filter(({ hitsAt }) => time < hitsAt).forEach((dancer) => {
      const lit = this.lit(dancer, time);
      const { flown, long, pointAt } = this.line(dancer, time);
      if (flown <= 0.03) return;
      const count = ChainShape.count(long, size);
      const shining = Math.round(count * lit);
      if (shining > 1) hot.add((t) => pointAt(t * lit), shining, size);
      if (count - shining > 1) iron.add((t) => pointAt(lit + (1 - lit) * t), count - shining, size);
    });
  }

  shades(time) {
    const { stand: [from, to] } = this.beats;
    const { rise, deep, lean } = this.script.circle;
    const { time: rush, past, fade } = this.script.strike;
    if (time < from) return [];
    return this.dancers.filter(({ hitsAt }) => time - hitsAt <= fade[1]).map((dancer) => {
      const after = time - dancer.hitsAt;
      const struck = after >= 0 ? Track.ease('out', Track.ramp(after, 0, rush)) : 0;
      const gone = Track.ramp(after, ...fade);
      const start = from + (to - from - rise) * dancer.order;
      const up = Track.ease('out', Track.ramp(time, start, start + rise));
      const shake = this.tremble(time) * (after < 0 ? 1 : 0);
      const spot = Vec.add(dancer.at, dancer.way, (dancer.far + this.size + past) * struck);
      return { at: [spot[0] + Math.sin(time * 61 + dancer.phase) * shake, -deep * (1 - up), spot[2] + Math.cos(time * 53 + dancer.phase) * shake], yaw: dancer.yaw, pitch: lean - 0.24 * struck, id: dancer.id, time: time + dancer.phase, blown: struck, up, gone };
    }).filter(({ up }) => up > 0);
  }

  bolts(time, shape) {
    const { land } = this.beats;
    this.crackle(time, shape);
    this.sweeps(time, shape);
    if (time < land) return;
    const { ground, others, own } = this.script;
    const after = time - land;
    const lit = Track.at(own.power, time);
    this.twigs.forEach((twig) => shape.add(twig, own.width * 0.15, { power: lit }));
    if (after < ground.life) this.cracks.slice(0, Math.round(ground.count * this.grown)).forEach((crack) => shape.add(crack, ground.width, { power: (1 - after / ground.life) * 1.2 }));
    if (after < others.life) this.jumps.forEach((jump) => shape.add(jump, others.width, { power: 1 - after / others.life }));
    shape.add(this.owned, own.width * this.grown * (1 - 0.85 * Track.ramp(after, 0.08, own.life)), { power: lit, dark: Math.min(1, lit * 1.6), thin: 0.25 });
    if (this.thunders(time)) this.thunder(time, shape);
  }

  sweeps(time, shape) {
    const { width, life } = this.script.strike;
    this.dancers.forEach(({ hitsAt, slash }) => {
      const after = time - hitsAt;
      if (after >= 0 && after < life) shape.add(slash, width, { power: (1 - after / life) * Comfort.flash(1.2), thin: 0.6 });
    });
  }

  thunder(time, shape) {
    const { bolt } = this.script;
    const after = time - this.beats.again;
    const lit = Track.at(bolt.power, time);
    const beat = 0.8 + 0.2 * Math.sin(after * 90);
    this.branches.forEach((branch) => shape.add(branch, bolt.width * 0.17, { power: lit * beat }));
    shape.add(this.trunk, bolt.width * (1 - 0.85 * Track.ramp(after, 0.08, bolt.life)), { power: lit, dark: Math.min(1, lit * 1.6), thin: 0.8 });
  }

  crackle(time, shape) {
    if (Comfort.reduceFlashes) return;
    const glowing = this.dancers.filter((dancer) => time < dancer.hitsAt && this.lit(dancer, time) > 0);
    if (!glowing.length) return;
    const { every, long, width } = this.script.binds.arcs;
    const step = Math.floor(time / every);
    [0, 1, 2].forEach((back) => {
      const at = step - back;
      const dancer = glowing[at % glowing.length];
      const lit = this.lit(dancer, time);
      const { pointAt } = this.line(dancer, time);
      const start = Math.max(0, lit - long);
      const points = Array.from({ length: 9 }, (_, index) => Vec.add(pointAt(start + ((lit - start) * index) / 8), [Math.sin(at * 7 + index * 5) * 0.09, Math.sin(at * 3 + index * 9) * 0.13, Math.cos(at * 5 + index * 4) * 0.09]));
      shape.add(points, width, { power: 1 - back * 0.32, thin: 1 });
    });
  }

  lamps(time) {
    const { middle, rim, color } = this.script.lamp;
    const { land } = this.beats;
    const back = Vec.add(this.heart, this.aim, 5);
    return [
      { at: Vec.add(this.heart, [0, time < land ? 1.6 : 3, 0]), power: Track.at(middle, time) + this.script.strike.lamp * this.rocked(time) + this.script.more.lamp * this.pulse(time), color },
      { at: [back[0], 2.6, back[2]], power: Track.at(rim, time), color },
    ];
  }

  glows(time, streaks, eye, hero) {
    const { land } = this.beats;
    const { size, color } = this.script.binds.spark;
    this.dancers.filter(({ hitsAt }) => time < hitsAt).forEach((dancer) => {
      const lit = this.lit(dancer, time);
      if (lit > 0) SolidPlay.star(streaks, eye, this.line(dancer, time).pointAt(lit), size * (0.8 + 0.6 * lit), color, 0.4 + dancer.phase);
    });
    const { gaze } = this.script;
    const shine = Track.at(gaze.power, time);
    if (shine > 0 && time < land) NowherePlay.eyesOf(hero, 0).forEach((spot) => SolidPlay.star(streaks, eye, spot, gaze.size * shine, Vec.scale(gaze.color, shine), 0, 4));
    this.spray(streaks, this.bits, time, { ...this.script.shards, at: Vec.add(this.heart, [0, 0.9, 0]), from: land });
  }

  dust(time, dust) {
    this.blast(dust, this.blown, time, { at: this.heart, ...this.script.puff });
  }
}
