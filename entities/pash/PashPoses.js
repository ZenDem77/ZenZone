import { PASH_MOTION, PASH_POSES } from '../../data/pash/look.js';

const LEVEL = { lift: 0, lean: 0, squash: 1 };

export class PashPoses {
  static facing({ hands, open, raise = 0, turn = 0, ...rest }, angle) {
    const [cos, sin] = [Math.cos(angle + turn), Math.sin(angle + turn)];
    return {
      ...LEVEL,
      ...rest,
      lean: (rest.lean ?? 0) * (Math.cos(angle) < 0 ? -1 : 1),
      hands: hands.map(([along, across], index) => ({ x: along * cos - across * sin, y: along * sin + across * cos - (raise > 0 && index === 0 ? 0 : raise) })),
      open,
    };
  }

  static upright({ hands, open, ...rest }) {
    return { ...LEVEL, ...rest, hands: hands.map(([x, y]) => ({ x, y })), open };
  }

  static at(boss, { blow = null, bow = 0 } = {}) {
    const { springs } = PASH_MOTION;
    if (bow > 0) return { ...PashPoses.bow(boss, bow), stiff: springs.bow };
    if (boss.state === 'staggered') return { ...PashPoses.down(boss), stiff: springs.stun };
    if (boss.storm?.live) return { ...PashPoses.storm(boss), stiff: springs.blow };
    if (blow && boss.time < blow.until) return { ...PashPoses.facing(PASH_POSES.blows[blow.id], boss.angle), stiff: springs.blow };
    if (boss.surge) return { ...PashPoses.breath(boss), stiff: springs.sign };
    if (boss.script?.name === 'storm') return { ...PashPoses.facing(PASH_POSES.signs.storm, boss.angle), stiff: springs.sign };
    if (boss.state === 'windup') return { ...PashPoses.facing(PASH_POSES.signs[boss.moveId], boss.angle), stiff: springs.sign };
    return { ...PashPoses.rest(boss), stiff: springs.rest };
  }

  static rest({ time, angle }) {
    const { rate, hand, body } = PASH_MOTION.breathe;
    const pose = PashPoses.facing(PASH_POSES.rest, angle);
    const breath = Math.sin(time * rate);
    return { ...pose, squash: 1 + breath * body, hands: pose.hands.map(({ x, y }, index) => ({ x, y: y + Math.sin(time * rate + index * 0.9) * hand })) };
  }

  static bow({ angle }, share) {
    const pose = PashPoses.upright(PASH_POSES.bow);
    const still = PashPoses.facing(PASH_POSES.still, angle);
    const mix = (from, to) => from + (to - from) * Math.min(1, share * 2);
    return { ...pose, lift: pose.lift * share, squash: 1 + (pose.squash - 1) * share, hands: pose.hands.map((hand, index) => ({ x: mix(still.hands[index].x, hand.x), y: mix(still.hands[index].y, hand.y) })) };
  }

  static storm({ time, angle }) {
    const { near, far, across, rate, lean, lift } = PASH_POSES.storm;
    const beat = Math.sin(time * rate);
    const along = (sign) => near + (far * (1 + sign * beat)) / 2;
    return PashPoses.facing({ hands: [[along(1), -across], [along(-1), across]], open: [0, 0], lean, lift }, angle);
  }

  static breath({ time, angle, surge }) {
    const { swell, shake, late, rate, high } = PASH_POSES.breath;
    const pose = PashPoses.facing(PASH_POSES.signs.surge, angle);
    const { progress } = surge;
    const tremor = progress > late ? Math.sin(time * rate) * shake : 0;
    return { ...pose, squash: pose.squash + swell * progress, lift: pose.lift + tremor, hands: pose.hands.map(({ x, y }) => ({ x: x + tremor, y: y - high * progress })) };
  }

  static down(boss) {
    if (boss.collapsed) return PashPoses.kneel(boss);
    if (boss.coughing) return PashPoses.cough(boss);
    return PashPoses.facing(PASH_POSES.knocked, boss.angle);
  }

  static kneel(boss) {
    const { rate, bounce, gather } = PASH_POSES.kneel;
    const pose = PashPoses.upright(PASH_POSES.kneel);
    if (boss.stun?.trembling) return { ...pose, ...gather };
    if (!boss.laughs) return pose;
    const beat = Math.abs(Math.sin(boss.time * rate * Math.PI));
    return { ...pose, lift: pose.lift - beat * bounce, squash: pose.squash + beat * bounce, hands: pose.hands.map(({ x, y }, index) => ({ x, y: y - (index ? beat * bounce * 1.6 : 0) })) };
  }

  static cough({ time, coughAt }) {
    const { jolt, beats } = PASH_POSES.cough;
    const pose = PashPoses.upright(PASH_POSES.cough);
    const hit = Math.max(0, ...beats.map((at) => (time - coughAt >= at ? 1 - (time - coughAt - at) / 0.22 : 0)));
    return { ...pose, lift: pose.lift + jolt * hit, squash: pose.squash - jolt * hit * 0.6 };
  }

  static echo({ time, angle }) {
    const pose = PashPoses.facing(PASH_POSES.echo, angle);
    return { ...pose, stiff: PASH_MOTION.springs.rest, squash: 1 + Math.sin(time * 1.1) * 0.02 };
  }
}
