import { FLICKER_LENS, FLICKER_VIEW } from '../../data/katana/flickerSolid.js';
import { FLICKER_SCENE } from '../../data/katana/flicker.js';
import { SOLID_ULTIMATE } from '../../data/ultimates/solid.js';
import { Comfort } from '../../systems/Comfort.js';
import { MoonlessPlay } from '../ultimates/solid/plays/MoonlessPlay.js';
import { SolidPlay } from '../ultimates/solid/SolidPlay.js';
import { Frame } from '../worldEnd/solid/gl/Frame.js';
import { Vec } from '../worldEnd/solid/gl/Vec.js';
import { Tint } from '../worldEnd/Tint.js';
import { Track } from '../worldEnd/Track.js';

const DEGREES = Math.PI / 180;
const AWAY = -60;
const { lane: LANE, page: PAGE } = FLICKER_VIEW;

export class FlickerPlay extends MoonlessPlay {
  static beats({ beats: { cut, click, end } }) {
    return { closeUp: 0, ink: cut, strikes: cut, land: click, end };
  }

  plan() {
    const { ultimate, ground, script, random } = this;
    const { path, strokes, lane, copies } = ultimate;
    const { count, side, high, ahead, long } = script.threads;
    this.marks = ground.foes.filter((foe) => this.hits(foe));
    this.goal = ground.place(path.to);
    this.middle = Vec.scale(this.goal, 0.5);
    this.crowd = this.marks.length ? this.findCrowd() : this.middle;
    this.cuts = strokes.map((stroke, index) => this.planCut(stroke, index));
    this.sweep = { at: lane.at, heart: Vec.add(this.middle, [0, 0.9, 0]), half: Vec.scale(this.aim, lane.half / SOLID_ULTIMATE.unit) };
    this.copies = copies;
    this.motes = this.planBits(script.motes.count);
    this.puffs = this.planBits(26);
    this.threads = this.many(count, () => ({ at: [random.range(...side) * (random.next() > 0.5 ? 1 : -1), random.range(...high), random.range(...ahead)], long: random.range(...long), late: random.next() }));
    this.azimuth = this.planAzimuth();
  }

  planCut({ x, y, way, half, at }, index) {
    const long = (half / SOLID_ULTIMATE.unit) * PAGE.long;
    const heart = this.ground.place({ x, y }, PAGE.high);
    return { at, heart, half: [Math.cos(way) * long, PAGE.steep * (index % 2 ? 1 : -1), Math.sin(way) * long] };
  }

  planAzimuth() {
    const { right } = this;
    const south = right[2] >= 0 ? right : Vec.scale(right, -1);
    const most = LANE.azimuth * DEGREES;
    return Math.min(most, Math.max(-most, Math.atan2(south[0], south[2])));
  }

  get view() {
    const { beats: { land }, ultimate: { beats } } = this;
    const { dive, plain, rise } = FLICKER_VIEW;
    const leave = [beats.drain + rise.from, land - rise.before];
    return { dive, leave, plainIn: plain, plainOut: [leave[0] + (leave[1] - leave[0]) * 0.45, leave[1]] };
  }

  sights() {
    const { slow, cut, last } = this.ultimate.beats;
    return [slow * 0.8, slow, (slow + cut) / 2, cut - 0.01, cut + 0.01, last].map((time) => this.shot(time));
  }

  flow(time) {
    const { slow, cut } = this.ultimate.beats;
    const passed = Track.ramp(time, slow, cut);
    return time - passed * (cut - slow - FLICKER_SCENE.creep * 2);
  }

  hush(time) {
    const { slow, cut } = this.ultimate.beats;
    return this.inking || time >= cut ? 0 : Track.smooth(time, slow - 0.05, slow + 0.05);
  }

  breaks() {
    return false;
  }

  shot(time) {
    return time < this.beats.strikes ? SolidPlay.prototype.shot.call(this, time) : this.laneShot(time);
  }

  laneShot(time) {
    const { sweep, high, look, fov, room, least, push, roll } = LANE;
    const { cut, silence } = this.ultimate.beats;
    const share = Track.ramp(time, cut, silence);
    const angle = this.azimuth + (share - 0.5) * sweep * DEGREES * Math.sign(this.aim[0] || 1);
    const away = [Math.sin(angle), 0, Math.cos(angle)];
    const half = Vec.length(this.goal) / 2;
    const deep = Math.abs(Vec.dot(this.aim, away)) * half;
    const wide = Math.sqrt(Math.max(0, half * half - deep * deep)) + room;
    const reach = Math.tan((fov * Math.PI) / 360) * (16 / 9);
    const far = Math.max(least, wide / reach + deep) * (1 - push * share);
    const heart = Vec.add(this.middle, [0, look, 0]);
    return { at: Vec.add(Vec.add(heart, away, far), [0, Math.tan(high * DEGREES) * far, 0]), look: heart, fov, roll: roll * (1 - share * 2) };
  }

  between({ at, look }, spot, high, top) {
    if (top <= 0) return { at, look };
    const away = Vec.sub(at, look);
    const flat = Math.hypot(away[0], away[2]);
    const [far, turn, steep] = [Vec.length(away), Math.atan2(away[0], away[2]), Math.atan2(away[1], flat)];
    const up = steep + (Math.PI / 2 - 0.002 - steep) * top;
    const angle = turn * (1 - Track.smooth(top, 0.12, 1));
    const reach = Math.exp(Math.log(far) + (Math.log(high) - Math.log(far)) * top);
    const heart = Vec.mix(look, spot, Track.ease('out', top));
    return { look: heart, at: Vec.add(heart, [Math.sin(angle) * Math.cos(up) * reach, Math.sin(up) * reach, Math.cos(angle) * Math.cos(up) * reach]) };
  }

  yaw(time) {
    return this.aimYaw + (time < this.beats.strikes ? Track.at(this.script.hero.twist, time) : 0);
  }

  hero(time, top) {
    const { ultimate: { beats }, script: { copies } } = this;
    const pose = super.hero(time, top);
    if (time < beats.cut) return { ...pose, time: this.flow(time) };
    if (time < beats.last) return { ...pose, at: [0, AWAY, 0] };
    const age = time - beats.last;
    const left = 1 - Track.ease('out', Math.min(1, age / copies.shown));
    const at = Vec.add(this.goal, this.aim, -copies.last * left);
    return age < copies.shown ? this.lunging({ ...pose, at }, 0, this.aimYaw) : { ...pose, at };
  }

  lunging(pose, index, yaw) {
    const { flash: { poses } } = this.script;
    const { squat, lean } = this.script.copies;
    return { ...pose, yaw, pitch: lean, rise: squat, grip: { ...pose.grip, ...poses[index % poses.length], share: 1, out: 0, loose: 1, grab: 1 } };
  }

  others(time) {
    const { cut, last } = this.ultimate.beats;
    if (time < cut || time >= last) return [];
    const { life, slide } = this.script.copies;
    const pose = super.hero(time, 0);
    return this.copies.flatMap(({ at, facing, spot }, index) => {
      const age = time - at;
      if (age < 0 || age >= life) return [];
      const way = [Math.cos(facing), 0, Math.sin(facing)];
      const left = 1 - Track.ease('out', Math.min(1, age / 0.05));
      return [this.lunging({ ...pose, at: Vec.add(this.ground.place(spot), way, -slide * left + age * 2) }, index, Math.atan2(-way[0], -way[2]))];
    });
  }

  foe(enemy, index, time) {
    const calm = { lift: 0, lean: 0 };
    const { last } = this.ultimate.beats;
    if (!this.hits(enemy) || time < last) return calm;
    const { half } = this.cuts[index % this.cuts.length];
    const { calm: least, hot } = this.script.seam;
    return { ...calm, slice: { way: Vec.unit(half), shift: 0, seam: least + hot * Math.exp(-(time - last) * 16) } };
  }

  lamps(time, hero) {
    const { color, crowd, blade, high, ahead } = this.script.lamp;
    this.mouth = Frame.carry(hero.model, hero.weapon.worn.at);
    return [{ at: Vec.add(Vec.add(this.crowd, this.aim, ahead), [0, high, 0]), power: Track.at(crowd, time), color }, { at: this.mouth, power: Track.at(blade, time), color }];
  }

  moon(time) {
    if (time < this.beats.strikes) return super.moon(time);
    const { at, look } = this.shot(time);
    return Vec.unit([look[0] - at[0], 4, look[2] - at[2]]);
  }

  subject(time) {
    return time < this.beats.strikes ? [0, 1.1, 0] : Vec.add(this.goal, [0, 1.2, 0]);
  }

  focus(time) {
    return time < this.beats.strikes ? Track.at(this.script.lens.focus, time) : null;
  }

  lens(time, eye) {
    return { ...SolidPlay.prototype.lens.call(this, time), ...this.aimed(eye, time < this.beats.strikes ? Vec.add(this.crowd, [0, 1, 0]) : this.subject(time)) };
  }

  quiet(time, eye, lens) {
    const { hush, tint } = this.script.lens;
    return { ...lens, uHush: hush * this.hush(time), uHushTint: tint };
  }

  ink(time) {
    const { exposure, cut, side, lens } = FLICKER_LENS;
    const seed = Math.floor(time / PAGE.boil) % 13;
    const colors = Object.fromEntries(Object.entries(lens).map(([name, value]) => [name, typeof value === 'string' ? Tint.bytes(value) : value]));
    return { time, exposure, cut, side, carved: true, shot: this.shot(time), lens: { ...colors, uSeed: seed * 3 + 2 } };
  }

  stones() {}

  slashes() {
    return [];
  }

  hang() {}

  glows(time, streaks, eye) {
    const { cut, last } = this.ultimate.beats;
    if (this.inking || time < cut) return;
    const { line } = this.script;
    const run = Track.ramp(time, last, this.beats.land) * 2.6 - 1.3;
    [...this.cuts, { ...this.sweep, wide: line.lane }].forEach(({ heart, half, wide = 1 }) => {
      const spot = (share) => Vec.add(heart, half, share);
      const thick = line.wide * wide;
      streaks.add(spot(-1), spot(0), thick * 0.1, line.color, 0.35, thick);
      streaks.add(spot(0), spot(1), thick, line.color, 0.35, thick * 0.1);
      const lit = Math.max(0, 1 - run * run);
      streaks.add(spot(Math.max(-1, run - 0.12)), spot(Math.min(1, run + 0.12)), line.gleam.wide * 0.2, Vec.scale(line.gleam.color, lit), 0.6, line.gleam.wide);
    });
    SolidPlay.star(streaks, eye, this.mouth, 0.5 * Track.pulse(time, last + 0.05, last + 0.12, this.beats.land), this.script.slide.color, 0.4);
  }

  gleam(time, streaks, eye, hero) {
    const { slide, motes, glint, burstOut, hero: { out } } = this.script;
    const { slow, cut } = this.ultimate.beats;
    const hush = this.hush(time);
    const passed = time - slow;
    this.float(streaks, this.motes, this.flow(time) * 3, { ...motes, at: [0, 0, 1.5], share: hush });
    this.renderThreads(streaks, time, hush);
    const drawn = Track.at(out, time);
    this.renderTemper(streaks, hero, passed, hush * drawn);
    const { shell, weapon } = hero;
    const point = (share) => Frame.carry(shell, [weapon.bend(share) + 0.07, share * weapon.length, 0]);
    const run = Math.max(0, passed * slide.runs) % 1;
    const at = run * drawn;
    if (drawn > 0.04) streaks.add(point(Math.max(0, at - slide.long)), point(Math.min(drawn, at + slide.long)), slide.wide * 0.25, Vec.scale(slide.color, hush * Math.sin(run * Math.PI)), 0.6, slide.wide);
    if (drawn > 0.04) SolidPlay.star(streaks, eye, point(at), slide.star * hush * Math.sin(run * Math.PI), slide.color, time * 0.9);
    const beat = 0.24 * hush * (0.8 + 0.2 * Math.sin(time * 31));
    SolidPlay.star(streaks, eye, this.mouth, beat, slide.color, time * 0.6);
    this.flare(streaks, eye, (time - slow) / glint.life, glint);
    const near = Track.ramp(time, burstOut.from, cut);
    if (near > 0) SolidPlay.star(streaks, eye, this.mouth, burstOut.size * near ** 2 * Math.max(0.35, Comfort.flash(1)), burstOut.color, 0.5 + near * 0.3);
  }

  renderThreads(streaks, time, hush) {
    const { wide, color, flow, ahead: [near, far] } = this.script.threads;
    const passed = this.flow(time) * flow;
    this.threads.forEach(({ at: [side, high, ahead], long, late }) => {
      const span = far - near;
      const reach = near + ((((ahead - near - passed * (0.5 + late)) % span) + span) % span);
      const spot = this.local([side, high, reach], [0, 0, 0]);
      streaks.add(spot, Vec.add(spot, this.aim, long), wide * 0.1, Vec.scale(color, hush * (0.35 + 0.65 * late)), 0.4, wide);
    });
  }

  dust(time, dust) {
    const { kick, settleDust } = this.script;
    this.blast(dust, this.puffs, this.flow(time), { at: [0, 0, 0], ...kick });
    if (time > this.ultimate.beats.last) this.blast(dust, this.puffs, time, { at: this.goal, ...settleDust });
  }
}
