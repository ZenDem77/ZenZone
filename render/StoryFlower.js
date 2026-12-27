import { CONFIG } from '../data/config.js';
import { STORY_FLOWER } from '../data/storyQuest.js';
import { GlowDisc } from '../effects/GlowDisc.js';

const TAU = Math.PI * 2;

export class StoryFlower {
  static PULSE = 'pulse';

  static tracePetal(ctx, radius) {
    const { from, width, notch } = STORY_FLOWER.petal;
    const side = width * radius;
    ctx.beginPath();
    ctx.moveTo(0, -from * radius);
    ctx.bezierCurveTo(side * 1.15, -radius * 0.38, side * 1.2, -radius * 0.98, side * 0.3, -radius);
    ctx.lineTo(0, -radius * (1 - notch));
    ctx.lineTo(-side * 0.3, -radius);
    ctx.bezierCurveTo(-side * 1.2, -radius * 0.98, -side * 1.15, -radius * 0.38, 0, -from * radius);
    ctx.closePath();
  }

  static share(index, { petals, lighting, time }) {
    if (index < petals) return 1;
    if (index > petals || lighting === null) return 0;
    if (lighting !== StoryFlower.PULSE) return lighting;
    const { rate, amount } = STORY_FLOWER.pulse;
    return amount * (0.5 + 0.5 * Math.sin(time * rate));
  }

  static render(ctx, x, y, radius, { petals = 0, lighting = null, ready = false, fresh = false, time = 0, turn = 0, glow = 0, opacity = 1 } = {}) {
    const { colors, core, outline, petals: count } = STORY_FLOWER;
    if (glow > 0) GlowDisc.render(ctx, x, y, glow, ready ? colors.ready : colors.glow, STORY_FLOWER.mark.opacity * opacity);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    ctx.globalAlpha *= opacity;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = colors.ink;
    ctx.lineWidth = radius * outline;
    for (let index = 0; index < count; index++) {
      ctx.save();
      ctx.rotate((index / count) * TAU);
      StoryFlower.tracePetal(ctx, radius);
      ctx.stroke();
      ctx.fillStyle = fresh ? colors.fresh : colors.dim;
      ctx.fill();
      const lit = StoryFlower.share(index, { petals, lighting, time });
      if (lit > 0) {
        ctx.save();
        ctx.globalAlpha *= lit;
        ctx.fillStyle = colors.edge;
        ctx.fill();
        ctx.translate(0, -radius * 0.07);
        StoryFlower.tracePetal(ctx, radius * 0.84);
        ctx.fillStyle = colors.lit;
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, radius * core, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = ready ? colors.ready : colors.core;
    ctx.fill();
    ctx.restore();
  }

  static mark(ctx, state, x, y, petals, time) {
    const { mark, colors } = STORY_FLOWER;
    const waiting = state === 'waiting';
    StoryFlower.render(ctx, x, y - mark.lift, mark.radius, {
      petals,
      lighting: waiting ? null : StoryFlower.PULSE,
      ready: state === 'ready',
      fresh: !waiting,
      time,
      turn: waiting ? 0 : time * mark.turn,
      glow: waiting ? 0 : mark.glow,
      opacity: waiting ? mark.waiting : 1,
    });
    if (state === 'offer') StoryFlower.sign(ctx, x, y - mark.lift);
    if (!waiting) StoryFlower.falling(ctx, x, y, time, state === 'ready' ? colors.ready : colors.lit);
  }

  static sign(ctx, x, y) {
    const { size, y: drop, outline, color } = STORY_FLOWER.sign;
    ctx.save();
    ctx.font = `bold ${size}px ${CONFIG.theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = STORY_FLOWER.colors.ink;
    ctx.lineWidth = outline;
    ctx.strokeText('!', x, y + drop);
    ctx.fillStyle = color;
    ctx.fillText('!', x, y + drop);
    ctx.restore();
  }

  static falling(ctx, x, y, time, color) {
    const { every, time: length, drop, sway, size } = STORY_FLOWER.fall;
    const age = (time % every) / length;
    if (age >= 1) return;
    const side = Math.floor(time / every) % 2 ? 1 : -1;
    ctx.save();
    ctx.globalAlpha *= Math.min(1, age * 6, (1 - age) * 2.5);
    ctx.translate(x + side * 9 + Math.sin(age * 7) * sway, y + age * drop);
    ctx.rotate(Math.sin(age * 9) * 0.9 + side);
    ctx.scale(1, 0.55 + 0.35 * Math.cos(age * 11));
    ctx.fillStyle = color;
    ctx.strokeStyle = STORY_FLOWER.colors.ink;
    ctx.lineWidth = 1;
    ctx.translate(0, size);
    StoryFlower.tracePetal(ctx, size * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  static ground(ctx, { x, y, radius: body }, state, time) {
    const { ground, colors } = STORY_FLOWER;
    const { radius, opacity, ring, width, rate, squash } = ground;
    const color = state === 'ready' ? colors.ready : colors.glow;
    const beat = 0.5 + 0.5 * Math.sin(time * rate);
    ctx.save();
    ctx.translate(x, y + body * 0.6);
    ctx.scale(1, squash);
    GlowDisc.render(ctx, 0, 0, radius, color, opacity * (0.75 + 0.25 * beat));
    ctx.globalAlpha *= 0.35 + 0.35 * beat;
    ctx.strokeStyle = state === 'ready' ? colors.readyGlow : colors.lit;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(0, 0, ring + beat * 3, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }
}
