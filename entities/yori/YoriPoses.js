import { YORI_MOTION, YORI_POSES } from '../../data/yori/look.js';

const LEVEL = { lift: 0, lean: 0, squash: 1 };
const HELD = { straight: [0], moon: [0], anchor: [0], reach: [0], cut: [0], crossing: [0, 1] };

export class YoriPoses {
  static facing({ hands, open, raise = [0, 0], ...rest }, angle) {
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    return {
      ...LEVEL,
      ...rest,
      lean: (rest.lean ?? 0) * (cos < 0 ? -1 : 1),
      hands: hands.map(([along, across], index) => ({ x: along * cos - across * sin, y: along * sin + across * cos - raise[index] })),
      open,
    };
  }

  static held({ state, moveId, figure }) {
    const striking = figure.blow && !YoriPoses.throws(figure.blow.id) ? HELD[figure.blow.id] : null;
    return (state === 'windup' ? HELD[moveId] : striking) ?? [];
  }

  static throws(id) {
    return id !== 'reach' && id !== 'cut';
  }

  static at(boss, { blow }) {
    const { springs, caught, flinch, yank } = YORI_MOTION;
    const { angle, time, state, star } = boss;
    const facing = (pose, stiff) => ({ ...YoriPoses.facing(pose, angle), stiff });
    if (state === 'staggered') return boss.collapsed ? YoriPoses.kneel(boss) : facing(YORI_POSES.knocked, springs.stun);
    if (blow) return facing(YORI_POSES.blows[blow.id], springs.blow);
    if (star && star.stage !== 'growing') return facing(star.stage === 'flying' ? YORI_POSES.waiting : YORI_POSES.empty, springs.rest);
    if (boss.script?.name === 'star') return facing(YORI_POSES.signs.star, springs.sign);
    if (boss.surge) return YoriPoses.mending(boss);
    if (state === 'windup') return facing(YORI_POSES.signs[boss.moveId], springs.sign);
    const poised = boss.blades.find(({ stage }) => stage === 'poised');
    if (poised) return facing(YORI_POSES.signs[poised.moveId], springs.sign);
    if (time < boss.caughtAt + caught) return facing(YORI_POSES.caught, springs.catch);
    if (time < boss.brokenAt + flinch) return facing(boss.jerked ? YORI_POSES.jerked : YORI_POSES.flinch, springs.catch);
    if (time < boss.yankedAt + yank) return facing(YORI_POSES.yank, springs.blow);
    if (boss.rooted) return YoriPoses.waiting(boss);
    return YoriPoses.rest(boss);
  }

  static rest({ time, angle }) {
    const { rate, hand, body } = YORI_MOTION.breathe;
    const pose = YoriPoses.facing(YORI_POSES.rest, angle);
    return { ...pose, stiff: YORI_MOTION.springs.rest, squash: 1 + Math.sin(time * rate) * body, hands: pose.hands.map(({ x, y }, index) => ({ x, y: y + Math.sin(time * rate + index * 0.8) * hand })) };
  }

  static waiting(boss) {
    const [next] = boss.blades.filter(({ coming }) => coming).sort((one, other) => one.left - other.left);
    const pulling = next?.stage === 'tight';
    const pose = YoriPoses.facing(pulling ? YORI_POSES.pulling : YORI_POSES.waiting, boss.angle);
    if (pulling) {
      const back = Math.min(1, next.stageAge / next.tightFor);
      const shake = Math.sin(boss.time * 52) * 0.035 * back;
      pose.lean *= 1 + back;
      pose.hands = pose.hands.map(({ x, y }) => ({ x: x - Math.cos(boss.angle) * 0.35 * back + shake, y: y - Math.sin(boss.angle) * 0.35 * back }));
    } else if (next) {
      const { x, y } = next.path.at(next.path.length);
      pose.hands[0] = { x: (x - boss.x) / boss.radius, y: (y - boss.y) / boss.radius };
    }
    return { ...pose, stiff: YORI_MOTION.springs.sign };
  }

  static mending({ angle, surge, time }) {
    const pose = YoriPoses.facing(YORI_POSES.signs.surge, angle);
    const shake = Math.sin(time * 40) * 0.03 * surge.progress;
    return { ...pose, stiff: YORI_MOTION.springs.sign, hands: pose.hands.map(({ x, y }, index) => ({ x: x + (index ? 0 : shake), y })) };
  }

  static kneel({ time, stun }) {
    const { hands, open, search, gather, ...pose } = YORI_POSES.kneel;
    const seeking = stun?.trembling ? 0 : 1;
    return {
      ...LEVEL,
      ...pose,
      ...(seeking ? {} : gather),
      lean: Math.sin(time * search.rate * 0.5) * search.sway * seeking,
      hands: hands.map(([x, y], index) => ({ x: x + Math.sin(time * search.rate + index * 1.9) * search.reach * seeking, y: y + Math.cos(time * search.rate * 1.4 + index) * search.reach * 0.3 * seeking })),
      open,
      stiff: YORI_MOTION.springs.stun,
    };
  }
}
