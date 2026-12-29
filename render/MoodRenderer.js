import { CONFIG } from '../data/config.js';
import { TALK_PICTURES } from '../data/camps.js';
import { FaceRenderer } from './FaceRenderer.js';

const TAU = Math.PI * 2;

export class MoodRenderer {
  static get settings() {
    return CONFIG.enemyView.mood;
  }

  static render(ctx, enemy, pose) {
    const { activity, radius } = enemy;
    const { face, bubble } = activity.settings;
    FaceRenderer.render(ctx, face, enemy.x + pose.x, enemy.y + pose.y, radius * MoodRenderer.settings.faceScale, { time: activity.age, speaking: activity.speaking || face === 'happy', look: enemy.tier.face });
    if (!bubble) return;
    ctx.save();
    ctx.translate(enemy.x + radius * 0.75, enemy.y - radius - MoodRenderer.settings.lift);
    MoodRenderer[bubble](ctx, activity);
    ctx.restore();
  }

  static face(ctx, face, size, { age, speaking }) {
    ctx.lineWidth = Math.max(2, size * 0.2);
    for (const side of [-1, 1]) {
      const x = side * size * 0.55;
      ctx.beginPath();
      if (face === 'closed') ctx.arc(x, -size * 0.1, size * 0.28, 0.2, Math.PI - 0.2);
      else if (face === 'happy') ctx.arc(x, size * 0.1, size * 0.28, Math.PI + 0.2, -0.2);
      else {
        ctx.arc(x, 0, size * 0.17, 0, TAU);
        ctx.fill();
        continue;
      }
      ctx.stroke();
    }
    ctx.beginPath();
    const y = size * 0.55;
    if (face === 'closed') ctx.ellipse(0, y, size * 0.14, size * (0.13 + Math.sin(age * 2) * 0.05), 0, 0, TAU);
    else if (face === 'focus') {
      ctx.moveTo(-size * 0.2, y);
      ctx.lineTo(size * 0.2, y);
      ctx.stroke();
      return;
    } else ctx.ellipse(0, y, size * 0.24, size * (speaking || face === 'happy' ? 0.1 + Math.abs(Math.sin(age * 11)) * 0.16 : 0.05), 0, 0, TAU);
    ctx.fill();
  }

  static sleep(ctx, { age }) {
    const { sleep, bubble } = MoodRenderer.settings;
    for (let index = 0; index < sleep.count; index++) {
      const progress = (age / sleep.period + index / sleep.count) % 1;
      const size = sleep.size * (0.5 + progress * 0.7);
      ctx.save();
      ctx.globalAlpha = Math.sin(Math.PI * progress);
      ctx.translate(progress * sleep.drift + Math.sin(progress * 7) * 3, -progress * sleep.rise);
      ctx.beginPath();
      ctx.moveTo(-size / 2, -size / 2);
      ctx.lineTo(size / 2, -size / 2);
      ctx.lineTo(-size / 2, size / 2);
      ctx.lineTo(size / 2, size / 2);
      ctx.strokeStyle = bubble.edge;
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.strokeStyle = bubble.fill;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.restore();
    }
  }

  static note(ctx, size) {
    const { bubble } = MoodRenderer.settings;
    ctx.beginPath();
    ctx.moveTo(size * 0.35, 0);
    ctx.lineTo(size * 0.35, -size * 1.3);
    ctx.quadraticCurveTo(size * 0.6, -size * 1.1, size, -size * 0.8);
    ctx.strokeStyle = bubble.edge;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = bubble.fill;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.fillStyle = bubble.fill;
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.42, size * 0.3, -0.3, 0, TAU);
    ctx.fill();
  }

  static music(ctx, { age }) {
    const { sleep } = MoodRenderer.settings;
    for (let index = 0; index < 2; index++) {
      const progress = (age / 1.7 + index / 2) % 1;
      ctx.save();
      ctx.globalAlpha = Math.sin(Math.PI * progress);
      ctx.translate((index ? 1 : -1.6) * progress * sleep.drift, -progress * sleep.rise);
      ctx.rotate(Math.sin(age * 4 + index) * 0.25);
      MoodRenderer.note(ctx, sleep.size * 0.8);
      ctx.restore();
    }
  }

  static laugh(ctx, activity) {
    if (!activity.speaking) return;
    const { bubble } = MoodRenderer.settings;
    ctx.translate(0, Math.sin(activity.age * 22) * 1.6);
    for (const [color, width] of [[bubble.edge, 6], [bubble.fill, 2.8]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      for (const angle of [-1.35, -0.8, -0.25]) {
        ctx.beginPath();
        ctx.moveTo(Math.cos(angle) * 6, Math.sin(angle) * 6);
        ctx.lineTo(Math.cos(angle) * 15, Math.sin(angle) * 15);
        ctx.stroke();
      }
    }
  }

  static hungry(ctx, activity) {
    MoodRenderer.talk(ctx, activity, 'meat');
  }

  static talk(ctx, activity, picture = null) {
    if (!activity.speaking) return;
    const { bubble } = MoodRenderer.settings;
    const since = activity.age - activity.spokeAt;
    const pop = Math.min(1, since / 0.12) * Math.min(1, (1.1 - since) / 0.15);
    ctx.scale(pop, pop);
    ctx.fillStyle = bubble.fill;
    ctx.strokeStyle = bubble.edge;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-2, 4);
    ctx.lineTo(4, -8);
    ctx.lineTo(16, -8);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-4, -36, 40, 30, 11);
    ctx.stroke();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-2, 4);
    ctx.lineTo(4, -8);
    ctx.lineTo(16, -8);
    ctx.fill();
    ctx.translate(16, -21);
    MoodRenderer.picture(ctx, picture ?? TALK_PICTURES[Math.floor(activity.spokeAt * 7) % TALK_PICTURES.length]);
  }

  static picture(ctx, name) {
    const { pictures, ink } = MoodRenderer.settings;
    ctx.fillStyle = pictures[name];
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (name === 'meat') {
      ctx.ellipse(-2, -1, 8, 6, 0.5, 0, TAU);
      ctx.moveTo(4, 4);
      ctx.lineTo(9, 8);
    } else if (name === 'sword') {
      ctx.moveTo(-7, 7);
      ctx.lineTo(8, -8);
      ctx.moveTo(-6, 0);
      ctx.lineTo(0, 6);
    } else if (name === 'star') {
      for (let index = 0; index < 10; index++) {
        const reach = index % 2 ? 4 : 9;
        const angle = (index * Math.PI) / 5 - Math.PI / 2;
        ctx.lineTo(Math.cos(angle) * reach, Math.sin(angle) * reach);
      }
      ctx.closePath();
    } else if (name === 'moon') {
      ctx.arc(0, 0, 8, 0.6, Math.PI * 1.75);
      ctx.quadraticCurveTo(-3, 0, 6.6, 4.5);
    } else if (name === 'fish') {
      ctx.ellipse(-1, 0, 7, 4.5, 0, 0, TAU);
      ctx.moveTo(6, 0);
      ctx.lineTo(10, -4);
      ctx.lineTo(10, 4);
      ctx.closePath();
    } else {
      ctx.arc(0, -2, 7, Math.PI * 0.8, Math.PI * 0.2);
      ctx.lineTo(3.5, 7);
      ctx.lineTo(-3.5, 7);
      ctx.closePath();
    }
    ctx.stroke();
    ctx.fill();
  }
}
