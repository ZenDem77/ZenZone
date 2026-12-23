import { CONFIG } from '../../data/config.js';
import { DUNGEON_TEXT } from '../../data/dungeonText.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { OutlinedText } from '../../ui/OutlinedText.js';

const TAU = Math.PI * 2;
const SHARDS = 7;

export class FrostArt {
  static shard(ctx, length, width) {
    ctx.beginPath();
    [[length, 0], [length * 0.2, width], [-length * 0.55, width * 0.3], [-length * 0.55, -width * 0.3], [length * 0.2, -width]].forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.closePath();
  }

  static under(ctx, boss, { x, y }) {
    const { radius, time, kit } = boss;
    GlowDisc.render(ctx, x, y, radius * 1.9, kit.colors.glow, 0.45);
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#d8f4ff';
    ctx.strokeStyle = '#1f3f63';
    ctx.lineWidth = 3;
    for (let index = 0; index < SHARDS; index++) {
      const angle = (index / SHARDS) * TAU + time * 0.5;
      const reach = radius * (1.42 + 0.1 * Math.sin(time * 2.2 + index * 1.9) - (boss.freezeProgress ?? 0) * 0.35);
      ctx.save();
      ctx.rotate(angle);
      ctx.translate(reach, 0);
      ctx.rotate(Math.sin(time * 1.5 + index) * 0.4);
      FrostArt.shard(ctx, radius * (index % 2 ? 0.34 : 0.46), radius * 0.13);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  static over(ctx, boss, { x, y }) {
    const { radius, angle } = boss;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = '#ffffff';
    for (const [index, opacity] of [[0, 0.32], [2, 0.16], [4, 0.1], [5, 0.24]]) {
      ctx.globalAlpha = opacity;
      ctx.beginPath();
      for (const [corner, reach] of [[index, 0.94], [index + 1, 0.94], [index + 1, 0.62], [index, 0.62]]) {
        const turn = (corner / 6) * TAU;
        ctx.lineTo(Math.cos(turn) * radius * reach, Math.sin(turn) * radius * reach);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  static icicle(ctx, { radius }, progress) {
    ctx.save();
    ctx.globalAlpha *= 1 - progress ** 2;
    ctx.fillStyle = '#e8f9ff';
    ctx.strokeStyle = '#2d5578';
    ctx.lineWidth = 3;
    for (let index = 0; index < 8; index++) {
      ctx.save();
      ctx.rotate((index / 8) * TAU + 0.2);
      ctx.translate(radius * (0.3 + progress * 0.5), 0);
      FrostArt.shard(ctx, radius * 0.36, radius * 0.1);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  static freeze(ctx, boss) {
    const { x, y, radius, freezeProgress: progress } = boss;
    const { red } = CONFIG.theme.telegraph;
    const reach = 900 * progress;
    ctx.save();
    GlowDisc.render(ctx, x, y, radius + reach, red, 0.16 + progress * 0.2);
    ctx.strokeStyle = red;
    ctx.lineWidth = 4;
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.arc(x, y, radius + reach, 0, TAU);
    ctx.stroke();
    const { safe } = boss.kit.pillars;
    boss.pillars.forEach((pillar) => {
      ctx.globalAlpha = 0.34 + 0.12 * Math.sin(boss.time * 7);
      ctx.fillStyle = safe;
      ctx.beginPath();
      pillar.shelter(boss).forEach((point) => ctx.lineTo(point.x, point.y));
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.setLineDash([12, 8]);
      ctx.stroke();
      ctx.setLineDash([]);
    });
    ctx.restore();
  }

  static shelterLabels(ctx, boss, simple, camera) {
    const text = TutorialText.pick(DUNGEON_TEXT.shelter, simple);
    boss.pillars.forEach((pillar) => {
      const { x, y } = pillar.labelPoint(boss);
      if (camera.worldToScreen({ x, y }).y < boss.kit.pillars.labelTop) return;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      OutlinedText.render(ctx, text, x, y - 34, 18);
    });
  }
}
