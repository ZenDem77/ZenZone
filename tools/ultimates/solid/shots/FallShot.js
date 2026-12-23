import { SeededRandom } from '../../../../render/SeededRandom.js';
import { FALL_SHOT } from '../../data/fallShot.js';
import { Jolt } from '../../../../cinematics/worldEnd/Jolt.js';
import { Track } from '../../../../cinematics/worldEnd/Track.js';
import { Eye } from '../gl/Eye.js';
import { Frame } from '../gl/Frame.js';
import { Vec } from '../gl/Vec.js';

const TAU = Math.PI * 2;
const DEGREES = Math.PI / 180;

export class FallShot {
  constructor(stage, touch, heldColor) {
    this.stage = stage;
    this.touch = touch;
    this.heldColor = heldColor;
    const random = new SeededRandom(FALL_SHOT.seed);
    this.stones = this.scatter(random);
    this.lines = this.drawLines(random);
  }

  scatter(random) {
    const { count, near, spread, deep, size, burning } = FALL_SHOT.rocks;
    return Array.from({ length: count }, (_, index) => {
      const angle = random.range(0, TAU);
      const reach = near * (index < burning ? 2.4 : 1) + spread * random.next() ** 1.3;
      return { side: Math.cos(angle) * reach, up: Math.sin(angle) * reach, along: random.range(-deep, deep * 0.35), size: random.range(...size) * (index < burning ? 1.5 : 1), axis: [random.range(-1, 1), random.range(-1, 1), random.range(-1, 1)], phase: random.range(0, TAU), spin: random.range(-3, 3), burning: index < burning, drift: random.range(-1.5, 1.5) };
    });
  }

  drawLines(random) {
    const { count, spread, size } = FALL_SHOT.lines;
    return Array.from({ length: count }, () => {
      const angle = random.range(0, TAU);
      const reach = 1.8 + spread * random.next();
      return { side: Math.cos(angle) * reach, up: Math.sin(angle) * reach, phase: random.next(), size: random.range(...size), long: random.range(1.5, 6), ember: random.next() < 0.3 };
    });
  }

  see(eye) {
    const { width, height } = this.stage.canvas;
    return new Eye(eye, width, height);
  }

  static axes(direction) {
    const along = Vec.unit(direction);
    const side = Vec.unit(Vec.cross(along, Math.abs(along[1]) > 0.95 ? [0, 0, 1] : [0, 1, 0]));
    return { along, side, up: Vec.cross(side, along) };
  }

  render(time, held) {
    return time < FALL_SHOT.flip ? this.renderAway(time, held) : this.renderDown(time, held);
  }

  renderAway(time, held) {
    const { away } = FALL_SHOT;
    const axes = FallShot.axes(away.toward);
    const spot = Vec.scale(axes.along, Track.at(away.far, time));
    const at = (name) => Track.at(away.eye[name], time);
    const place = Vec.add(Vec.add(Vec.add(spot, axes.along, at('ahead')), axes.side, at('side')), axes.up, at('up'));
    const eye = this.see({ at: place, look: Vec.add(spot, axes.along, -away.eye.back), roll: at('roll'), fov: away.eye.fov });
    const tumble = time - 18.8;
    return this.touch.render(time, {
      eye,
      held,
      change: { uShellPower: 0, uSheet: held ? 0 : away.sheet, uSlit: held ? 60 : 38 + tumble * 16, uZenPower: 0 },
      lens: { ...this.lens(time, eye, spot), uExposure: away.exposure, uGray: 0 },
      before: () => this.renderFaller(time, { spot, axes, scale: away.scale, pose: { facing: { forward: axes.along, up: Vec.turn(axes.up, axes.along, away.spin[0] + tumble * away.spin[1]) } }, held }),
    });
  }

  lens(time, eye, spot) {
    const { x, y } = eye.project(spot);
    return { uRush: Track.at(FALL_SHOT.rush, time), uCenter: [x / eye.width, 1 - y / eye.height] };
  }

  downEye(time) {
    const { eye } = FALL_SHOT.down;
    const at = (name) => Track.at(eye[name], time);
    const shake = at('shake');
    const jolt = (rate, seed) => Jolt.at(time, rate, seed, shake * 0.5);
    const spot = at('at');
    const [, down, back] = Vec.sub(at('look'), spot);
    return this.see({ at: spot, pitch: Math.atan2(down, -back) / DEGREES + jolt(37, 1), yaw: at('yaw') + jolt(33, 3), roll: at('roll') + jolt(29, 5), fov: at('fov') });
  }

  renderDown(time, held) {
    const { down } = FALL_SHOT;
    const { stage } = this;
    const { programs, field } = stage;
    const at = (name) => Track.at(down[name], time);
    const eye = this.downEye(time);
    stage.begin(eye, time);
    const pull = at('plates');
    const settings = { uZen: [0, -900, 0, 0.001], uZenGlow: 1, uShade: 0, uLit: at('lit'), uTear: 0, uGrip: 0, uDawn: 0, uRed: at('red') * (held ? 0.25 : 1), uHole: 1, uBurn: 0, uLamps: 0, uAfter: at('after'), uWorldA: [0, 5000, 0, 1], uWorldB: [0, 5000, 0, 1], uPull: pull };
    stage.backdrop('night', settings);
    programs.plate.use({ ...eye.uniforms, ...settings, uShift: [0, 0, 0, 1], uSpace: 0, uKey: [0, 1, 0], uKeyColor: [0, 0, 0], uFill: [0, 0, 0] });
    field.ground.draw();
    const share = Track.ramp(time, FALL_SHOT.flip, 21.44) ** 1.6;
    const from = Vec.add(Vec.add(eye.at, eye.forward, Track.at(down.hero.ahead, time)), eye.up, Track.at(down.hero.low, time));
    const spot = Vec.mix(from, [0, 0, 0], share * share);
    const land = Track.smooth(time, 21.05, 21.4);
    const axes = FallShot.axes(Vec.sub([0, 0, 0], Vec.add(spot, [0, 0.01, 0])));
    const lean = (land * Math.PI) / 2;
    const spin = (time - FALL_SHOT.flip) * down.spin * (1 - land);
    const facing = { forward: Vec.unit(Vec.mix(axes.along, [0, 0, -1], Math.sin(lean))), up: Vec.turn(Vec.mix([0, 0, -1], [0, 1, 0], Math.sin(lean)), axes.along, spin) };
    this.renderFaller(time, { spot, axes, scale: Track.at(down.hero.scale, time), pose: { facing, rise: 1 - land }, held, flat: 1 - at('lit') });
    return stage.finish({ ...this.lens(time, eye, spot), uExposure: down.exposure, uPlain: at('plain') });
  }

  renderFaller(time, { spot, axes, scale, pose, held, flat = 0 }) {
    const { stage } = this;
    const { hero, programs, canvas, streaks, eye } = stage;
    const { light, wake } = FALL_SHOT;
    const key = held ? Vec.scale(this.heldColor, 2.6) : light.key;
    const shine = { uEye: eye.at, uMatrix: eye.matrix, uKey: Vec.scale(axes.along, -1), uKeyColor: key, uBack: axes.along, uBackColor: light.back, uFill: light.fill, uRim: light.rim, uPoint: 0, uHaze: 0, uFlat: flat };
    hero.ready({ at: Vec.add(spot, [0, -0.9 * scale, 0]), scale, time, wind: 1.6, guard: held ? 0 : 0.35, ...pose }).render(programs.solid, shine);
    this.renderStones(time, spot, axes, shine, held);
    streaks.begin();
    this.addLines(time, spot, axes, held);
    streaks.render(canvas, programs.streak, eye);
    const power = Track.at(wake.power, time) * (held ? wake.held : 1) * (1 - flat);
    const colors = held ? { hot: Vec.scale(this.heldColor, 2.6), cold: Vec.scale(this.heldColor, 0.9) } : { hot: wake.hot, cold: wake.cold };
    const along = Vec.scale(axes.along, -1);
    stage.wake.render(stage, { head: spot, along, power, ...colors, shells: wake.shells.map(([radius, spread, length, share]) => [radius * scale, spread, length * scale, share]) });
    if (held) return;
    this.burning.forEach(({ at, size }) => stage.wake.render(stage, { head: at, along, power: power * 0.8, ...colors, shells: [[size * 1.3, 1.5, size * 9, 0.9], [size * 1.7, 2.2, size * 14, 0.4]] }));
  }

  renderStones(time, spot, { along, side, up }, light, held) {
    const { rocks, programs } = this.stage;
    const { stone } = FALL_SHOT.light;
    rocks.begin();
    this.burning = [];
    for (const rock of this.stones) {
      const slide = rock.along + (time - 19.8) * rock.drift;
      const at = Vec.add(Vec.add(Vec.add(spot, side, rock.side), up, rock.up), along, slide);
      rocks.add(at, rock.size, rock.axis, rock.phase + time * rock.spin);
      if (rock.burning) this.burning.push({ at, size: rock.size });
    }
    rocks.render(programs.solid, { ...light, uModel: Frame.of(), uCel: 0, uSkin: 0, uGrow: 0, uSplitAt: -9, uShine: [0, 0, 0], uBase: stone, uBaseB: stone, uRim: held ? 0.2 : 0.5 });
  }

  addLines(time, spot, { along, side, up }, held) {
    const { deep, speed, color, ember } = FALL_SHOT.lines;
    const { streaks } = this.stage;
    const pace = held ? 0.4 : 1;
    for (const line of this.lines) {
      const life = (time * pace * (speed / deep) + line.phase) % 1;
      const at = Vec.add(Vec.add(Vec.add(spot, side, line.side), up, line.up), along, deep * (0.5 - life));
      const glow = Math.sin(life * Math.PI) * 0.9;
      const tint = held ? this.heldColor : line.ember ? ember : color;
      streaks.add(at, Vec.add(at, along, -line.long * pace), line.size, Vec.scale(tint, glow), 0.9, line.size * 0.3);
    }
  }
}
