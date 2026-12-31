import { MOON_COLORS, OLD_TIME } from '../../data/moonglassScreen.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { BigTime } from './BigTime.js';

const share = (age, from, to) => Math.min(1, Math.max(0, (age - from) / (to - from)));

export class OldTime {
  static pieces = OldTime.cut();

  static cut() {
    const { seed, shards, fall, side, turn } = OLD_TIME;
    const random = new SeededRandom(seed);
    return Array.from({ length: shards * 2 }, (_, index) => ({ column: index % shards, row: Math.floor(index / shards), fall: random.range(...fall), side: random.range(-side, side), turn: random.range(-turn, turn) }));
  }

  static render(ctx, words, x, age) {
    const { y, size, width, tall, shards, drop, crack, hold, gone } = OLD_TIME;
    const fallen = share(age, hold, gone);
    if (fallen >= 1) return;
    if (age < 0) {
      BigTime.fill(ctx, words, x, y, size, MOON_COLORS.muted, 'center');
      return;
    }
    ctx.save();
    ctx.globalAlpha *= 1 - fallen;
    for (const { column, row, fall, side, turn } of OldTime.pieces) {
      ctx.save();
      ctx.translate(x + side * fallen, y + fallen * fallen * drop * fall);
      ctx.rotate(turn * fallen);
      ctx.beginPath();
      ctx.rect((column / shards - 0.5) * width, row ? 0 : -tall, width / shards, tall);
      ctx.clip();
      BigTime.fill(ctx, words, 0, 0, size, MOON_COLORS.soft, 'center');
      ctx.restore();
    }
    OldTime.renderCracks(ctx, x, y, share(age, 0, crack));
    ctx.restore();
  }

  static renderCracks(ctx, x, y, grown) {
    ctx.strokeStyle = MOON_COLORS.text;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (const [side, down] of OLD_TIME.lines) {
      ctx.moveTo(x, y);
      ctx.lineTo(x + side * grown * 0.5, y + down * grown * 0.7);
      ctx.lineTo(x + side * grown, y + down * grown);
    }
    ctx.stroke();
  }
}
