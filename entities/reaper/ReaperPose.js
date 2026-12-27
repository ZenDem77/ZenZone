import { REAPER_MOTION, REAPER_POSES } from '../../data/reaper/motion.js';
import { Track } from '../../cinematics/worldEnd/Track.js';

const DEGREES = Math.PI / 180;
const TAU = Math.PI * 2;
const ANGLES = new Set(['turn', 'pole']);
const POINTS = [['gripX', 'gripY'], ['leftX', 'leftY'], ['leanX', 'leanY'], ['footLX', 'footLY'], ['footRX', 'footRY']];
const SPREAD = { lean: ['leanX', 'leanY'], grip: ['gripX', 'gripY'], left: ['leftX', 'leftY'], feet: ['footLX', 'footLY', 'footRX', 'footRY'] };

export class ReaperPose {
  static flat(pose) {
    const flat = {};
    for (const [key, value] of Object.entries(pose)) {
      if (SPREAD[key]) SPREAD[key].forEach((name, index) => { flat[name] = value[index]; });
      else flat[key] = ANGLES.has(key) ? value * DEGREES : value;
    }
    return flat;
  }

  static named(id) {
    return ReaperPose.poses[id];
  }

  static action(id) {
    return ReaperPose.actions[id];
  }

  static compile({ keys, from, ...action }) {
    let pose = ReaperPose.named(from);
    return { ...action, keys: keys.map(([at, change, ease = 'smooth']) => {
      pose = { ...pose, ...ReaperPose.flat(change) };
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
    return { ...pose, pole: ReaperPose.near(pose.pole, target.pole), turn: ReaperPose.near(pose.turn, target.turn) };
  }

  static rebase(pose, delta) {
    if (delta === 0) return pose;
    const cos = Math.cos(delta);
    const sin = Math.sin(delta);
    const turned = { ...pose, pole: pose.pole + delta, turn: pose.turn + delta };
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
    const last = index === 0 ? { at: 0, pose: ReaperPose.toward(start, next.pose), ease: 'rest' } : keys[index - 1];
    return ReaperPose.mix(last.pose, next.pose, Track.ease(last.ease, (time - last.at) / (next.at - last.at)));
  }

  static at(id, time = null) {
    const action = ReaperPose.action(id);
    return ReaperPose.sample(action, time ?? action.hit ?? 0, action.keys[0].pose);
  }
}

ReaperPose.poses = Object.fromEntries(Object.entries(REAPER_POSES).map(([id, pose]) => [id, ReaperPose.flat(pose)]));
ReaperPose.actions = Object.fromEntries(Object.entries(REAPER_MOTION).map(([id, action]) => [id, ReaperPose.compile(action)]));
