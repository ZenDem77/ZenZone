import { CONFIG } from '../../../../data/config.js';
import { SOLID_ULTIMATE } from '../../../../data/ultimates/solid.js';
import { Comfort } from '../../../../systems/Comfort.js';
import { Frame } from '../../../worldEnd/solid/gl/Frame.js';
import { Vec } from '../../../worldEnd/solid/gl/Vec.js';
import { Track } from '../../../worldEnd/Track.js';
import { InkReel } from '../../InkReel.js';
import { MoonBranches } from '../moonless/MoonBranches.js';
import { MoonCamera } from '../moonless/MoonCamera.js';
import { MoonStage } from '../moonless/MoonStage.js';
import { RiftAir } from '../moonless/RiftAir.js';
import { Ruin } from '../Ruin.js';
import { SolidPlay } from '../SolidPlay.js';
import { MoonPlay } from './MoonPlay.js';

const DEGREES = Math.PI / 180;
const ORIGIN = [0, 0, 0];
const GONE = -60;

export class MoonlessPlay extends MoonPlay {
  static beats({ settings }) {
    return settings.solid.script.beats;
  }

  get deep() {
    return true;
  }

  get reel() {
    return new InkReel(this.script.ink);
  }

  get view() {
    return { ...SOLID_ULTIMATE.view, ...this.script.view };
  }

  get ruinAim() {
    const { toward, crowd } = this;
    const burden = (aim) => {
      const ruin = new Ruin(this.wounds(), this.base, aim);
      return this.standing.filter((foe) => ruin.gapTo(this.ground.place(foe)) < 0).length * 100 + ruin.gapTo(crowd);
    };
    const away = Vec.scale(toward, -1);
    return burden(toward) <= burden(away) ? toward : away;
  }

  get standing() {
    return this.ground.foes.filter((foe) => !this.fell(foe));
  }

  get isles() {
    const { around, own } = this.script.rift.isles;
    const near = this.standing.map((foe) => ({ spot: this.ground.place(foe), size: (foe.radius / SOLID_ULTIMATE.unit) * around })).map(({ spot, size }) => ({ spot, size, gap: this.ruin.gapTo(spot) - size }));
    return [[0, 0, own, 0], ...near.filter(({ gap }) => gap < 0).sort((a, b) => a.gap - b.gap).map(({ spot, size }) => [spot[0], spot[2], size, 0])];
  }

  floorAt(spot) {
    const { edge, low } = this.script.rift.bed;
    const { main } = this.ruin;
    return this.ruin.gapTo(spot) < -main.wide * edge ? -main.deep * low : 0;
  }

  falling(time) {
    return Track.at(this.script.rift.falls, time);
  }

  plan() {
    const { script, ground } = this;
    const marks = ground.foes.filter((foe) => this.hits(foe));
    const spots = marks.map((foe) => ground.place(foe));
    this.stage = new MoonStage(spots, this.aim, script.stage);
    this.aim = this.stage.front;
    this.crowd = this.stage.crowd;
    this.toward = MoonStage.way(this.stage.seat + Math.PI);
    this.marks = MoonStage.order(spots).map((index) => marks[index]);
    this.cuts = script.cuts.times.map((at, index) => this.planCut(at, index));
    this.camera = new MoonCamera(this);
    this.flecks = this.planBits(script.flecks.count);
    this.ashes = this.planBits(script.vanish.count);
    this.shards = this.planBits(script.shards.count);
    this.puffs = this.planBits(38);
    this.motes = this.planBits(70);
    this.falls = [];
    this.rift = new RiftAir(this, script.rift);
    this.branches = new MoonBranches(this, script.branches);
    const aim = Math.atan2(this.aim[2], this.aim[0]);
    this.ahead = this.planBits(script.wake.count).map((bit) => ({ ...bit, angle: aim + (bit.angle / Math.PI - 1) * script.wake.fan }));
  }

  planCut(at, index) {
    const { random, marks } = this;
    const { reach, lean, along, spread, high, own } = this.script.cuts;
    const mark = marks[index % Math.max(1, marks.length)];
    const free = this.local([random.range(-spread, spread), random.range(...high), random.range(-spread, spread)], this.crowd);
    const heart = mark && index < marks.length * own ? this.ground.place(mark, mark.radius / SOLID_ULTIMATE.unit) : free;
    const side = index % 2 ? 1 : -1;
    const flat = Vec.unit(Vec.add(Vec.scale(this.right, side), this.aim, random.range(-along, along)));
    const way = Vec.unit(Vec.add(flat, [0, 1, 0], random.range(...lean) * (index % 4 < 2 ? 1 : -1)));
    return { at, heart, way, flat, mark, index, reach: random.range(...reach), seed: random.range(0, 40) };
  }

  shot(time) {
    return this.camera.shot(time);
  }

  still(index, held = 0) {
    const { from, time, clear } = this.script.ink[index];
    const still = { ...super.still(index, held), clear };
    if (from === 'crowd') return { ...still, shot: { ...still.shot, at: Vec.add(still.shot.at, this.crowd), look: Vec.add(still.shot.look, this.crowd) } };
    if (from !== 'hip') return still;
    const frame = this.hipFrame(this.yaw(time));
    return { ...still, shot: { ...still.shot, at: Frame.carry(frame, still.shot.at), look: Frame.carry(frame, still.shot.look) } };
  }

  sights() {
    const { script, camera } = this;
    return [...camera.sights(script.sights), ...script.ink.map((_, index) => this.still(index).shot)];
  }

  breaks(time) {
    return time > this.script.hidden[0];
  }

  get stillYaw() {
    return this.stage.frontYaw + Math.PI + this.script.still.back;
  }

  yaw(time) {
    const { turn, home } = this.script.hero;
    if (time < this.script.hidden[1]) return this.aimYaw + MoonStage.within(this.stage.frontYaw - this.aimYaw) * Track.smooth(time, ...turn);
    return this.stillYaw + MoonStage.within(this.aimYaw - this.stillYaw) * Track.smooth(time, ...home);
  }

  fell(enemy) {
    return !enemy.alive && enemy.comesApart;
  }

  hero(time, top) {
    const { hidden, guarded, still: { worn, free } } = this.script;
    const pose = { ...super.hero(time, top), halo: this.at('halo', time) };
    if (this.inking || time < guarded || time >= hidden[1]) return pose;
    return time >= hidden[0] ? this.flashing(pose, time) : { ...pose, grip: { ...pose.grip, worn, free } };
  }

  flashing(pose, time) {
    const { show, slide, place, squat, poses } = this.script.flash;
    const cut = this.cuts.findLast(({ at }) => time >= at);
    const age = cut ? (time - cut.at) / show : 1;
    if (age >= 1) return { ...pose, at: [0, GONE, 0] };
    const spot = Vec.add(MoonlessPlay.spot(cut, place), cut.flat, -slide * (1 - Track.ease('out', age)));
    return { ...pose, at: [spot[0], 0, spot[2]], yaw: Math.atan2(-cut.flat[0], -cut.flat[2]), rise: squat, grip: { ...pose.grip, ...poses[cut.index % poses.length], out: 0, loose: 1, grab: 1 } };
  }

  sheathing(pose, time) {
    const { out, worn, free, rest } = this.script.still;
    const left = 1 - Track.smooth(time, ...rest);
    return { ...pose, grip: { ...pose.grip, share: pose.grip.share * left, out: Track.at(out, time), loose: 0, grab: left, worn, free } };
  }

  cutOf(enemy, index) {
    return this.cuts.find(({ mark }) => mark === enemy) ?? this.cuts[index % this.cuts.length];
  }

  foe(enemy, index, time) {
    const { life, shift, seam, mark, flash } = this.script.split;
    const cut = this.cutOf(enemy, index);
    const calm = { lift: 0, lean: 0 };
    if (!this.hits(enemy) || time < cut.at) return calm;
    const age = time - this.tempo.snap;
    if (age <= 0) return { ...calm, slice: { way: cut.way, shift: 0, seam: mark.calm + mark.near * this.nearing(time) + mark.hot * Math.exp(-(time - cut.at) * 26) } };
    if (age >= life) return { ...calm, flash };
    const open = Track.ease('out', Math.min(1, age / 0.05)) * (1 - Track.ease('in', age / life));
    return { ...calm, flash, slice: { way: cut.way, shift: shift * open, seam: seam * (1 - age / life) ** 2 } };
  }

  body(enemy, index, time) {
    const cut = this.cutOf(enemy, index);
    const struck = this.hits(enemy) && time >= cut.at;
    const age = time - this.tempo.snap;
    const [x, , z] = this.ground.place(enemy);
    const { stagger, late } = this.script.split;
    return { yaw: Math.atan2(-x, -z), way: struck ? cut.way : null, age, fallen: this.fell(enemy), late: cut.index * late, lean: struck && !this.fell(enemy) && age > 0 ? stagger.lean * Track.pulse(age, 0, stagger.peak, stagger.end) : 0 };
  }

  glow(enemy, index, time) {
    const { mark, seam, warm, closing } = this.script.split;
    const cut = this.cutOf(enemy, index);
    const age = time - this.tempo.snap;
    if (!this.hits(enemy) || time < cut.at) return { seam: 0, warm: 0 };
    if (age <= 0) return { seam: mark.calm + mark.near * this.nearing(time) + mark.hot * Math.exp(-(time - cut.at) * 26), warm: 0 };
    return { seam: this.fell(enemy) ? seam * Math.exp(-age * 2.4) : seam * Math.max(0, 1 - age / closing) ** 1.5, warm: Track.at(warm, age) };
  }

  gone(enemy, time) {
    const { from, life } = this.script.split.fade;
    return this.fell(enemy) && time > this.beats.land ? Track.ramp(time, from, from + life) : 0;
  }

  flood(time) {
    const { amount, front, waves, rings } = this.script.flood;
    return [amount, front, waves, rings].map((keys) => Track.at(keys, time));
  }

  rings(time) {
    const { speed, fade, cut, land, fall, drops } = this.script.rings;
    const ring = ([x, , z], from, power) => {
      const age = time - from;
      return [x, z, speed * age, age > 0 ? power * Math.exp(-age * fade) : 0];
    };
    return [
      ...drops.map(({ from, power }) => ring(ORIGIN, from, power)),
      ...this.cuts.map((entry) => ring(MoonlessPlay.spot(entry, 0), entry.at, cut)),
      ring(ORIGIN, this.tempo.snap, land),
      ...this.falls.map((hit) => ring(hit.at, this.tempo.snap + hit.time, fall * MoonlessPlay.weight(hit))),
    ].filter(([, , , power]) => power > 0.004);
  }

  static weight({ force }) {
    return Math.min(1, force / 3);
  }

  jolts() {
    const { bump } = this.script.thud;
    return [...super.jolts(), ...this.falls.map((hit) => [this.tempo.snap + hit.time, bump * MoonlessPlay.weight(hit)])];
  }

  landings(time) {
    const { sound, pitch, least } = this.script.thud;
    const fresh = this.falls.filter(({ told }) => !told);
    if (!fresh.length) return fresh;
    const { at, look } = this.shot(time);
    const right = Vec.unit(Vec.cross(Vec.sub(look, at), [0, 1, 0]));
    return fresh.flatMap((hit) => {
      hit.told = true;
      const weight = MoonlessPlay.weight(hit);
      return weight < least ? [] : [{ name: sound, gain: weight, pitch: pitch[0] + (pitch[1] - pitch[0]) * weight, side: Vec.dot(Vec.unit(Vec.sub(hit.at, at)), right) }];
    });
  }

  thuds(time, dust) {
    const { life, puffs, size, speed, high, power, least } = this.script.thud;
    this.falls.forEach((hit, index) => {
      const age = (time - this.tempo.snap - hit.time) / life;
      const weight = MoonlessPlay.weight(hit);
      if (age <= 0 || age >= 1 || weight < least) return;
      this.motes.slice(index % 40, (index % 40) + puffs).forEach(({ angle, speed: own, lift, wide, turn, seed }) => {
        const far = speed * (0.5 + own) * Track.ease('out', age) * weight;
        const spot = [hit.at[0] + Math.cos(angle) * far, hit.at[1] + 0.08 + high * lift * age, hit.at[2] + Math.sin(angle) * far];
        dust.add(spot, size * wide * (0.35 + age) * weight, this.script.colors.dust, power * weight * (1 - age) ** 1.5 * Math.min(1, age * 14), seed, { turn: turn + age, stretch: 1.5 });
      });
    });
  }

  get rend() {
    const { angle } = this.script.rend;
    return [Math.cos(angle * DEGREES), Math.sin(angle * DEGREES)];
  }

  moonlight(time) {
    const { wide, dim, share } = this.script.sheet;
    const toward = Vec.unit(this.moon(time));
    const side = Vec.unit(Vec.cross(toward, [0, 1, 0]));
    const [cos, sin] = this.rend;
    const along = Vec.add(Vec.scale(side, cos), Vec.cross(side, toward), sin);
    const way = Vec.unit(Vec.cross(toward, along));
    return { uSheet: [Vec.dot(this.stage.heart, way), Track.at(wide, time), dim, Track.at(share, time)], uSheetWay: way };
  }

  beam(time) {
    const { power, strand, fall } = this.script.beam;
    return [Track.at(power, time), strand, fall, 0];
  }

  shine(time, eye) {
    const { power, streak, tint } = this.script.shine;
    const at = eye.project(Vec.add(eye.at, Vec.unit(this.moon(time)), 1000));
    const { width, height } = CONFIG.canvas;
    const source = at.depth > 0 ? [at.x / width, 1 - at.y / height] : null;
    return { source, power: source ? Track.at(power, time) : 0, streak: Track.at(streak, time), tint };
  }

  rush(time) {
    return Track.at(this.script.rush, time);
  }

  glint(time) {
    const { at, size, power } = this.script.bladeMoon;
    return [at, size, Track.at(this.script.moon.phase, time), Track.at(power, time)];
  }

  nearing(time) {
    return Track.smooth(time, ...this.script.nearing);
  }

  hush(time) {
    return this.inking ? 0 : Track.at(this.script.hush, time);
  }

  lamps(time) {
    const { color, cut, fade, hang, blade, high, near } = this.script.lamp;
    const now = this.cuts.findLast(({ at }) => time >= at);
    const age = now ? time - now.at : Infinity;
    const base = Track.at(hang, time);
    const flash = age < fade ? Comfort.flash(cut * (1 - age / fade) ** 2) : 0;
    const spot = flash > base ? Vec.add(now.heart, [0, 0.6, 0]) : this.local([0, high, -near], this.crowd);
    return [
      { at: spot, power: time < this.script.hidden[0] ? 0 : Math.max(flash, base), color },
      { at: this.mouth ?? [0, 1, 0], power: Track.at(blade, time), color },
      this.rift.lamp(time),
    ];
  }

  moonWay(time) {
    return this.shotAt(time).kind === 'rising' ? this.toward : this.aim;
  }

  moon(time) {
    const { moon: [side, high] } = this.shotAt(time);
    const way = MoonStage.way(MoonStage.turnOf(this.moonWay(time)) + side * DEGREES);
    return MoonStage.aloft(way, high);
  }

  light(time) {
    const light = SolidPlay.prototype.light.call(this, time);
    const { lift, gloom, face } = this.script.moon;
    const { rim, rimmed } = this.script.light;
    const [x, y, z] = Vec.unit(this.moon(time));
    const { at, look } = this.shot(time);
    const back = Vec.unit(Vec.sub(at, look).with(1, 0));
    const side = [back[2], 0, -back[0]];
    return { ...light, uRimColor: Vec.scale(rim, Track.at(rimmed, time)), uKey: Vec.unit([x, y + lift, z]), uHazeColor: Vec.scale(light.uHazeColor, Track.at(gloom, time)), uFace: Vec.unit(Vec.add(Vec.add(Vec.scale(back, face[2]), side, face[0]), [0, 1, 0], face[1])) };
  }

  sky(time) {
    const sky = super.sky(time);
    const { gap, slide, glow, beyond } = this.script.rend;
    return { ...sky, uOpen: [sky.uOpen[0], this.shotAt(time).size], uRend: [gap, slide, glow, 0].map((keys) => (keys ? Track.at(keys, time) : time >= this.tempo.snap ? 1 : 0)), uRendWay: [...this.rend, Track.at(beyond, time)] };
  }

  subject(time) {
    return this.camera.subject(time);
  }

  veil(time) {
    return [...this.subject(time), this.shotAt(time).veil ?? this.script.slow.veil];
  }

  focus(time) {
    const { at, look } = this.shot(time);
    const [strength, most] = Track.at(this.script.lens.blur, time);
    if (strength <= 0) return null;
    return [Math.max(0.6, Vec.dot(Vec.sub(this.subject(time), at), Vec.unit(Vec.sub(look, at)))), strength, most];
  }

  lens(time, eye) {
    const spot = [0, 1.2, 0];
    return { ...super.lens(time), ...this.aimed(eye, spot), ...this.ring(eye, spot, time, this.script.ring) };
  }

  quiet(time, eye, lens) {
    const { tint, gray } = this.script.slow;
    return { ...lens, uHush: gray * this.hush(time), uHushTint: tint };
  }

  jog(time) {
    const { power, grow, fade, rate } = this.script.jog;
    return this.cuts.reduce((sum, { at, flat, index }) => {
      const age = time - at;
      return age < 0 ? sum : Vec.add(sum, flat, power * (1 + index * grow) * Math.exp(-age * fade) * Math.cos(age * rate) * Comfort.shake);
    }, ORIGIN);
  }

  stones(time, rocks, eye) {
    this.chunks.forEach((list) => this.hurl(rocks, list, { at: this.heart, from: this.tempo.snap, ...this.script.ruin.fall }, time, eye));
  }

  static spot({ heart, way, reach }, share) {
    return Vec.add(heart, way, share * reach);
  }

  slashes(time, hero, eye) {
    const age = time - this.tempo.snap;
    return age <= 0 ? this.cutting(time, eye) : this.opened(age, eye);
  }

  cutting(time, eye) {
    const { swing } = this.script.cuts;
    return this.cuts.flatMap(({ at, heart, way, reach, seed }) => {
      const own = (time - at) / swing.life;
      if (own <= 0 || own >= 1) return [];
      const side = Vec.unit(Vec.cross(way, eye.forward));
      const wide = swing.wide * Track.ramp(Vec.dot(Vec.sub(heart, eye.at), eye.forward), ...swing.room) * (1 - own) ** 2;
      return [{ heart: Vec.add(heart, side, -swing.bend * 0.5), across: Vec.scale(way, reach * 0.8), along: Vec.scale(side, swing.bend), from: Math.PI, to: Math.PI * (1 - Track.ease('out', Math.min(1, own * 3))), wide, age: own * 0.7, seed, power: swing.power, cover: 0.4, lean: 1 }];
    });
  }

  opened(age, eye) {
    const { burst, late } = this.script.cuts;
    const cuts = this.cuts.flatMap(({ heart, way, reach, index, seed }) => {
      const own = (age - index * late) / burst.life;
      if (own <= 0 || own >= 1) return [];
      const side = Vec.unit(Vec.cross(way, eye.forward));
      const room = Track.ramp(Vec.dot(Vec.sub(heart, eye.at), eye.forward), ...burst.room);
      const wide = burst.wide * room * Track.ease('out', Math.min(1, (own * burst.life) / burst.grow)) * (1 - own * 0.6);
      return [{ heart: Vec.add(heart, side, -burst.bend * 0.5), across: Vec.scale(way, reach), along: Vec.scale(side, burst.bend), from: Math.PI, to: 0, wide, age: own * 0.9, seed, power: burst.power * (1 - own * 0.6), cover: 0.45, lean: 1 }];
    });
    return [...cuts, ...this.crescent(age)];
  }

  sweepFrame(grown = 0) {
    const { ahead, high, reach: [wide, deep] } = this.script.sweep;
    const size = 1 + grown;
    return { heart: this.local([0, high, ahead - deep * 0.45], this.heart), across: Vec.scale(this.right, wide * size), along: Vec.scale(this.aim, deep * size) };
  }

  crescent(age) {
    const { span, open } = this.script.sweep;
    const own = age / open.life;
    if (own >= 1) return [];
    const wide = open.wide * Track.ease('out', Math.min(1, age / 0.05)) * (1 - own * 0.5);
    return [{ ...this.sweepFrame(open.grow * Track.ease('out', own)), from: span[0], to: span[1], wide, age: own * 0.85, seed: 5, power: open.power * (1 - own * 0.6), cover: 0.5, lean: 1 }];
  }

  glows(time, streaks, eye, hero) {
    const { flecks, vanish, glint } = this.script;
    this.mouth = Frame.carry(hero.model, hero.weapon.worn.at);
    if (time < this.tempo.snap + 0.03) this.cuts.forEach((cut) => this.renderLine(streaks, eye, cut, time));
    this.renderShards(streaks, time);
    this.rift.glow(time, streaks);
    if (!this.inking) this.branches.render(streaks, time, eye);
    glint.forEach((star) => this.flare(streaks, eye, (time - star.from) / star.life, star));
    if (time >= vanish.from) this.spray(streaks, this.ashes, time, { ...vanish, at: [0, 0.9, 0], speed: [2, 9], pull: -2 });
    if (time >= this.tempo.snap) this.spray(streaks, this.flecks, time, { ...flecks, at: Vec.add(this.heart, this.aim, 3), from: this.tempo.snap });
  }

  renderShards(streaks, time) {
    const { reach: [near, far], high: [low, top], long, wide: [thin, thick], flow: [drift, fall], turn: rate, out: [slow, fast], color, from, gone, calm } = this.script.shards;
    const loose = this.loose(time);
    if (this.inking || time < from || loose >= gone) return;
    const blown = (1 - Math.exp(-6 * loose)) / 6;
    const passed = Track.at(calm, time);
    const tall = top - low;
    this.shards.forEach(({ angle, speed, lift, wide, turn, axis }) => {
      const out = near + (far - near) * Math.sqrt(speed) + (slow + (fast - slow) * lift) * blown;
      const up = low + (((lift * tall + fall * passed * (0.6 + speed)) % tall) + tall) % tall + blown * 9 * speed;
      const spot = Vec.add(this.local([Math.cos(angle) * out + drift * passed * (0.5 + speed), up, Math.sin(angle) * out], this.crowd), [0, Math.sin(passed * 5 + turn) * 0.08, 0]);
      const spin = turn + passed * rate * (1 + wide);
      const way = Vec.unit([Math.cos(spin), axis[1] * 0.8, Math.sin(spin) * Math.cos(turn)]);
      const shine = (0.35 + 0.65 * Math.abs(Math.sin(spin * 1.7))) * Math.min(1, passed * 12) * (1 - loose / gone);
      const size = long * wide * (1 + loose * 9);
      streaks.add(Vec.add(spot, way, -size), Vec.add(spot, way, size), thin * 0.4, Vec.scale(color, shine), 0.35, thin + (thick - thin) * wide * 0.7);
    });
  }

  renderLine(streaks, eye, cut, time) {
    const { flight, flash, flare, line, gleam } = this.script.cuts;
    const age = time - cut.at;
    if (age <= 0) return;
    const head = -1 + 2 * Track.ease('out', Math.min(1, age / flight));
    const tail = MoonlessPlay.spot(cut, -1);
    const front = MoonlessPlay.spot(cut, head);
    const fresh = Math.max(0, 1 - age / flash) ** 2;
    if (fresh > 0) streaks.add(tail, front, flare.wide * 0.12, Vec.scale(flare.color, Comfort.flash(fresh)), 0.35, flare.wide * fresh);
    const near = this.nearing(time);
    const shimmer = 1 - line.shimmer * (0.5 + 0.5 * Math.sin(time * 6 + cut.seed));
    const thick = line.wide * (1 + near * 0.8) * Math.min(1, age / flight);
    const middle = MoonlessPlay.spot(cut, Math.min(head, 0));
    const color = Vec.scale(line.color, shimmer * (1 + near * 1.6));
    streaks.add(tail, middle, thick * 0.15, color, 0.3, thick);
    if (head > 0) streaks.add(middle, front, thick, color, 0.3, thick * 0.15);
    if (this.hush(time) <= 0.1) return;
    const run = ((time + cut.seed * 0.1) % gleam.every) / gleam.every * 2.4 - 1.2;
    const glide = (share) => MoonlessPlay.spot(cut, Math.max(-1, Math.min(1, share)));
    streaks.add(glide(run - gleam.long), glide(run + gleam.long), gleam.wide * 0.2, Vec.scale(gleam.color, Math.max(0, 1 - run * run)), 0.7, gleam.wide);
  }

  gleam(time, streaks, eye, hero) {
    const { slide, motes } = this.script.slow;
    const hush = this.hush(time);
    this.float(streaks, this.motes, time, { ...motes, at: [0, 0, 0], share: hush });
    const { shell, weapon } = hero;
    const out = Track.at(this.script.still.out, time);
    if (out < 0.04) return;
    const run = (time * slide.rate) % 1;
    const point = (share) => Frame.carry(shell, [weapon.bend(share) + 0.09, share * weapon.length, 0]);
    streaks.add(point(Math.max(0, run * out - 0.05)), point(run * out + 0.05), slide.wide * 0.3, Vec.scale(slide.color, hush * Math.sin(run * Math.PI)), 0.6, slide.wide);
    SolidPlay.star(streaks, eye, this.mouth, slide.star * hush * (0.8 + 0.2 * Math.sin(time * 23)), slide.color, time * 0.4);
  }

  dust(time, dust) {
    const { burst, wake, hidden } = this.script;
    this.blast(dust, this.puffs, time, { ...burst, at: Vec.add(this.heart, this.aim, burst.ahead) });
    this.blast(dust, this.ahead, time, { at: this.heart, ...wake });
    this.thuds(time, dust);
    this.rift.dust(time, dust);
    if (time < hidden[0] || time > hidden[1] + 0.5) return;
    this.cuts.forEach(({ at, heart, way, reach }) => {
      const age = (time - at) / 0.5;
      if (age <= 0 || age >= 1) return;
      this.motes.slice(0, 9).forEach(({ speed, lift, wide, turn, seed }) => {
        const spot = Vec.add(heart, way, (speed * 2 - 1) * reach * 0.7);
        dust.add([spot[0], 0.25 + lift * 0.7 * age, spot[2]], wide * (0.4 + age), this.script.colors.dust, 0.35 * (1 - age) * Math.min(1, age * 12), seed, { turn: turn + age, stretch: 1.4 });
      });
    });
  }
}
