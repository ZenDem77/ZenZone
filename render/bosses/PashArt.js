import { CONFIG } from '../../data/config.js';
import { PASH_VIEW } from '../../data/pash/fight.js';
import { GlowDisc } from '../../effects/GlowDisc.js';

const TAU = Math.PI * 2;
const REST = [[0.75, -0.95], [0.75, 0.95]];
const POSES = {
  long: [[1.1, -0.75], [-0.85, 0.95]],
  mountain: [[-0.7, -1.2], [-0.95, 0.7]],
  twins: [[-0.55, -1.2], [-0.55, 1.2]],
  returning: [[1.25, -0.55], [0.1, 1.35]],
  door: [[0.98, 0.42], [0.98, -0.42]],
  palm: [[1.65, 0], [0.4, 1.15]],
  hands: [[0.15, -1.8], [0.15, 1.8]],
  step: [[1.05, -0.5], [-1.15, 0.45]],
  surge: [[0.7, -1.55], [0.7, 1.55]],
  storm: [[1.35, -0.45], [1.35, 0.45]],
};

export class PashArt {
  static under(ctx, { radius, kit }, { x, y }) {
    GlowDisc.render(ctx, x, y, radius * 2, kit.colors.glow, 0.4);
  }

  static hands(boss) {
    const pose = POSES[boss.state === 'busy' ? boss.script?.name : boss.state === 'windup' ? boss.moveId : null];
    if (!pose) return REST;
    if (boss.storm?.live) return REST.map((_, index) => [1.2 + 0.55 * Math.sin(boss.time * 38 + index * Math.PI), index ? 0.45 : -0.45]);
    const share = boss.state === 'busy' ? 1 : Math.min(1, (boss.time - boss.windupStartedAt) / 0.28);
    const eased = 1 - (1 - share) ** 3;
    return REST.map(([x, y], index) => [x + (pose[index][0] - x) * eased, y + (pose[index][1] - y) * eased]);
  }

  static over(ctx, boss, { x, y }) {
    const { radius, angle, time } = boss;
    const { robe, sash, beard } = PASH_VIEW.body;
    ctx.save();
    ctx.translate(x, y);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = boss.outlineColor;
    ctx.lineWidth = 3;
    ctx.fillStyle = robe;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.96, TAU * 0.08, TAU * 0.42);
    ctx.quadraticCurveTo(0, radius * 0.55, radius * 0.84, radius * 0.47);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = sash;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.8, TAU * 0.14, TAU * 0.36);
    ctx.stroke();
    PashArt.beard(ctx, radius, beard, Math.sin(time * 1.6) * radius * 0.07, boss.outlineColor);
    PashArt.topknot(ctx, radius, beard, boss.outlineColor);
    ctx.rotate(angle);
    PashArt.hands(boss).forEach(([along, across]) => PashArt.hand(ctx, along * radius, across * radius));
    ctx.restore();
  }

  static beard(ctx, radius, color, sway, edge) {
    ctx.fillStyle = color;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-radius * 0.42, radius * 0.38);
    ctx.quadraticCurveTo(-radius * 0.36, radius * 0.9, sway, radius * 1.3);
    ctx.quadraticCurveTo(radius * 0.36, radius * 0.9, radius * 0.42, radius * 0.38);
    ctx.quadraticCurveTo(0, radius * 0.66, -radius * 0.42, radius * 0.38);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  static topknot(ctx, radius, color, edge) {
    ctx.fillStyle = color;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, -radius * 1.1, radius * 0.2, radius * 0.28, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }

  static hand(ctx, x, y) {
    const { hand, skin } = PASH_VIEW.body;
    ctx.fillStyle = skin;
    ctx.strokeStyle = PASH_VIEW.fist.edge;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, hand, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = PASH_VIEW.fist.bandage;
    ctx.lineWidth = CONFIG.enemyView.outlineWidth;
    [-0.35, 0.2].forEach((share) => {
      ctx.beginPath();
      ctx.moveTo(x + hand * share, y - hand * 0.72);
      ctx.lineTo(x + hand * (share - 0.12), y + hand * 0.72);
      ctx.stroke();
    });
  }
}
