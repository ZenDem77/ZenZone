import { SeededRandom } from '../../../../render/SeededRandom.js';
import { MEADOW } from '../../../../data/worldEnd/meadow.js';
import { MEADOW_SHOT } from '../../../../data/worldEnd/meadowShot.js';
import { Jolt } from '../../Jolt.js';
import { Track } from '../../Track.js';
import { Vec } from '../gl/Vec.js';
import { HeroDrag } from '../HeroDrag.js';
import { LastOmen } from '../LastOmen.js';
import { Field } from '../shapes/Field.js';

const DEGREES = Math.PI / 180;

export class MeadowShot {
  constructor(stage, start) {
    this.stage = stage;
    this.drag = new HeroDrag(start);
    this.omen = new LastOmen(start);
    const random = new SeededRandom(MEADOW.seed + 5);
    this.stones = this.scatterStones(random);
    this.embers = this.scatterEmbers(random);
  }

  scatterStones(random) {
    const { count, near, spread, back, size, big, close, delay } = MEADOW.rocks;
    return Array.from({ length: count }, (_, index) => {
      const z = 5 - (5 - back) * random.next() ** 1.5;
      const x = (index % 2 ? 1 : -1) * (near + random.next() * (5 + (5 - z) * spread));
      return { x, z, high: 0.3 + 8 * random.next() ** 2.2, size: random.range(...size) * (random.next() < big ? 2.2 : 1) * Math.min(1, (close + 2 - z) / close), axis: [random.range(-1, 1), random.range(-1, 1), random.range(-1, 1)], spin: random.range(0.2, 1.1), phase: random.range(0, 6), late: random.range(...delay) };
    });
  }

  scatterEmbers(random) {
    const { count, spread, back, front, rise, size } = MEADOW.embers;
    return Array.from({ length: count }, () => ({ x: random.range(-spread, spread), z: random.range(back, front), rate: random.range(...rise), size: random.range(...size), phase: random.next(), sway: random.range(0, 6) }));
  }

  pull(time) {
    return Math.max(0, time - MEADOW_SHOT.pull);
  }

  lift(time) {
    return Field.rise(this.pull(time));
  }

  heroPose(time) {
    const { solid, wind } = MEADOW_SHOT.hero;
    const { at: [x, , z], ...pose } = this.drag.at(time);
    return { ...pose, at: [x, this.lift(time), z], rise: Track.at(solid, time), time, wind: Track.at(wind, time) };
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
    const { zen, worlds, tear, grip, dawn, red, hole, burn, lamps, lit } = MEADOW_SHOT;
    const world = ({ toward, size }) => [...Vec.scale(Vec.unit(toward), 1000), Track.at(size, time)];
    return {
      uZen: [...Track.at(zen.at, time), Track.at(zen.size, time)],
      uZenGlow: Track.at(zen.glow, time),
      uShade: Track.at(zen.shade, time),
      uLit: Track.at(lit, time),
      uTear: Track.at(tear, time),
      uGrip: Track.at(grip, time),
      uDawn: Track.at(dawn, time),
      uRed: Track.at(red, time),
      uHole: Track.at(hole, time),
      uBurn: Track.at(burn, time),
      uLamps: Track.at(lamps, time),
      uAfter: 0,
      uWorldA: world(worlds.meadow),
      uWorldB: world(worlds.amber),
      uPull: this.pull(time),
      ...this.omen.settings(time),
      ...this.omen.pools(time, this.stage.hero.aura, this.drag.at(time).at),
    };
  }

  light(time, settings) {
    const { dusk, red } = MEADOW_SHOT.light;
    const share = settings.uRed;
    const eye = this.stage.eye;
    return { uKey: Vec.unit(Vec.sub(settings.uZen.slice(0, 3), [0, 1, 0])), uKeyColor: Vec.scale(Vec.mix(dusk.key, red.key, share), Math.max(0.25, settings.uZenGlow)), uBack: Vec.unit(dusk.toward), uBackColor: Vec.mix(dusk.back, red.back, share), uFill: Vec.mix(dusk.fill, red.fill, share), uRim: dusk.rim, uPoint: 0, uEye: eye.at, uMatrix: eye.matrix, uHaze: 0 };
  }

  render(time) {
    const { stage } = this;
    const { programs, field, hero, rocks, streaks, gl } = stage;
    const { hero: pose, grass, light: colors, haze } = MEADOW_SHOT;
    const settings = this.settings(time);
    stage.begin(this.eye(time), time);
    stage.backdrop('night', settings);
    const { eye } = stage;
    streaks.begin();
    this.omen.place(streaks, time);
    streaks.render(stage.canvas, programs.streak, eye);
    const light = this.light(time, settings);
    if (settings.uPull > 0) {
      programs.plate.use({ ...eye.uniforms, ...settings, uShift: [0, 0, 0, 1], uSpace: 0, uKey: [0, 1, 0], uKeyColor: [0, 0, 0], uFill: [0, 0, 0] });
      field.ground.draw();
    }
    const tall = Track.at(grass.tall, time);
    if (tall > 0) {
      programs.grass.use({ ...eye.uniforms, ...settings, uTime: time, uTall: tall, uWind: Track.at(grass.wind, time) });
      field.grass.draw();
    }
    this.placeStones(time);
    gl.disable(gl.CULL_FACE);
    rocks.render(programs.solid, { ...light, uModel: IDENTITY, uCel: 0, uSkin: 0, uFlat: 0, uGrow: 0, uSplitAt: -9, uShine: [0, 0, 0], uBase: colors.stone, uBaseB: colors.stone, uRim: 0.32, uHaze: haze.rate, uHazeColor: [...Vec.mix(haze.from, haze.to, settings.uRed), 0.85] });
    hero.ready(this.heroPose(time)).render(programs.solid, { ...light, uFlat: Track.at(pose.flat, time) });
    streaks.begin();
    hero.glow(streaks);
    this.placeEmbers(time, settings);
    streaks.render(stage.canvas, programs.streak, eye);
    return stage.finish({ uExposure: Track.at(MEADOW_SHOT.exposure, time), uPlain: Track.at(MEADOW_SHOT.plain, time) });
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
      const y = life * 11;
      const at = [x + Math.sin(time * 0.7 + sway) * 0.6, y, z];
      const glow = Math.sin(life * Math.PI) * strength * (2.2 + uRed * 2);
      streaks.add(at, Vec.add(at, [0, rate * 0.05 * speed, 0]), size, Vec.scale(color, glow), 0.4);
    }
  }
}

const IDENTITY = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
