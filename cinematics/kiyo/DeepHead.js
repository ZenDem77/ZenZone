import { CONFIG } from '../../data/config.js';
import { KIYO_BODY } from '../../data/kiyo/body.js';
import { DEEP } from '../../data/kiyo/deep.js';
import { GlowDisc } from '../../effects/GlowDisc.js';

const { colors } = KIYO_BODY;
const { head } = DEEP.flat;
const SIDES = [-1, 1];

export class DeepHead {
  constructor(ctx, view, pose, mirrored = false) {
    Object.assign(this, { ctx, view, pose, mirrored });
  }

  static isUnder({ level }) {
    return level >= head.dome.low + head.dome.tall;
  }

  static draw(ctx, view, pose, mirrored) {
    const drawn = new DeepHead(ctx, view, pose, mirrored);
    const { shores } = head;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (!DeepHead.isUnder(view)) drawn.above(drawn.collar(), () => drawn.crown());
    if (view.level < 0.2) {
      for (const side of SIDES) {
        drawn.above(shores.side.map(([x, z]) => [x * side, z]), () => {
          drawn.cheek(side);
          drawn.eye(side);
          drawn.brow(side);
        });
      }
    }
    if (view.level < 0.1) drawn.above([...shores.nose.map(([x, z]) => [-x, z]), ...[...shores.nose].reverse()], () => drawn.snout());
    ctx.restore();
  }

  collar() {
    const { wide, low, tall } = head.dome;
    const { level } = this.view;
    const share = level < low ? 1 + (low - level) * head.flare : Math.sqrt(Math.max(0, 1 - ((level - low) / tall) ** 2));
    return Array.from({ length: 17 }, (_, index) => {
      const turn = Math.PI * (1 - index / 16);
      return [Math.cos(turn) * wide * share, Math.sin(turn) * 0.98 * Math.min(1, share) - 0.46];
    });
  }

  above(contour, draw) {
    const { ctx, view, mirrored } = this;
    const spots = contour.map((point) => view.afloat(point));
    const end = mirrored ? CONFIG.canvas.height : 0;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(spots[0].x, end);
    spots.forEach(({ x, y }) => ctx.lineTo(x, y));
    ctx.lineTo(spots.at(-1).x, end);
    ctx.closePath();
    ctx.clip();
    draw();
    ctx.restore();
    if (!mirrored) this.line(spots, colors.gleam, 1.8, 0.3 + 0.3 * this.pose.wave);
  }

  at([x, y, z], side = 1) {
    return this.view.spot([x * side, y, z], this.mirrored);
  }

  path(spots) {
    const { ctx } = this;
    const middle = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
    const start = middle(spots.at(-1), spots[0]);
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    spots.forEach((spot, index) => {
      const next = middle(spot, spots[(index + 1) % spots.length]);
      ctx.quadraticCurveTo(spot.x, spot.y, next.x, next.y);
    });
    ctx.closePath();
  }

  both(points) {
    return [...points.map((point) => this.at(point)), ...points.map((point) => this.at(point, -1)).reverse()];
  }

  shade(high, low, from, to) {
    const { ctx } = this;
    const shade = ctx.createLinearGradient(from.x, from.y, to.x, to.y);
    shade.addColorStop(0, high);
    shade.addColorStop(1, low);
    return shade;
  }

  line(spots, color, width, opacity) {
    const { ctx } = this;
    ctx.save();
    ctx.globalAlpha *= opacity;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(spots[0].x, spots[0].y);
    spots.slice(1, -1).forEach(({ x, y }, index) => ctx.quadraticCurveTo(x, y, (x + spots[index + 2].x) / 2, (y + spots[index + 2].y) / 2));
    ctx.lineTo(spots.at(-1).x, spots.at(-1).y);
    ctx.stroke();
    ctx.restore();
  }

  hide(around, z) {
    const { wide, tall, low } = head.dome;
    const round = Math.sqrt(Math.max(0, 1 - ((z + 0.46) / 0.98) ** 2));
    return [Math.sin(around) * wide * round, low + Math.cos(around) * tall * round, z];
  }

  crown() {
    const { ctx } = this;
    const [left, right] = [this.at(head.crown[3], -1), this.at(head.crown[4])];
    this.path(this.both(head.crown));
    ctx.fillStyle = this.shade(colors.scale, colors.base, left, right);
    ctx.fill();
    ctx.save();
    ctx.clip();
    const { rows, turns, steps } = head.scales;
    for (const lean of SIDES) {
      for (let row = -rows; row <= rows; row++) {
        const spots = Array.from({ length: steps }, (_, index) => {
          const share = index / (steps - 1);
          return this.at(this.hide(row / turns + lean * share * 1.5, 0.45 - share * 1.15));
        });
        this.line(spots, colors.edge, 1.3, 0.75);
        this.line(spots.map(({ x, y }) => ({ x: x - 0.9, y: y - 0.9 })), colors.rim, 0.8, row * lean < 2 ? 0.34 : 0.12);
      }
    }
    ctx.restore();
    this.line(head.crown.slice(0, 5).map((point) => this.at(point, -1)), colors.gleam, 1.8, 0.7);
    this.line(head.crown.slice(0, 5).map((point) => this.at(point)), colors.rim, 1.4, 0.45);
  }

  cheek(side) {
    const { ctx } = this;
    const { ember } = colors;
    this.path(head.cheek.map((point) => this.at(point, side)));
    ctx.fillStyle = this.shade(side < 0 ? colors.scale : colors.high, colors.base, this.at(head.cheek[0], side), this.at(head.cheek[4], side));
    ctx.fill();
    ctx.strokeStyle = side < 0 ? colors.rim : colors.scale;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.save();
    ctx.clip();
    const { x, y, scale } = this.at(head.pupil.at, side);
    GlowDisc.render(ctx, x, y, scale * 0.4, ember, 0.2 * this.pose.eyes);
    ctx.restore();
  }

  eye(side) {
    const { ctx, pose } = this;
    if (pose.eyes <= 0.02) return;
    const { x, y, scale } = this.at(head.pupil.at, side);
    this.path(head.eye.map((point) => this.at(point, side)));
    ctx.save();
    ctx.fillStyle = colors.slit;
    ctx.fill();
    ctx.clip();
    ctx.globalAlpha *= Math.min(1, pose.eyes);
    const iris = ctx.createRadialGradient(x, y, scale * 0.02, x, y, scale * 0.3);
    iris.addColorStop(0, colors.core);
    iris.addColorStop(0.3, colors.ember);
    iris.addColorStop(1, colors.iris);
    ctx.fillStyle = iris;
    ctx.fillRect(x - scale, y - scale, scale * 2, scale * 2);
    ctx.fillStyle = colors.slit;
    ctx.beginPath();
    ctx.ellipse(x, y, scale * 0.26 * pose.pupil, scale * head.pupil.tall, side * 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    GlowDisc.render(ctx, x, y, scale * 0.5, colors.ember, 0.16 * pose.eyes);
  }

  snout() {
    const { ctx } = this;
    const top = this.at(head.snout[0]);
    const tip = this.at(head.snout.at(-2));
    const outline = this.both(head.snout);
    this.path(outline);
    ctx.fillStyle = this.shade(colors.middle, colors.edge, top, { x: top.x, y: tip.y + 1 });
    ctx.fill();
    ctx.strokeStyle = colors.edge;
    ctx.lineWidth = 3;
    ctx.stroke();
    this.line(outline.slice(5, 11), colors.rim, 1.5, 0.75);
    this.line(outline.slice(0, 6), colors.scale, 1.3, 0.8);
    this.line(head.shine.map((point) => this.at(point)), colors.gleam, 2.2, 0.5);
    for (const side of SIDES) {
      const { x, y, scale } = this.at(head.nostril, side);
      ctx.fillStyle = colors.slit;
      ctx.beginPath();
      ctx.ellipse(x, y, scale * 0.06, scale * 0.022, side * -0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  brow(side) {
    const { ctx } = this;
    const ridge = [...head.brow.high, ...[...head.brow.low].reverse()].map((point) => this.at(point, side));
    this.path(ridge);
    ctx.fillStyle = this.shade(side < 0 ? colors.high : colors.middle, colors.base, ridge[1], ridge.at(-2));
    ctx.fill();
    this.line(head.brow.high.map((point) => this.at(point, side)), side < 0 ? colors.gleam : colors.rim, 2, 0.7);
    this.line(head.brow.low.map((point) => this.at(point, side)), colors.ember, 1.6, 0.55 * this.pose.eyes);
  }
}
