import { KATANA_MOTION, KATANA_POSES } from '../../data/katana/motion.js';
import { Track } from '../../cinematics/worldEnd/Track.js';

const DEGREES = Math.PI / 180;
const ANGLES = new Set(['turn', 'look', 'blade']);
const POINTS = [['handX', 'handY'], ['leftX', 'leftY'], ['sayaX', 'sayaY'], ['leanX', 'leanY'], ['footLX', 'footLY'], ['footRX', 'footRY']];
const SPREAD = { lean: ['leanX', 'leanY'], hand: ['handX', 'handY'], left: ['leftX', 'leftY'], saya: ['sayaX', 'sayaY', 'sayaAngle'], feet: ['footLX', 'footLY', 'footRX', 'footRY'] };

export class KatanaPose {
  static flat(pose) {
    const flat = {};
    for (const [key, value] of Object.entries(pose)) {
      if (SPREAD[key]) SPREAD[key].forEach((name, index) => { flat[name] = name === 'sayaAngle' ? value[index] * DEGREES : value[index]; });
      else flat[key] = ANGLES.has(key) ? value * DEGREES : value;
    }
    return flat;
  }

  static named(id) {
    return KatanaPose.poses[id];
  }

  static action(id) {
    return KatanaPose.actions[id];
  }

  static compile({ keys, from, ...action }) {
    let pose = KatanaPose.named(from);
    return {
      ...action,
      keys: keys.map(([at, change, ease = 'smooth']) => {
        pose = { ...pose, ...KatanaPose.flat(change) };
        return { at, pose, ease };
      }),
    };
  }

  static mix(a, b, share) {
    const mixed = {};
    for (const key of Object.keys(b)) mixed[key] = a[key] + (b[key] - a[key]) * share;
    return mixed;
  }

  static near(angle, target) {
    return angle + Math.round((target - angle) / (Math.PI * 2)) * Math.PI * 2;
  }

  static toward(pose, target) {
    return { ...pose, blade: KatanaPose.near(pose.blade, target.blade), turn: KatanaPose.near(pose.turn, target.turn), sayaAngle: KatanaPose.near(pose.sayaAngle, target.sayaAngle) };
  }

  static rebase(pose, delta) {
    if (delta === 0) return pose;
    const cos = Math.cos(delta);
    const sin = Math.sin(delta);
    const turned = { ...pose, blade: pose.blade + delta, turn: pose.turn + delta, sayaAngle: pose.sayaAngle + delta };
    for (const [x, y] of POINTS) {
      turned[x] = pose[x] * cos - pose[y] * sin;
      turned[y] = pose[x] * sin + pose[y] * cos;
    }
    return turned;
  }

  static sample(action, time, start) {
    const { keys } = action;
    const index = keys.findIndex(({ at }) => at > time);
    if (index === -1) return keys.at(-1).pose;
    const next = keys[index];
    const last = index === 0 ? { at: 0, pose: KatanaPose.toward(start, next.pose), ease: 'rest' } : keys[index - 1];
    return KatanaPose.mix(last.pose, next.pose, Track.ease(last.ease, (time - last.at) / (next.at - last.at)));
  }
}

KatanaPose.poses = Object.fromEntries(Object.entries(KATANA_POSES).map(([id, pose]) => [id, KatanaPose.flat(pose)]));
KatanaPose.actions = Object.fromEntries(Object.entries(KATANA_MOTION).map(([id, action]) => [id, KatanaPose.compile(action)]));
