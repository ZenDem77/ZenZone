import { GRIN_SCENE } from '../data/rescueScenes.js';
import { GlowDisc } from '../effects/GlowDisc.js';
import { Comfort } from '../systems/Comfort.js';
import { Easing } from './Easing.js';
import { RescueScene } from './RescueScene.js';

const TAU = Math.PI * 2;
const { drops: DROPS, eyes: EYES, mouth: MOUTH, burst: BURST, cut: CUT, halves: HALVES, spray: SPRAY, shiver: SHIVER, glow: GLOW, colors: COLORS } = GRIN_SCENE;

export class GrinScene extends RescueScene {
  constructor(world, guard) {
    super(world, guard, GRIN_SCENE);
    this.drops = this.sow(DROPS, (random, index) => ({ angle: ((index + random.next()) / DROPS.count) * TAU, far: random.range(...DROPS.far), late: random.next() * DROPS.late, size: random.range(...DROPS.size), bend: random.range(-0.7, 0.7) }));
    this.spray = this.sow(SPRAY, (random) => ({ along: random.range(-0.45, 0.45), angle: random.range(0, TAU), speed: random.range(...SPRAY.speed), size: random.range(...SPRAY.size) }));
    this.cues = [
      [0, () => world.sound('heartbeat')],
      [DROPS.at, () => world.sound('grinBlood')],
      [EYES.at, () => world.sound('grinOpen')],
      [BURST.at, () => world.sound('grinCut')],
      [BURST.at, () => this.burst()],
    ];
  }

  get filled() {
    return this.span(DROPS.at + 0.2, DROPS.late + DROPS.time);
  }

  renderPicture(ctx) {
    this.fill(ctx, GRIN_SCENE.dark, GRIN_SCENE.depth * this.shown);
    const { x, y } = this.body;
    GlowDisc.render(ctx, x, y, GLOW.radius * (0.4 + 0.6 * this.filled), COLORS.blood, GLOW.opacity * this.filled * this.shown);
    if (this.broken < 0) this.renderFace(ctx);
    else this.renderSplit(ctx);
    this.renderPlayer(ctx);
    this.renderDrops(ctx);
    if (this.broken >= 0) this.renderCut(ctx);
  }

  renderDrops(ctx) {
    const { x, y } = this.body;
    ctx.save();
    ctx.lineCap = 'round';
    for (const { angle, far, late, size, bend } of this.drops) {
      const share = this.span(DROPS.at + late, DROPS.time);
      if (share <= 0 || share >= 1) continue;
      const spot = (at) => {
        const gone = Easing.clamp01(at) ** 2.2;
        const turn = angle + bend * gone;
        return [x + Math.cos(turn) * far * (1 - gone), y + Math.sin(turn) * far * (1 - gone)];
      };
      ctx.globalAlpha = Math.min(1, share * 5);
      ctx.strokeStyle = size > 7 ? COLORS.blood : COLORS.bright;
      ctx.lineWidth = size;
      ctx.beginPath();
      ctx.moveTo(...spot(share));
      ctx.lineTo(...spot(share - DROPS.tail * 0.5));
      ctx.lineTo(...spot(share - DROPS.tail));
      ctx.stroke();
    }
    ctx.restore();
  }

  renderFace(ctx) {
    const shake = Easing.clamp01((this.time - MOUTH.at) / (BURST.at - MOUTH.at)) * SHIVER.size * Math.max(0.3, Comfort.shake);
    ctx.save();
    ctx.translate(this.middle + Math.sin(this.time * SHIVER.rate) * shake, Math.cos(this.time * SHIVER.rate * 1.3) * shake * 0.6);
    this.renderEyes(ctx);
    this.renderMouth(ctx, Easing.out(this.span(MOUTH.at, MOUTH.time)));
    ctx.restore();
  }

  renderEyes(ctx) {
    const open = Easing.out(this.span(EYES.at, EYES.time));
    if (open <= 0) return;
    [-1, 1].forEach((side, index) => {
      const size = EYES.size[index];
      ctx.save();
      ctx.translate(side * EYES.apart, EYES.y);
      ctx.rotate(side * 0.2);
      GlowDisc.render(ctx, 0, 0, size * 1.9, COLORS.bright, 0.45 * open);
      ctx.fillStyle = COLORS.white;
      ctx.beginPath();
      ctx.moveTo(-size, -size * 0.1);
      ctx.quadraticCurveTo(0, -size * 0.95 * open, size, -size * 0.1);
      ctx.quadraticCurveTo(0, size * 0.72 * open, -size, -size * 0.1);
      ctx.fill();
      ctx.fillStyle = COLORS.line;
      ctx.beginPath();
      ctx.arc(0, -size * 0.06, EYES.pupil * open * (index ? 0.7 : 1), 0, TAU);
      ctx.fill();
      ctx.restore();
    });
  }

  static edge(u, side) {
    const thick = MOUTH.thick * (1 - u * u) ** 0.7;
    return [u * MOUTH.wide, MOUTH.y - MOUTH.lift * u * u + thick * (side < 0 ? -0.36 : 0.64)];
  }

  renderMouth(ctx, open) {
    if (open <= 0) return;
    const steps = 28;
    const at = (index) => ((index / steps) * 2 - 1) * open;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let index = 0; index <= steps; index++) ctx.lineTo(...GrinScene.edge(at(index), -1));
    for (let index = steps; index >= 0; index--) ctx.lineTo(...GrinScene.edge(at(index), 1));
    ctx.closePath();
    const paint = ctx.createLinearGradient(0, MOUTH.y - MOUTH.lift, 0, MOUTH.y + MOUTH.thick * 0.7);
    paint.addColorStop(0, COLORS.shade);
    paint.addColorStop(0.55, COLORS.bone);
    paint.addColorStop(1, COLORS.shade);
    ctx.fillStyle = paint;
    ctx.shadowColor = COLORS.bright;
    ctx.shadowBlur = 26;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = COLORS.line;
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.clip();
    ctx.lineWidth = 5;
    ctx.beginPath();
    for (let index = 0; index <= MOUTH.teeth * 2; index++) {
      const u = (index / MOUTH.teeth - 1) * 0.98;
      const [x, y] = GrinScene.edge(u, -1);
      const [, low] = GrinScene.edge(u, 1);
      ctx.lineTo(x, (y + low) / 2 + (index % 2 ? 1 : -1) * MOUTH.bite * (1 - u * u));
    }
    ctx.stroke();
    ctx.restore();
  }

  static cutPoint(share) {
    const { from, to, bend } = CUT;
    const arc = Math.sin(share * Math.PI) * bend;
    return [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share + arc * 0.35];
  }

  renderSplit(ctx) {
    const share = Easing.clamp01(this.broken / HALVES.fade);
    if (share >= 1) return;
    const far = Easing.out(share);
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.globalAlpha *= 1 - share ** 2;
      ctx.translate(this.middle + side * HALVES.slide * far, CUT.y + side * HALVES.apart * far);
      ctx.rotate(side * HALVES.turn * far);
      ctx.beginPath();
      for (let index = 0; index <= 12; index++) ctx.lineTo(...GrinScene.cutPoint(index / 12));
      ctx.lineTo(900, side * 900);
      ctx.lineTo(-900, side * 900);
      ctx.closePath();
      ctx.clip();
      ctx.translate(0, -CUT.y);
      this.renderEyes(ctx);
      this.renderMouth(ctx, 1);
      ctx.restore();
    }
  }

  renderCut(ctx) {
    const { broken } = this;
    const left = 1 - Easing.clamp01(broken / CUT.time);
    ctx.save();
    ctx.translate(this.middle, CUT.y);
    if (left > 0) {
      for (const [color, wide] of [[COLORS.bright, 1], [COLORS.white, 0.5]]) {
        ctx.fillStyle = color;
        ctx.beginPath();
        for (const side of [-1, 1]) {
          for (let index = 0; index <= 16; index++) {
            const share = side < 0 ? index / 16 : 1 - index / 16;
            const [x, y] = GrinScene.cutPoint(share);
            ctx.lineTo(x, y + side * Math.sin(share * Math.PI) * CUT.wide * wide * left ** 1.4);
          }
        }
        ctx.fill();
      }
    }
    this.renderSpray(ctx);
    ctx.restore();
  }

  renderSpray(ctx) {
    const { broken } = this;
    const share = Easing.clamp01(broken / SPRAY.time);
    if (share >= 1) return;
    for (const { along, angle, speed, size } of this.spray) {
      const [x, y] = GrinScene.cutPoint(0.5 + along);
      const gone = SPRAY.time * Easing.out(share) * 0.5;
      ctx.globalAlpha = this.shown * (1 - share ** 2);
      ctx.fillStyle = size > 9 ? COLORS.blood : COLORS.bright;
      ctx.beginPath();
      ctx.arc(x + Math.cos(angle) * speed * gone, y + Math.sin(angle) * speed * gone + 0.5 * SPRAY.fall * broken ** 2, size * (1 - 0.6 * share), 0, TAU);
      ctx.fill();
    }
  }
}
