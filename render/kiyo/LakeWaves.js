import { KIYO_FEEL } from '../../data/kiyo/feel.js';
import { Smoothness } from '../../systems/Smoothness.js';
import { SeededRandom } from '../SeededRandom.js';

const { waves: WAVES, shore: SHORE } = KIYO_FEEL.storm;

export class LakeWaves {
  static render(ctx, lake, time, rough) {
    if (rough <= 0) return;
    ctx.save();
    ctx.lineCap = 'round';
    LakeWaves.crests(ctx, lake, time, rough);
    LakeWaves.breakers(ctx, lake, time, rough);
    ctx.restore();
  }

  static crests(ctx, lake, time, rough) {
    const { count, seed, wind, speed, long, bend, line, opacity, shade, foam } = WAVES;
    const random = new SeededRandom(seed);
    const [wide, reach] = [lake.maxRadius, lake.maxRadius * 2];
    const [ahead, aside] = [{ x: Math.cos(wind), y: Math.sin(wind) }, { x: -Math.sin(wind), y: Math.cos(wind) }];
    const shown = Math.round(count * Math.max(0.5, Smoothness.look.sparks));
    for (let index = 0; index < shown; index++) {
      const far = (random.next() * reach + time * speed * (0.8 + 0.4 * random.next())) % reach;
      const across = (random.next() - 0.5) * wide * 1.9;
      const half = random.range(...long) / 2;
      const swell = Math.sin((far / reach) * Math.PI) ** 0.4 * (0.55 + 0.45 * Math.sin(time * 1.9 + index * 2.1));
      const [x, y] = [lake.x + ahead.x * (far - wide) + aside.x * across, lake.y + ahead.y * (far - wide) + aside.y * across];
      const crest = (behind, width, color, strength) => {
        ctx.globalAlpha = opacity * rough * Math.max(0, swell) * strength;
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(x - aside.x * half - ahead.x * (half * bend * 2 + behind), y - aside.y * half - ahead.y * (half * bend * 2 + behind));
        ctx.quadraticCurveTo(x + ahead.x * (half * bend * 2 - behind), y + ahead.y * (half * bend * 2 - behind), x + aside.x * half - ahead.x * (half * bend * 2 + behind), y + aside.y * half - ahead.y * (half * bend * 2 + behind));
        ctx.stroke();
      };
      crest(9, line * 3.4, shade, 1.1);
      crest(0, line, foam, 1);
    }
  }

  static breakers(ctx, lake, time, rough) {
    const { insets, line, opacity, swing } = SHORE;
    ctx.strokeStyle = WAVES.foam;
    insets.forEach((inset, index) => {
      const beat = time * 1.5 + index * 2.4;
      ctx.globalAlpha = opacity * rough * (0.6 + 0.4 * Math.sin(beat)) * (1 - index * 0.45);
      ctx.lineWidth = line;
      lake.trace(ctx, (angle) => -inset + swing * rough * Math.sin(beat + angle * 5) + 3 * Math.sin(angle * 23 - time * 2));
      ctx.stroke();
    });
  }
}
