import { SeededRandom } from '../../../../render/SeededRandom.js';
import { LENS } from '../../../../data/worldEnd/lens.js';
import { TOUCH_SHOT } from '../../../../data/worldEnd/touchShot.js';
import { Track } from '../../Track.js';
import { Vec } from '../gl/Vec.js';
import { Stage } from '../Stage.js';

const TAU = Math.PI * 2;
const HEART = [0, 0, 0];

export class TouchShot {
  constructor(stage, heldColor) {
    this.stage = stage;
    this.heldColor = heldColor;
    const random = new SeededRandom(TOUCH_SHOT.seed);
    this.stones = this.scatter(random);
    this.sparks = this.scatterSparks(random);
  }

  scatter(random) {
    const { count, size, big, spread } = TOUCH_SHOT.rocks;
    return Array.from({ length: count }, () => ({ angle: random.range(0, TAU), reach: 1 + spread * random.next() ** 1.8, share: random.range(-1, 1), size: random.range(...size) * (random.next() < big ? 2.8 : 1), axis: [random.range(-1, 1), random.range(-1, 1), random.range(-1, 1)], phase: random.range(0, TAU), spin: random.range(-0.6, 0.6), late: random.next() }));
  }

  scatterSparks(random) {
    const { count, speed, size, rate } = TOUCH_SHOT.sparks;
    return Array.from({ length: count }, () => ({ angle: random.range(0, TAU), lean: random.range(-1, 1), speed: random.range(...speed), size: random.range(...size), rate: random.range(...rate), phase: random.next() }));
  }

  eye(time) {
    const { eye } = TOUCH_SHOT;
    const at = (name) => Track.at(eye[name], time);
    return this.stage.see({ at: at('at'), look: at('look'), roll: at('roll'), fov: at('fov') });
  }

  zenAt(eye, time) {
    const { right, up, size } = TOUCH_SHOT.zen;
    return [...Vec.unit(Vec.add(Vec.add(eye.forward, eye.right, right), eye.up, Track.at(up, time))), size];
  }

  settings(eye, time, held) {
    const shot = TOUCH_SHOT;
    const at = (name) => (Array.isArray(shot[name]) ? Track.at(shot[name], time) : shot[name]);
    const { radius, sheet } = shot;
    const gap = held ? Track.at(shot.held.gap, time) : at('gap');
    const light = held ? Track.at(shot.held.light, time) : 0;
    const uSlit = held ? Track.at(shot.held.bubble, time) : at('slit');
    return {
      uWorldA: [-radius - gap, 0, 0, radius],
      uWorldB: [radius + gap, 0, 0, radius],
      uZenAt: this.zenAt(eye, time),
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
      uSlit,
      uCore: held ? 0 : at('core'),
      uSheet: [uSlit, Track.at(sheet.reach, time), held ? 0 : Track.at(sheet.thick, time), Track.at(sheet.light, time)],
      uSheetAge: Math.max(0, time - sheet.from),
      uBubble: held ? Track.at(shot.held.bubble, time) : 0,
      uShell: at('shell'),
      uShellPower: held ? 0 : at('shellPower'),
    };
  }

  light(settings, held) {
    const { light } = TOUCH_SHOT;
    const color = held ? Vec.scale(this.heldColor, 2.4) : light.heart;
    return {
      uKey: Vec.unit(TOUCH_SHOT.sun.slice(0, 3)),
      uKeyColor: light.key,
      uAmbient: light.ambient,
      uBounce: light.ambient,
      uRimColor: light.rim,
      uHazeColor: [0, 0, 0],
      uHaze: 0,
      uFlat: 0,
      ...Stage.lamps({ at: HEART, power: light.power, color }),
    };
  }

  render(time, { eye = this.eye(time), held = false, change = {}, lens = {}, before = null, air = null, motion = () => this.stage.motion(this.eye(time - LENS.motion.shutter)) } = {}) {
    const { stage } = this;
    const { streaks, programs, canvas } = stage;
    const inked = lens.uInk > 0;
    const settings = { ...this.settings(eye, time, held), ...change };
    const light = this.light(settings, held);
    before?.ready();
    this.placeStones(time, settings, held);
    stage.shine(before?.toward ?? light.uKey, before?.heart ?? HEART, before ? 7 : 120, (uMatrix) => before?.cast(uMatrix));
    stage.begin(eye, time);
    stage.backdrop('touch', settings);
    const near = { ...eye.uniforms, ...light, ...stage.shading, uTime: time };
    stage.renderRocks(near, { uBase: TOUCH_SHOT.light.stone.dark, uBaseB: TOUCH_SHOT.light.stone.pale, uHeat: held ? 0 : TOUCH_SHOT.light.heat });
    before?.render();
    streaks.begin();
    if (!inked && !held) this.placeSparks(time, settings);
    before?.glow(streaks);
    streaks.render(canvas, programs.streak, eye);
    const shown = { uExposure: Track.at(TOUCH_SHOT.exposure, time), uGray: held ? 0 : Track.at(TOUCH_SHOT.gray, time), ...lens };
    if (inked) return stage.finish(shown);
    before?.puffs();
    const heart = eye.project(HEART);
    const { rays } = TOUCH_SHOT;
    return stage.finish(shown, {
      light: before?.light ?? light,
      air: air ?? (settings.uSheet[2] > 0 ? { name: 'airTouch', settings } : null),
      motion: motion(),
      rays: heart.depth > 0 ? { source: [heart.x / eye.width, 1 - heart.y / eye.height], reach: rays.reach, power: held ? 0.25 : Track.at(rays.power, time) } : null,
    });
  }

  placeStones(time, { uSlit }, held) {
    const { rocks } = this.stage;
    const { rocks: settings } = TOUCH_SHOT;
    const age = Math.max(0, time - 16);
    rocks.begin();
    if (!age) return;
    for (const { angle, reach, share, size, axis, phase, spin, late } of this.stones) {
      const grown = Track.smooth(age, late * 0.9, late * 0.9 + 0.6);
      if (grown <= 0) continue;
      const far = uSlit * (0.8 + (reach - 1) * (0.4 + age * 0.34)) + age * settings.rate * reach * 0.6;
      const lift = held ? 1.6 : 1;
      rocks.add([share * (0.8 + (far - uSlit) * 0.16) * lift, Math.cos(angle) * far, Math.sin(angle) * far], size * grown, axis, phase + time * spin);
    }
  }

  placeSparks(time, { uSlit }) {
    const { streaks } = this.stage;
    const { from, color, power, long } = TOUCH_SHOT.sparks;
    const strength = power * Track.smooth(time, from, from + 0.5);
    if (strength <= 0) return;
    for (const { angle, lean, speed, size, rate, phase } of this.sparks) {
      const life = ((time - from) * rate + phase) % 1;
      const born = (time - from) - life / rate;
      if (born < 0) continue;
      const age = life / rate;
      const way = Vec.unit([lean * 0.34, Math.cos(angle), Math.sin(angle)]);
      const at = (seconds) => Vec.scale(way, uSlit * 0.8 + speed * seconds ** 0.82);
      const heat = 1 - life;
      streaks.add(at(age), at(Math.max(0, age - long)), size, Vec.scale([color[0], color[1] * (0.35 + heat * 0.65), color[2] * heat], strength * heat * Math.min(1, life * 8)), 0.6, size * 0.15);
    }
  }
}
