import { Easing } from '../../cinematics/Easing.js';
import { ZEN_TEXT } from '../../data/zen.js';
import { ZEN_COLORS } from '../../data/zenSkills.js';
import { STILL_ART } from '../../data/zenStillness.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { RisingText } from '../../ui/RisingText.js';
import { SeededRandom } from '../SeededRandom.js';
import { ShardBurst } from './ShardBurst.js';

const TAU = Math.PI * 2;
const { pool: POOL, rings: RINGS, timer: TIMER, motes: MOTES, shatter: SHATTER, release: RELEASE, line: LINE } = STILL_ART;

export class StillArt {
  static pool(ctx, { x, y }, share) {
    if (share <= 0) return;
    const reach = POOL.reach * (0.6 + 0.4 * share);
    const paint = ctx.createRadialGradient(x, y, 0, x, y, reach);
    paint.addColorStop(0, POOL.color);
    paint.addColorStop(0.6, POOL.color);
    paint.addColorStop(1, `${POOL.color}00`);
    ctx.save();
    ctx.globalAlpha *= POOL.opacity * share;
    ctx.fillStyle = paint;
    ctx.beginPath();
    ctx.arc(x, y, reach, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  static ring(ctx, { x, y }, radius, width, opacity, color = ZEN_COLORS.pale) {
    if (opacity <= 0 || radius <= 0) return;
    ctx.save();
    ctx.globalAlpha *= opacity;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  static motes(ctx, { x, y }, opacity, fall = 0) {
    const random = new SeededRandom(MOTES.seed);
    ctx.save();
    ctx.fillStyle = ZEN_COLORS.pale;
    const alpha = ctx.globalAlpha * opacity;
    for (let index = 0; index < MOTES.count; index++) {
      const angle = random.range(0, TAU);
      const far = random.range(...MOTES.far);
      const size = random.range(...MOTES.size);
      ctx.globalAlpha = alpha * random.range(0.4, 1);
      ctx.beginPath();
      ctx.arc(x + Math.cos(angle) * far, y + Math.sin(angle) * far + fall * random.range(0.5, 1.2), size, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  static gather(ctx, boss, progress) {
    StillArt.pool(ctx, boss, Easing.inOut(progress));
    for (let index = 0; index < RINGS.count; index++) {
      const share = Easing.clamp01(progress * 1.5 - index * 0.17);
      if (share > 0 && share < 1) StillArt.ring(ctx, boss, RINGS.from + (TIMER.radius - RINGS.from) * Easing.out(share), RINGS.width, RINGS.opacity * Math.sin(Math.PI * share));
    }
    StillArt.motes(ctx, boss, progress ** 2);
  }

  static hold(ctx, boss, left) {
    StillArt.pool(ctx, boss, 1);
    StillArt.motes(ctx, boss, 1);
    StillArt.ring(ctx, boss, TIMER.radius, TIMER.track, 0.3);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineWidth = TIMER.width;
    ctx.strokeStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(boss.x, boss.y, TIMER.radius, -TAU / 4, -TAU / 4 + TAU * left);
    ctx.stroke();
    ctx.restore();
  }

  static shatter(ctx, spot, age) {
    const share = age / SHATTER.time;
    if (share >= 1) return;
    StillArt.pool(ctx, spot, 1 - Easing.out(share));
    StillArt.ring(ctx, spot, TIMER.radius + SHATTER.reach * Easing.out(share), SHATTER.width * (1 - share) + 1, 1 - share, '#ffffff');
    ShardBurst.render(ctx, spot.x, spot.y, share, { ...SHATTER.shards, colors: ['#ffffff', ZEN_COLORS.pale, ZEN_COLORS.edge], seed: 19 });
  }

  static release(ctx, spot, age) {
    const share = age / RELEASE.time;
    if (share >= 1) return;
    StillArt.pool(ctx, spot, 1 - Easing.inOut(share));
    StillArt.motes(ctx, spot, 1 - share, RELEASE.fall * share ** 2);
    for (let index = 0; index < RELEASE.rings; index++) {
      const own = Easing.clamp01(share * 1.6 - index * 0.25);
      if (own > 0) StillArt.ring(ctx, spot, TIMER.radius + RELEASE.reach * Easing.out(own), RELEASE.width, RELEASE.opacity * (1 - own));
    }
  }

  static line(ctx, boss, simple) {
    const above = boss.y - boss.radius - LINE.offset;
    const y = above > LINE.top ? above : boss.y + boss.radius + LINE.offset;
    RisingText.render(ctx, TutorialText.pick(ZEN_TEXT.still, simple), boss.x, y, boss.scriptTime, LINE);
  }
}
