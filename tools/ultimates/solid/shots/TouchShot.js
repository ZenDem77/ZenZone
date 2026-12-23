import { SeededRandom } from '../../../../render/SeededRandom.js';
import { TOUCH_SHOT } from '../../data/touchShot.js';
import { Track } from '../../../../cinematics/worldEnd/Track.js';
import { Eye } from '../gl/Eye.js';
import { Frame } from '../gl/Frame.js';
import { Vec } from '../gl/Vec.js';

const TAU = Math.PI * 2;

export class TouchShot {
  constructor(stage, heldColor) {
    this.stage = stage;
    this.heldColor = heldColor;
    this.stones = this.scatter(new SeededRandom(TOUCH_SHOT.seed));
  }

  scatter(random) {
    const { count, size, big, spread } = TOUCH_SHOT.rocks;
    return Array.from({ length: count }, () => ({ angle: random.range(0, TAU), reach: 1 + spread * random.next() ** 1.8, share: random.range(-1, 1), size: random.range(...size) * (random.next() < big ? 2.8 : 1), axis: [random.range(-1, 1), random.range(-1, 1), random.range(-1, 1)], phase: random.range(0, TAU), spin: random.range(-0.6, 0.6), late: random.next() }));
  }

  see(eye) {
    const { width, height } = this.stage.canvas;
    return new Eye(eye, width, height);
  }

  eye(time) {
    const { eye } = TOUCH_SHOT;
    return this.see({ at: Track.at(eye.at, time), look: Track.at(eye.look, time), roll: Track.at(eye.roll, time), fov: Track.at(eye.fov, time) });
  }

  zenAt(time) {
    const { right, up, size } = TOUCH_SHOT.zen;
    const { eye } = this.stage;
    return [...Vec.unit(Vec.add(Vec.add(eye.forward, eye.right, right), eye.up, Track.at(up, time))), size];
  }

  settings(time, held) {
    const shot = TOUCH_SHOT;
    const at = (name) => (Array.isArray(shot[name]) ? Track.at(shot[name], time) : shot[name]);
    const { radius } = shot;
    const gap = held ? Track.at(shot.held.gap, time) : at('gap');
    const light = held ? Track.at(shot.held.light, time) : 0;
    return {
      uWorldA: [-radius - gap, 0, 0, radius],
      uWorldB: [radius + gap, 0, 0, radius],
      uZenAt: this.zenAt(time),
      uZenPower: at('zenPower'),
      uSunAt: shot.sun,
      uSunTint: shot.tint,
      uHeld: held ? 1 : 0,
      uHeldColor: Vec.scale(this.heldColor, Math.max(light, 0.001)),
      uHurt: held ? shot.held.hurt : at('hurt'),
      uHot: held ? 0.2 : at('hot'),
      uSeam: held ? 0 : at('seam'),
      uLamps: shot.lamps,
      uFire: shot.fire,
      uNebula: 1,
      uZoomMap: 0,
      uBlend: held ? 4 : at('blend'),
      uWave: held ? 0 : at('wave'),
      uRipple: at('ripple'),
      uSlit: held ? Track.at(shot.held.bubble, time) : at('slit'),
      uSheet: held ? 0 : at('sheet'),
      uBubble: held ? Track.at(shot.held.bubble, time) : 0,
      uShell: at('shell'),
      uShellPower: held ? 0 : at('shellPower'),
    };
  }

  render(time, { eye = this.eye(time), held = false, change = {}, lens = {}, before = null } = {}) {
    const { stage } = this;
    stage.begin(eye, time);
    const settings = { ...this.settings(time, held), ...change };
    stage.backdrop('touch', settings);
    this.renderStones(time, settings, held);
    before?.();
    return stage.finish({ uExposure: Track.at(TOUCH_SHOT.exposure, time), uGray: held ? 0 : Track.at(TOUCH_SHOT.gray, time), ...lens });
  }

  renderStones(time, { uSlit, uHeld }, held) {
    const { rocks, programs, eye } = this.stage;
    const { light, rocks: settings } = TOUCH_SHOT;
    const age = Math.max(0, time - 16);
    if (!age) return;
    rocks.begin();
    for (const { angle, reach, share, size, axis, phase, spin, late } of this.stones) {
      const grown = Track.smooth(age, late * 0.9, late * 0.9 + 0.6);
      if (grown <= 0) continue;
      const far = uSlit * (0.8 + (reach - 1) * (0.4 + age * 0.34)) + age * settings.rate * reach * 0.6;
      const lift = held ? 1.6 : 1;
      rocks.add([share * (0.8 + (far - uSlit) * 0.16) * lift, Math.cos(angle) * far, Math.sin(angle) * far], size * grown, axis, phase + time * spin);
    }
    rocks.render(programs.solid, { uEye: eye.at, uMatrix: eye.matrix, uKey: [0, 0, -1], uKeyColor: uHeld ? Vec.scale(this.heldColor, 2.4) : light.key, uBack: Vec.unit(light.from), uBackColor: light.back, uFill: light.fill, uRim: light.rim, uPoint: light.point, uModel: Frame.of(), uCel: 0, uSkin: 0, uFlat: 0, uGrow: 0, uSplitAt: -9, uShine: [0, 0, 0], uBase: light.stone, uBaseB: light.stone, uHaze: 0 });
  }
}
