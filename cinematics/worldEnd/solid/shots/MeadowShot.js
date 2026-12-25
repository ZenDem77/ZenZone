import { SeededRandom } from '../../../../render/SeededRandom.js';
import { LENS } from '../../../../data/worldEnd/lens.js';
import { MEADOW } from '../../../../data/worldEnd/meadow.js';
import { MEADOW_SHOT } from '../../../../data/worldEnd/meadowShot.js';
import { Jolt } from '../../Jolt.js';
import { Track } from '../../Track.js';
import { Vec } from '../gl/Vec.js';
import { HeroDrag } from '../HeroDrag.js';
import { LastOmen } from '../LastOmen.js';
import { Stage } from '../Stage.js';
import { Field } from '../shapes/Field.js';

const DEGREES = Math.PI / 180;
const TAU = Math.PI * 2;

export class MeadowShot {
  constructor(stage, start) {
    this.stage = stage;
    this.drag = new HeroDrag(start);
    this.omen = new LastOmen(start);
    const random = new SeededRandom(MEADOW.seed + 5);
    this.stones = this.scatterStones(random);
    this.embers = this.scatterEmbers(random);
    this.crumbs = this.scatterCrumbs(random);
    this.clouds = this.scatterClouds(random);
    this.shards = this.scatterShards(random);
  }

  static way(random) {
    return [random.range(-1, 1), random.range(-1, 1), random.range(-1, 1)];
  }

  scatterStones(random) {
    const { count, near, spread, back, size, big, close, delay } = MEADOW.rocks;
    return Array.from({ length: count }, (_, index) => {
      const z = 5 - (5 - back) * random.next() ** 1.5;
      const x = (index % 2 ? 1 : -1) * (near + random.next() * (5 + (5 - z) * spread));
      return { x, z, high: 0.3 + 8 * random.next() ** 2.2, size: random.range(...size) * (random.next() < big ? 2.2 : 1) * Math.min(1, (close + 2 - z) / close), axis: MeadowShot.way(random), spin: random.range(0.2, 1.1), phase: random.range(0, 6), late: random.range(...delay) };
    });
  }

  scatterEmbers(random) {
    const { count, spread, back, front, rise, size } = MEADOW.embers;
    return Array.from({ length: count }, () => ({ x: random.range(-spread, spread), z: random.range(back, front), rate: random.range(...rise), size: random.range(...size), phase: random.next(), sway: random.range(0, 6) }));
  }

  scatterCrumbs(random) {
    const { count, size, drop } = MEADOW.crumbs;
    const { plates } = this.stage.field;
    return Array.from({ length: count }, () => {
      const plate = random.pick(plates);
      const from = random.pick(plate.points);
      const share = random.range(0.75, 1);
      return { plate, x: plate.center.x + (from.x - plate.center.x) * share, z: plate.center.y + (from.y - plate.center.y) * share, low: random.range(0, plate.depth * 0.8), size: random.range(...size) * (random.next() < 0.12 ? 2.4 : 1), late: random.range(...drop), axis: MeadowShot.way(random), spin: random.range(-5, 5), phase: random.range(0, TAU) };
    });
  }

  scatterClouds(random) {
    const { count, spread, size, high } = MEADOW.dust;
    return Array.from({ length: count }, () => {
      const angle = random.range(0, TAU);
      const reach = Math.sqrt(random.next());
      return { x: Math.cos(angle) * reach * spread[0], z: -6.75 + Math.sin(angle) * reach * spread[1], size: random.range(...size), high: random.range(...high), late: random.range(0, 0.7), rate: random.range(0.25, 0.7), seed: random.next(), turn: random.range(0, TAU), drift: random.range(-1, 1) };
    });
  }

  scatterShards(random) {
    const { count, size } = MEADOW.shards;
    return Array.from({ length: count }, (_, index) => ({ side: index % 2 ? 1 : -1, high: random.range(-1, 1), born: random.next(), size: random.range(...size), fast: random.range(0.4, 1.6), fall: random.range(0.5, 1.5), spin: random.range(2, 9), phase: random.range(0, TAU) }));
  }

  pull(time) {
    return Math.max(0, time - MEADOW_SHOT.pull);
  }

  lift(time) {
    return Field.rise(this.pull(time));
  }

  heroPose(time) {
    const { hero } = MEADOW_SHOT;
    const pull = this.pull(time);
    const away = Track.smooth(time, 6.95, 8);
    return { ...this.drag.at(time), at: Vec.add(this.drag.at(time).at, [0, this.lift(time) + 0.1 * away + Math.sin(time * 1.7) * 0.05 * away, 0]), rise: Track.at(hero.solid, time), time, wind: Track.at(hero.wind, time), pitch: Track.at(hero.pitch, time) + Math.sin(pull * 1.3) * 0.06 * away, roll: Math.sin(pull * 0.9) * 0.08 * away };
  }

  eye(time) {
    const { eye } = MEADOW_SHOT;
    const at = (name) => Track.at(eye[name], time);
    const far = Math.exp(Track.at(eye.far.map(([when, value, kind]) => [when, Math.log(value), kind]), time));
    const high = at('high') * DEGREES;
    const turn = at('turn') * DEGREES;
    const lift = this.lift(time) * at('follow');
    const shake = at('shake');
    const wobble = (rate, seed) => Jolt.at(time, rate, seed, shake * 0.05);
    const pivot = Vec.add(at('pivot'), [0, lift, 0]);
    const spot = Vec.add(pivot, [Math.sin(turn) * -Math.cos(high) * far, Math.sin(high) * far, Math.cos(turn) * Math.cos(high) * far]);
    return this.stage.see({ at: Vec.add(spot, [wobble(11, 1), wobble(13, 4), 0]), yaw: at('turn') + wobble(9, 2) * 6, pitch: -at('high') + at('rise') + wobble(12, 7) * 6, roll: at('roll') + wobble(8, 5) * 8, fov: at('fov'), near: Track.at(eye.near, time) });
  }

  settings(time) {
    const shot = MEADOW_SHOT;
    const at = (name) => Track.at(shot[name], time);
    const world = ({ toward, size }) => [...Vec.scale(Vec.unit(toward), 1000), Track.at(size, time)];
    return {
      uZen: [...Track.at(shot.zen.at, time), Track.at(shot.zen.size, time)],
      uZenGlow: Track.at(shot.zen.glow, time),
      uUnderZen: Track.at(shot.zen.shade, time),
      uLit: at('lit'),
      uTear: at('tear'),
      uGrip: at('grip'),
      uDawn: at('dawn'),
      uRed: at('red'),
      uHole: at('hole'),
      uBurn: at('burn'),
      uLamps: at('lamps'),
      uDeck: at('deck'),
      uBolt: at('bolt'),
      uAfter: 0,
      uWorldA: world(shot.worlds.meadow),
      uWorldB: world(shot.worlds.amber),
      uPull: this.pull(time),
      uShift: [0, 0, 0, 1],
      uSpace: 0,
      uWindAt: Track.travel(shot.grass.wind, time),
      ...this.omen.settings(time),
      ...this.omen.pools(time, this.stage.hero.aura, this.drag.at(time).at),
    };
  }

  light(time, { uZen, uZenGlow, uRed }) {
    const { dusk, red, plain } = MEADOW_SHOT.light;
    const tint = (name) => Vec.mix(dusk[name], red[name], uRed);
    const lit = Track.at(MEADOW_SHOT.lit, time);
    const under = MEADOW_SHOT.light.under;
    const power = Track.at(under.power, time);
    return {
      uKey: Vec.unit(Vec.sub(uZen.slice(0, 3), [0, 1, 0])),
      uKeyColor: Vec.mix(plain, tint('key'), uZenGlow),
      uAmbient: tint('ambient'),
      uBounce: tint('bounce'),
      uRimColor: Vec.scale(tint('rim'), uZenGlow * lit),
      uUnder: Vec.scale(Vec.mix(under.dusk, under.red, uRed), power),
      uHazeColor: [0, 0, 0],
      uHaze: 0,
      ...Stage.lamps({ at: [0, -5, -5], power: power * 26, color: Vec.mix(under.dusk, under.red, uRed) }),
    };
  }

  render(time) {
    const { stage } = this;
    const { programs, field, hero, rocks, streaks, gl, level } = stage;
    const { grass, hero: pose, focus, rays, mist } = MEADOW_SHOT;
    const settings = this.settings(time);
    const { shutter } = LENS.motion;
    const eye = this.eye(time);
    const light = this.light(time, settings);
    const flat = Track.at(pose.flat, time);
    const spot = this.heroPose(time);
    const pulling = settings.uPull > 0;
    hero.ready(spot);
    this.placeStones(time);
    const half = Track.at(MEADOW_SHOT.shade, time);
    stage.shine(light.uKey, Vec.add([0, this.lift(time) * 0.8, 0], MEADOW_SHOT.shadeHeart), half, (uMatrix) => {
      stage.castHero(uMatrix);
      stage.castRocks(uMatrix);
      if (pulling) stage.castPlates(uMatrix, field.ground, { uPull: settings.uPull });
    });
    stage.begin(eye, time);
    stage.backdrop('night', settings);
    streaks.begin();
    this.omen.place(streaks, time);
    streaks.render(stage.canvas, programs.streak, eye);
    const near = { ...eye.uniforms, ...light, ...settings, ...stage.shading, uTime: time };
    if (pulling) {
      programs.plate.use(near);
      field.ground.draw();
    }
    const tall = Track.at(grass.tall, time);
    if (tall > 0) {
      const { copies } = field.grass;
      field.grass.copies = Math.round(copies * level.grass);
      programs.grass.use({ ...near, uTall: tall, uWind: Track.at(grass.wind, time), uBladeLight: [0, 0, 0] });
      field.grass.draw();
      field.grass.copies = copies;
    }
    gl.disable(gl.CULL_FACE);
    const colors = MEADOW_SHOT.light.stone;
    stage.renderRocks(near, { uBase: colors.dark, uBaseB: colors.pale, uTurf: 0.8, uRimColor: light.uKeyColor });
    hero.render(programs.hero, { ...near, uFlat: flat, uSoot: 0, uStand: spot.at[1] });
    streaks.begin();
    hero.glow(streaks);
    this.placeEmbers(time, settings);
    this.placeShards(time, settings, eye);
    streaks.render(stage.canvas, programs.streak, eye);
    this.placeDust(time, settings);
    const before = this.eye(time - shutter);
    const was = this.heroPose(time - shutter);
    const zen = eye.project(settings.uZen.slice(0, 3));
    return stage.finish({ uExposure: Track.at(MEADOW_SHOT.exposure, time), uPlain: Track.at(MEADOW_SHOT.plain, time), uStreakPower: Track.at(MEADOW_SHOT.streak, time) }, {
      light,
      air: Track.at(mist.thick, time) > 0 ? { name: 'airMeadow', settings: { ...light, uRed: settings.uRed, uWindAt: settings.uWindAt, uMist: [Track.at(mist.thick, time), mist.falloff, Track.at(mist.under, time), Track.at(mist.plume, time)] } } : null,
      motion: time > 1.9 ? stage.motion(before, { spot: Vec.add(spot.at, [0, 1, 0]), step: Vec.sub(spot.at, was.at), size: 2.2 }) : null,
      focus: Track.at(focus.power, time) > 0 ? [Vec.length(Vec.sub(eye.at, spot.at)), Track.at(focus.power, time), focus.most] : null,
      rays: zen.depth > 0 ? { source: [zen.x / eye.width, 1 - zen.y / eye.height], reach: rays.reach, power: Track.at(rays.power, time) } : null,
    });
  }

  placeStones(time) {
    const { rocks } = this.stage;
    rocks.begin();
    const pull = this.pull(time);
    for (const { x, z, high, size, axis, spin, phase, late } of this.stones) {
      const lift = Track.ramp(time, 3.6 + late * 0.8, 6.8 + late);
      if (lift <= 0) continue;
      const fast = Math.max(pull - late * 0.35, 0);
      const y = -size + (high + size) * lift * lift * (3 - 2 * lift) + Math.sin(time * 0.9 + phase) * 0.12 * lift + fast * fast * (1.4 + spin * 0.8);
      rocks.add([x, y, z], size, axis, phase + (time - 3) * spin * 0.6);
    }
    if (pull <= 0) return;
    const { weight } = MEADOW.crumbs;
    for (const { plate, x, z, low, size, late, axis, spin, phase } of this.crumbs) {
      const age = pull - plate.delay - late;
      if (age <= 0) continue;
      const left = Field.rise(plate.delay + late, plate.delay);
      const speed = Math.min(6, 1.2 + late * 3);
      const y = left - low + speed * age * 0.55 - weight * age * age;
      if (y > -16) rocks.add([x * (1 + age * 0.03), y, z * (1 + age * 0.03)], size, axis, phase + age * spin);
    }
  }

  placeEmbers(time, { uRed }) {
    const { ember } = MEADOW_SHOT;
    const strength = Track.smooth(time, 1.9, 3.4);
    if (strength <= 0) return;
    const { streaks } = this.stage;
    const color = Vec.mix(ember.dusk, ember.red, uRed);
    const speed = 1 + Track.smooth(time, 6.5, 8.5) * 5;
    for (const { x, z, rate, size, phase, sway } of this.embers) {
      const life = (time * rate * 0.16 + phase) % 1;
      const at = [x + Math.sin(time * 0.7 + sway) * 0.6, life * 11, z];
      const glow = Math.sin(life * Math.PI) * strength * (1.6 + uRed * 2) * (0.6 + 0.4 * Math.sin(time * 7 + sway * 9));
      streaks.add(at, Vec.add(at, [0, rate * 0.05 * speed, 0]), size, Vec.scale(color, glow), 0.4);
    }
  }

  placeShards(time, { uTear, uRed }, eye) {
    const { from, to, far, color } = MEADOW_SHOT.shards;
    if (time < from || time > to + 2) return;
    const { streaks } = this.stage;
    for (const { side, high, born, size, fast, fall, spin, phase } of this.shards) {
      const start = from + (to - from) * born;
      const age = time - start;
      if (age <= 0 || age > 1.9) continue;
      const open = 0.03 + 1.25 * Track.at(MEADOW_SHOT.tear, start) ** 2.2;
      const angle = side * (open + age * fast * 0.10);
      const tall = 0.376 + high * 0.42 * Math.min(1, 0.35 + uTear) + (0.10 * age - 0.16 * fall * age * age);
      const spot = Vec.add(eye.at, [Math.sin(angle) * Math.cos(tall) * far, Math.sin(tall) * far, -Math.cos(angle) * Math.cos(tall) * far]);
      const glint = Math.max(0.12, Math.abs(Math.sin(phase + age * spin))) ** 2;
      const long = Vec.scale(Vec.unit([side * fast * 0.5, 0.4 - fall * age, 0]), size * (1.2 + fast * 2));
      streaks.add(spot, Vec.add(spot, long), size, Vec.scale(Vec.mix(color, [1.6, 0.5, 0.4], uRed), glint * (1 - age / 1.9) * 7), 0.15, size * 0.15);
    }
  }

  placeDust(time, { uPull, uRed }) {
    if (uPull <= 0) return;
    const { dust } = this.stage;
    const { color, power } = MEADOW.dust;
    const tint = Vec.mix(color.dusk, color.red, uRed);
    for (const { x, z, size, high, late, rate, seed, turn, drift } of this.clouds) {
      const age = uPull - late;
      if (age <= 0) continue;
      const life = Math.min(1, age * rate * 0.62);
      const grown = size * (0.35 + 1.25 * Math.sqrt(life));
      const y = -1.2 + high * life + age * age * 0.35;
      dust.add([x * (1 + age * 0.05) + drift * age * 0.6, y, z * (1 + age * 0.05)], grown, tint, power * Track.smooth(life, 0, 0.12) * (1 - Track.smooth(life, 0.35, 1)), seed * 40, { turn: turn + age * drift * 0.3 });
    }
  }
}
