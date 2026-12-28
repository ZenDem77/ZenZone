import { KIYO_FEEL } from '../../data/kiyo/feel.js';
import { LakeArt } from './LakeArt.js';

const TAU = Math.PI * 2;
const { wood, dark, light, wet, ring, sunk, bob } = KIYO_FEEL.snags;
const BRANCHES = [[0.34, -0.85, 0.3], [0.5, 0.75, 0.36], [0.66, -0.7, 0.26], [0.8, 0.6, 0.17]];

export class SnagArt {
  static render(ctx, snag, time, rough) {
    const { x, y, look, angle, down } = snag;
    const { tall, width, lean } = look;
    const float = down === 1 ? Math.sin(time * 1.7 + look.angle * 4) * bob * (1 + rough) : 0;
    ctx.save();
    ctx.translate(x, y + float);
    SnagArt.water(ctx, width, time, rough);
    ctx.lineCap = 'round';
    ctx.save();
    ctx.globalAlpha *= 0.3;
    ctx.translate(5 * down, 8 * down);
    ctx.rotate(down === 1 ? angle : 0.5 + (look.way - 0.5) * down);
    ctx.fillStyle = dark;
    ctx.scale(down === 1 ? 1 : 0.6 + 0.4 * down, 1);
    LakeArt.limb(ctx, tall, width / 2, 2);
    ctx.restore();
    ctx.rotate(angle);
    const log = { length: tall, width, branches: BRANCHES.map(([at, turn, long]) => [at, turn, tall * long]) };
    ctx.fillStyle = wood;
    LakeArt.trunk(ctx, log);
    SnagArt.bark(ctx, tall, width, lean);
    if (down === 1) SnagArt.soak(ctx, tall, width);
    ctx.restore();
  }

  static water(ctx, width, time, rough) {
    ctx.save();
    ctx.strokeStyle = ring;
    ctx.lineWidth = 2;
    for (const step of [0, 1]) {
      const age = (time * (0.35 + rough * 0.5) + step / 2) % 1;
      ctx.globalAlpha = 0.4 * (1 - age);
      ctx.beginPath();
      ctx.ellipse(0, 0, width * (0.6 + age * 1.1), width * (0.36 + age * 0.7), 0, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }

  static bark(ctx, tall, width) {
    ctx.strokeStyle = dark;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (const across of [-0.12, 0.2]) {
      ctx.moveTo(4, width * across);
      ctx.quadraticCurveTo(tall * 0.4, width * across * 0.6, tall * 0.88, width * across * 0.1);
    }
    ctx.stroke();
    ctx.save();
    ctx.strokeStyle = light;
    ctx.globalAlpha *= 0.6;
    ctx.beginPath();
    ctx.moveTo(3, -width * 0.36);
    ctx.quadraticCurveTo(tall * 0.5, -width * 0.28, tall * 0.92, -1.5);
    ctx.stroke();
    ctx.restore();
  }

  static soak(ctx, tall, width) {
    ctx.save();
    ctx.globalAlpha *= sunk;
    ctx.fillStyle = wet;
    LakeArt.limb(ctx, tall, width * 0.5, 4);
    ctx.restore();
  }
}
