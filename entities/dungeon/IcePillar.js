import { DUNGEON_BOSSES } from '../../data/dungeonBosses.js';

export class IcePillar {
  constructor(centerX, centerY) {
    const { size } = IcePillar.settings;
    Object.assign(this, { x: centerX - size / 2, y: centerY - size / 2, width: size, height: size, age: 0 });
  }

  static get settings() {
    return DUNGEON_BOSSES.terence.pillars;
  }

  get center() {
    return { x: this.x + this.width / 2, y: this.y + this.height / 2 };
  }

  shelter(from) {
    const { shelter } = IcePillar.settings;
    const { x, y } = this.center;
    const toCenter = Math.atan2(y - from.y, x - from.x);
    const corners = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([right, down]) => ({ x: this.x + right * this.width, y: this.y + down * this.height }));
    const turned = corners.map((corner) => {
      const angle = Math.atan2(corner.y - from.y, corner.x - from.x) - toCenter;
      return { ...corner, turn: Math.atan2(Math.sin(angle), Math.cos(angle)) };
    }).sort((a, b) => a.turn - b.turn);
    const edges = [turned[0], turned.at(-1)];
    const far = edges.map((corner) => {
      const angle = Math.atan2(corner.y - from.y, corner.x - from.x);
      return { x: corner.x + Math.cos(angle) * shelter, y: corner.y + Math.sin(angle) * shelter };
    });
    return [edges[0], far[0], far[1], edges[1]];
  }

  labelPoint(from) {
    const { shelter } = IcePillar.settings;
    const { x, y } = this.center;
    const angle = Math.atan2(y - from.y, x - from.x);
    const reach = this.width / 2 + shelter * 0.55;
    return { x: x + Math.cos(angle) * reach, y: y + Math.sin(angle) * reach };
  }

  render(ctx) {
    const { rise, body, top, edge } = IcePillar.settings;
    const grown = Math.min(1, this.age / rise);
    const { width } = this;
    const lift = 46 * grown;
    ctx.save();
    ctx.translate(this.x + width / 2, this.y + this.height);
    ctx.fillStyle = 'rgba(16, 40, 66, 0.3)';
    ctx.beginPath();
    ctx.ellipse(6, -6, width * 0.66, width * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.scale(1, grown);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = edge;
    ctx.lineWidth = 4;
    const half = width / 2;
    const shape = [[-half, 0], [-half * 1.02, -width * 0.7], [-half * 0.45, -width - lift * 0.5], [half * 0.1, -width - lift], [half * 0.62, -width - lift * 0.35], [half, -width * 0.62], [half, 0]];
    ctx.fillStyle = body;
    ctx.beginPath();
    shape.forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = top;
    ctx.beginPath();
    [[-half * 0.45, -width - lift * 0.5], [half * 0.1, -width - lift], [half * 0.16, -width * 0.55], [-half * 0.3, -width * 0.3]].forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    ctx.moveTo(half * 0.16, -width * 0.55);
    ctx.lineTo(half * 0.62, -width - lift * 0.35);
    ctx.moveTo(half * 0.16, -width * 0.55);
    ctx.lineTo(half * 0.3, 0);
    ctx.stroke();
    ctx.restore();
  }
}
