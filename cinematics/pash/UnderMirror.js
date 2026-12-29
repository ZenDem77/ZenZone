import { CONFIG } from '../../data/config.js';
import { PASH_SCENES } from '../../data/pash/scenes.js';
import { Comfort } from '../../systems/Comfort.js';
import { Easing } from '../Easing.js';
import { BreathArt } from './BreathArt.js';

const { under: UNDER, colors: COLORS, fist: FIST } = PASH_SCENES;

export class UnderMirror {
  static render(ctx, scene) {
    const { time, beats: { under, hit, burst } } = scene;
    const quiet = scene.share(under, hit);
    const fly = scene.share(hit + 0.06, burst);
    UnderMirror.room(ctx, scene, time - under);
    ctx.save();
    const jolt = time >= hit ? 15 * (1 - scene.share(hit, burst)) * Comfort.shake : 0;
    ctx.translate(Math.sin(time * 97) * jolt, Math.cos(time * 83) * jolt);
    const push = 1 + quiet * 0.06;
    ctx.translate(640, 360);
    ctx.scale(push, push);
    ctx.translate(-640, -360);
    UnderMirror.fighters(ctx, scene, quiet, fly);
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = 1 - Easing.out(scene.share(under, under + 0.12));
    if (ctx.globalAlpha > 0 && time < hit) UnderMirror.fill(ctx, COLORS.deep);
    ctx.restore();
  }

  static fill(ctx, color) {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, CONFIG.canvas.width, CONFIG.canvas.height);
  }

  static room(ctx, { boss, clock, flash }, age) {
    const { width, height } = CONFIG.canvas;
    const { ceiling, above, moon } = UNDER;
    const { ground } = BreathArt.tone;
    const depth = ctx.createLinearGradient(0, 0, 0, height);
    depth.addColorStop(0, COLORS.under);
    depth.addColorStop(1, COLORS.deep);
    ctx.fillStyle = depth;
    ctx.fillRect(0, 0, width, height);
    BreathArt.moon(ctx, moon, moon.radius, 0.2);
    BreathArt.motes(ctx, age, 1);
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.translate(above.x, ceiling + boss.radius * above.scale * 1.4);
    ctx.scale(above.scale, -above.scale);
    ctx.translate(-boss.x, -boss.y);
    boss.paintBody(ctx, null, boss, clock);
    ctx.restore();
    for (let index = 0; index < 5; index++) {
      const wide = 170 + index * 150 + age * 60;
      ctx.beginPath();
      ctx.ellipse(above.x, ceiling, wide, 10 + index * 11, 0, 0, Math.PI * 2);
      ctx.strokeStyle = COLORS.wind;
      ctx.globalAlpha = 0.5 / (index + 1);
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.globalAlpha = flash;
    if (flash > 0) UnderMirror.fill(ctx, ground);
    ctx.globalAlpha = 1;
  }

  static fighters(ctx, scene, quiet, fly) {
    const { time, beats: { hit }, boss, flash } = scene;
    const { boss: his, player: own } = UNDER;
    const after = time - hit;
    const spot = { x: own.x + fly * 40, y: own.y + Math.sin(time * 2.4) * 8 * (1 - fly) - 640 * Easing.in(fly) };
    if (after >= 0) BreathArt.lines(ctx, { x: own.x, y: own.y }, BreathArt.tone.mark, Math.max(flash, 0.25) * 0.8, 0.9 + after);
    scene.drawReflection(ctx, { x: his.x + quiet * 14 + (after >= 0 ? 46 : 0), y: his.y, scale: his.scale, angle: 0, figure: boss.other });
    if (after >= 0) {
      const grow = Easing.outBack(Easing.clamp01(after / FIST.open), 1.3);
      BreathArt.fist(ctx, { x: spot.x - 70, y: spot.y + 84 }, FIST.under * (0.5 + 0.5 * grow), -0.95, { opacity: 1 - fly * 0.6, age: after, trail: 1.6 });
    }
    scene.drawPlayer(ctx, { x: spot.x, y: spot.y, lift: 0, spin: Math.PI + Math.sin(time * 1.7) * 0.18 + fly * 2, scale: own.scale * (1 - fly * 0.25), opacity: 1 });
  }
}
