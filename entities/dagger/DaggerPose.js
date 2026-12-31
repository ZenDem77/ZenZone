import { DAGGER_MOTION, DAGGER_POSES } from '../../data/dagger/motion.js';
import { Track } from '../../cinematics/worldEnd/Track.js';

const DEGREES = Math.PI / 180;
const TAU = Math.PI * 2;
const ANGLES = ['turn', 'rightBlade', 'leftBlade'];
const SPREAD = { lean: ['leanX', 'leanY'], right: ['rightX', 'rightY'], left: ['leftX', 'leftY'], chain: ['chainX', 'chainY'], feet: ['footLX', 'footLY', 'footRX', 'footRY'] };
const POINTS = [SPREAD.lean, SPREAD.right, SPREAD.left, SPREAD.chain, SPREAD.feet.slice(0, 2), SPREAD.feet.slice(2)];

export class DaggerPose {
  static flat(pose) {
    const flat = {};
    for (const [key, value] of Object.entries(pose)) {
      if (SPREAD[key]) SPREAD[key].forEach((name, index) => { flat[name] = value[index]; });
      else flat[key] = ANGLES.includes(key) ? value * DEGREES : value;
    }
    return flat;
  }

  static named(id) {
    return DaggerPose.poses[id];
  }

  static action(id) {
    return DaggerPose.actions[id];
  }

  static compile({ keys, from, ...action }) {
    let pose = DaggerPose.named(from);
    return { ...action, keys: keys.map(([at, change, ease = 'smooth']) => {
      pose = { ...pose, ...DaggerPose.flat(change) };
      return { at, pose, ease };
    }) };
  }

  static mix(a, b, share) {
    const mixed = {};
    for (const key of Object.keys(b)) mixed[key] = a[key] + (b[key] - a[key]) * share;
    return mixed;
  }

  static near(angle, target) {
    return angle + Math.round((target - angle) / TAU) * TAU;
  }

  static toward(pose, target) {
    const turned = { ...pose };
    for (const key of ANGLES) turned[key] = DaggerPose.near(pose[key], target[key]);
    return turned;
  }

  static rebase(pose, delta) {
    if (delta === 0) return pose;
    const cos = Math.cos(delta);
    const sin = Math.sin(delta);
    const turned = { ...pose };
    for (const key of ANGLES) turned[key] = pose[key] + delta;
    for (const [x, y] of POINTS) {
      turned[x] = pose[x] * cos - pose[y] * sin;
      turned[y] = pose[x] * sin + pose[y] * cos;
    }
    return turned;
  }

  static sample({ keys }, time, start) {
    const index = keys.findIndex(({ at }) => at > time);
    if (index === -1) return keys.at(-1).pose;
    const next = keys[index];
    const last = index === 0 ? { at: 0, pose: DaggerPose.toward(start, next.pose), ease: 'rest' } : keys[index - 1];
    return DaggerPose.mix(last.pose, next.pose, Track.ease(last.ease, (time - last.at) / (next.at - last.at)));
  }

  static at(id, time = null) {
    const action = DaggerPose.action(id);
    return DaggerPose.sample(action, time ?? action.hit ?? 0, action.keys[0].pose);
  }
}

DaggerPose.poses = Object.fromEntries(Object.entries(DAGGER_POSES).map(([id, pose]) => [id, DaggerPose.flat(pose)]));
DaggerPose.actions = Object.fromEntries(Object.entries(DAGGER_MOTION).map(([id, action]) => [id, DaggerPose.compile(action)]));
