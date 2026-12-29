import { STONE_PALM } from '../../data/pash/palm.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { SeededRandom } from '../SeededRandom.js';

const TAU = Math.PI * 2;

export class PalmFingers {
  constructor() {
    const random = new SeededRandom(STONE_PALM.seed + 80);
    this.fingers = STONE_PALM.fingers.map((finger) => ({
      ...finger,
      phase: random.next() * TAU,
      scars: finger.reach.slice(1).map(() => Array.from({ length: 3 }, () => [random.range(0.15, 0.85), random.range(-0.35, 0.35), random.range(-0.9, 0.9), random.range(0.16, 0.34)])),
    }));
  }

  joints({ angle, width, reach, phase }, curl, time, eye) {
    const { heights, curled, lean, taper, curl: { sway, rate } } = STONE_PALM;
    const bent = curl + Math.sin(time * rate + phase) * sway;
    return reach.map((far, index) => {
      const away = far + curled[index] * bent;
      const at = { x: Math.cos(angle) * away, y: Math.sin(angle) * away };
      const high = heights[index] * lean;
      return { x: at.x + (at.x - eye.x) * high, y: at.y + (at.y - eye.y) * high, ground: at, size: (width / 2) * taper[index] * (1 + high) };
    });
  }

  render(ctx, { curl, time, eye, dust }) {
    this.fingers.forEach((finger) => {
      const joints = this.joints(finger, curl, time, eye);
      const tip = joints.at(-1);
      if (!finger.broken) GlowDisc.render(ctx, tip.ground.x, tip.ground.y, tip.size * 1.9, STONE_PALM.colors.ink, 0.5);
      joints.slice(1).forEach((to, index) => this.segment(ctx, finger, joints[index], to, index, finger.reach.length - 2));
      if (dust > 0) this.dust(ctx, tip, dust, finger.phase);
      if (finger.cloth) PalmFingers.cloth(ctx, joints[1], joints[2], time);
    });
  }

  segment(ctx, finger, from, to, index, last) {
    const { colors } = STONE_PALM;
    const turn = Math.atan2(to.y - from.y, to.x - from.x);
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    ctx.save();
    ctx.translate(from.x, from.y);
    ctx.rotate(turn);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = colors.ink;
    ctx.lineWidth = 12;
    if (index > 0) {
      PalmFingers.body(ctx, length, from.size, to.size, false);
      ctx.stroke();
    } else {
      PalmFingers.sides(ctx, length, from.size, to.size);
    }
    PalmFingers.body(ctx, length, from.size, to.size, finger.broken === true);
    const side = Math.cos(turn) >= 0 ? 1 : -1;
    const shade = ctx.createLinearGradient(0, -from.size * side, 0, from.size * side);
    shade.addColorStop(0, colors.light);
    shade.addColorStop(0.45, colors.stone);
    shade.addColorStop(1, colors.dark);
    ctx.fillStyle = shade;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = colors.side;
    ctx.lineWidth = 8;
    [0.02, 0.14].forEach((share) => {
      ctx.beginPath();
      ctx.moveTo(length * share, -from.size);
      ctx.quadraticCurveTo(length * share + 24, 0, length * share, from.size);
      ctx.stroke();
    });
    ctx.lineWidth = 4;
    finger.scars[index].forEach(([along, across, slant, long]) => {
      const x = length * along;
      const y = from.size * across;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(slant) * from.size * long, y + Math.sin(slant) * from.size * long);
      ctx.lineTo(x + Math.cos(slant + 0.6) * from.size * long * 1.7, y + Math.sin(slant + 0.6) * from.size * long * 1.7);
      ctx.stroke();
    });
    ctx.restore();
    if (finger.broken) PalmFingers.stump(ctx, length, to.size);
    else if (index === last) PalmFingers.nail(ctx, length, to.size);
    ctx.restore();
  }

  static sides(ctx, length, from, to) {
    ctx.beginPath();
    [-1, 1].forEach((side) => {
      ctx.moveTo(-from * 0.2, from * side);
      ctx.lineTo(length, to * side);
    });
    ctx.arc(length, 0, to, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
  }

  static body(ctx, length, from, to, broken) {
    ctx.beginPath();
    ctx.arc(0, 0, from, Math.PI / 2, Math.PI * 1.5);
    if (broken) [[1, -1], [1.12, -0.5], [0.96, -0.1], [1.1, 0.4], [0.94, 1]].forEach(([along, across]) => ctx.lineTo(length * along, to * across));
    else ctx.arc(length, 0, to, -Math.PI / 2, Math.PI / 2);
    ctx.closePath();
  }

  static nail(ctx, length, size) {
    const { colors } = STONE_PALM;
    ctx.beginPath();
    ctx.moveTo(length - size * 0.12, -size * 0.44);
    ctx.lineTo(length + size * 0.38, -size * 0.48);
    ctx.quadraticCurveTo(length + size * 1.02, 0, length + size * 0.38, size * 0.48);
    ctx.lineTo(length - size * 0.12, size * 0.44);
    ctx.quadraticCurveTo(length - size * 0.32, 0, length - size * 0.12, -size * 0.44);
    ctx.closePath();
    ctx.fillStyle = colors.light;
    ctx.strokeStyle = colors.side;
    ctx.lineWidth = 6;
    ctx.fill();
    ctx.stroke();
  }

  static stump(ctx, length, size) {
    const { colors } = STONE_PALM;
    ctx.beginPath();
    [[1, -1], [1.12, -0.5], [0.96, -0.1], [1.1, 0.4], [0.94, 1], [0.76, 0.8], [0.84, 0.3], [0.72, -0.1], [0.86, -0.6]].forEach(([along, across]) => ctx.lineTo(length * along, size * across));
    ctx.closePath();
    ctx.fillStyle = colors.broken;
    ctx.strokeStyle = colors.side;
    ctx.lineWidth = 4;
    ctx.fill();
    ctx.stroke();
  }

  dust(ctx, { x, y, size }, share, phase) {
    const { colors } = STONE_PALM;
    const gone = 1 - share;
    for (let index = 0; index < 6; index++) {
      const angle = phase + index * 1.05;
      const away = size * (0.5 + gone * 1.1);
      GlowDisc.render(ctx, x + Math.cos(angle) * away, y + Math.sin(angle) * away + gone * 50, size * (0.3 + gone * 0.45), colors.light, 0.42 * Math.sin(Math.PI * Math.min(1, gone * 1.1)));
    }
  }

  static cloth(ctx, from, to, time) {
    const { colors } = STONE_PALM;
    const turn = Math.atan2(to.y - from.y, to.x - from.x);
    ctx.save();
    ctx.translate(from.x, from.y);
    ctx.rotate(turn);
    ctx.lineCap = 'round';
    [[colors.ink, 32], [colors.cloth, 22]].forEach(([color, width]) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(4, -from.size);
      ctx.quadraticCurveTo(22, 0, 4, from.size);
      ctx.stroke();
    });
    ctx.restore();
    const knot = { x: from.x - Math.sin(turn) * from.size, y: from.y + Math.cos(turn) * from.size };
    [0, 1].forEach((tail) => {
      const points = Array.from({ length: 7 }, (_, index) => ({ x: knot.x + index * 21, y: knot.y + tail * 14 + index * (4 + tail * 5) + Math.sin(time * 3.2 - index * 0.75 + tail * 1.4) * index * 3.2 }));
      [[colors.ink, 5], [tail ? colors.clothDark : colors.cloth, 0]].forEach(([color, grow]) => {
        ctx.beginPath();
        points.forEach(({ x, y }, index) => ctx.lineTo(x, y - 9 - grow + index * 0.6));
        [...points].reverse().forEach(({ x, y }, index) => ctx.lineTo(x + (index === 0 ? grow : 0), y + 9 + grow - (6 - index) * 0.6));
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
      });
    });
  }
}
