import { SeededRandom } from '../../../../render/SeededRandom.js';
import { GAP_SHOT } from '../../data/gapShot.js';
import { Jolt } from '../../../../cinematics/worldEnd/Jolt.js';
import { Track } from '../../../../cinematics/worldEnd/Track.js';
import { Eye } from '../gl/Eye.js';
import { Frame } from '../gl/Frame.js';
import { Vec } from '../gl/Vec.js';

const TAU = Math.PI * 2;

export class GapShot {
  constructor(stage) {
    this.stage = stage;
    const random = new SeededRandom(GAP_SHOT.seed);
    this.stones = [...this.scatter(random), ...this.fillCorridor(random)];
    this.dust = this.scatterDust(random);
  }

  static room(y, z) {
    const { radius } = GAP_SHOT;
    const far = y * y + z * z;
    return far < radius * radius ? radius - Math.sqrt(radius * radius - far) : radius;
  }

  scatter(random) {
    const { count, deep, high, size, big, clear } = GAP_SHOT.rocks;
    const { at } = GAP_SHOT.hero;
    const stones = [];
    while (stones.length < count) {
      const z = random.range(...deep);
      const y = random.range(-high, high) * (z > 60 ? 0.8 : 1);
      const share = random.range(-1, 1);
      const room = GapShot.room(y, z);
      if (Math.hypot(share * (room + 2.4), y - at[1], z - at[2]) < clear) continue;
      stones.push({ share, y, z, room, size: Math.min(random.range(...size) * (random.next() < big ? 3.2 : 1) * (z > 95 ? 0.4 : 1), room * 0.5 + 0.3), axis: [random.range(-1, 1), random.range(-1, 1), random.range(-1, 1)], phase: random.range(0, TAU), spin: random.range(-0.8, 0.8), rise: random.range(0.4, 2.4) });
    }
    return stones;
  }

  fillCorridor(random) {
    const { count, from, to, wide, size } = GAP_SHOT.rocks.corridor;
    return Array.from({ length: count }, () => {
      const share = random.next();
      const angle = random.range(0, TAU);
      const reach = 6 + wide * random.next() ** 1.4;
      return { fixed: Math.cos(angle) * reach, y: 20 + share * 26 + Math.sin(angle) * reach * 0.7, z: from + share * (to - from), size: random.range(...size), axis: [random.range(-1, 1), random.range(-1, 1), random.range(-1, 1)], phase: random.range(0, TAU), spin: random.range(-1, 1), rise: random.range(0.4, 2) };
    });
  }

  scatterDust(random) {
    const { count, reach, deep, size, rate, colors } = GAP_SHOT.dust;
    return Array.from({ length: count }, (_, index) => {
      const side = index % 2 ? 1 : -1;
      return { side, y: random.range(-reach, reach), z: random.range(...deep), size: random.range(...size), rate: random.range(...rate), phase: random.next(), color: random.next() < 0.3 ? colors[2] : colors[side < 0 ? 0 : 1], drift: random.range(-0.5, 0.5) };
    });
  }

  local(time) {
    const { from, rate } = GAP_SHOT.slow;
    return time < from ? time : from + (time - from) * rate;
  }

  eye(time) {
    const { eye } = GAP_SHOT;
    const shake = Track.at(eye.shake, time) * 0.13;
    const jolt = (rate, seed) => Jolt.at(time, rate, seed, shake);
    const at = Vec.add(Track.at(eye.at, time), [jolt(31, 1), jolt(27, 2), 0]);
    return this.see({ at, look: Track.at(eye.look, time), roll: Track.at(eye.roll, time) + jolt(19, 5) * 3, fov: Track.at(eye.fov, time) });
  }

  see(eye) {
    const { width, height } = this.stage.canvas;
    return new Eye(eye, width, height);
  }

  heroSpot(time) {
    const { at, sway } = GAP_SHOT.hero;
    return Vec.add(at, [Math.sin(time * 1.3) * sway, Math.sin(time * 1.9) * sway, 0]);
  }

  heroHeart(time) {
    return Vec.add(this.heroSpot(time), [0, 0.6, 0]);
  }

  settings(time) {
    const shot = GAP_SHOT;
    const at = (name) => Track.at(shot[name], time);
    const gap = at('gap');
    const { radius } = shot;
    return {
      gap,
      uWorldA: [-radius - gap, 0, 0, radius],
      uWorldB: [radius + gap, 0, 0, radius],
      uZenAt: shot.zen,
      uZenPower: shot.zenPower,
      uSunAt: shot.sun,
      uSunTint: shot.tint,
      uHeld: 0,
      uHeldColor: [1, 1, 1],
      uHurt: at('hurt'),
      uHot: at('hot'),
      uSeam: at('seam'),
      uLamps: at('lamps'),
      uFire: shot.fire,
      uNebula: 1,
      uZoomMap: 1,
      uBolt: at('bolt'),
      uBeams: at('beams'),
      uStrike: this.local(time) * shot.strikes,
    };
  }

  light() {
    const { light } = GAP_SHOT;
    const { eye } = this.stage;
    return { uEye: eye.at, uMatrix: eye.matrix, uKey: Vec.unit(light.toward), uKeyColor: light.key, uBack: Vec.unit(light.from), uBackColor: light.back, uFill: light.fill, uRim: light.rim, uPoint: 0, uHaze: 0, uFlat: 0 };
  }

  render(time, { eye = this.eye(time), change = {}, guard = Track.smooth(time, 13.7, 14.3), lens = {}, bare = false, slab = true, alone = false } = {}) {
    const { stage } = this;
    const local = this.local(time);
    const settings = { ...this.settings(time), ...change };
    stage.begin(eye, local);
    stage.backdrop('gap', settings);
    const light = this.light();
    this.renderStones(local, settings.gap, light);
    if (slab && !alone) this.renderSlab(time);
    if (!alone) stage.hero.ready({ at: this.heroSpot(time), scale: GAP_SHOT.hero.scale, time: local, wind: GAP_SHOT.hero.wind, guard, pitch: 0.1, ...change.pose }).render(stage.programs.solid, light);
    if (!bare) this.renderDust(local, settings.gap);
    return stage.finish({ uExposure: Track.at(GAP_SHOT.exposure, time), uGray: Track.at(GAP_SHOT.gray, time), ...lens });
  }

  renderStones(time, gap, light) {
    const { rocks, programs } = this.stage;
    const { stone, point, stoneRim } = GAP_SHOT.light;
    rocks.begin();
    for (const { share, fixed, y, z, room, size, axis, phase, spin, rise } of this.stones) {
      const x = fixed ?? share * (room + gap) * 0.96;
      rocks.add([x, y + (time - 12) * rise * 0.7, z], size, axis, phase + time * spin);
    }
    rocks.render(programs.solid, { ...light, uModel: Frame.of(), uCel: 0, uSkin: 0, uGrow: 0, uSplitAt: -9, uShine: [0, 0, 0], uBase: stone, uBaseB: stone, uRim: stoneRim, uPoint: point });
  }

  renderSlab(time) {
    const { programs, field, eye } = this.stage;
    const { light, hero } = GAP_SHOT;
    const spot = this.heroSpot(time);
    programs.plate.use({ ...eye.uniforms, uShift: [...spot, hero.scale], uSpace: 1, uPull: 0, uKey: Vec.unit(light.from), uKeyColor: Vec.scale(light.back, 1.4), uFill: [0.1, 0.08, 0.17], uLit: 0, uRed: 0, uDawn: 0, uZen: [0, 0, -400, 40], uZenGlow: 1 });
    field.slab.draw();
  }

  renderDust(time, gap) {
    const { streaks, canvas, programs, eye } = this.stage;
    const strength = 0.5 + 1.2 * Track.smooth(time, 11, 13.6);
    streaks.begin();
    for (const { side, y, z, size, rate, phase, color, drift } of this.dust) {
      const life = (time * rate + phase) % 1;
      const wall = GapShot.room(y, z) + gap;
      const x = side * wall * (1 - life ** 1.7);
      const from = [x, y * (1 - life * 0.3) + drift * life * 9, z - life * life * 14];
      const to = Vec.add(from, [-side * (0.3 + life * 2.4), drift * 0.5, -life * 0.9]);
      streaks.add(from, to, size * 0.7, Vec.scale(color, Math.sin(life * Math.PI) * strength), 0.8, size * 0.2);
    }
    streaks.render(canvas, programs.streak, eye);
  }
}
