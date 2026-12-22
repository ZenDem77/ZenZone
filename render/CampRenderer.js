import { CONFIG } from '../data/config.js';
import { CampSystem } from '../systems/CampSystem.js';
import { GroundLight } from './GroundLight.js';

export class CampRenderer {
  static get settings() {
    return CONFIG.landscape.camp;
  }

  static render(ctx, camps, time) {
    for (const camp of camps) {
      CampRenderer.fire(ctx, camp, time, camp.status === 'held');
      CampRenderer.chest(ctx, camp, time);
    }
  }

  static fire(ctx, { x, y }, time, lit) {
    const { fire } = CampRenderer.settings;
    ctx.save();
    ctx.translate(x, y);
    if (lit) GroundLight.render(ctx, 0, 0, fire.lightRadius * (1 + Math.sin(time * 9) * 0.03 + Math.sin(time * 5.3) * 0.03), fire.light);
    ctx.fillStyle = fire.ash;
    ctx.beginPath();
    ctx.ellipse(0, 0, 25, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = fire.outline;
    for (let index = 0; index < 9; index++) {
      const angle = (index / 9) * Math.PI * 2;
      ctx.fillStyle = fire.stones[index % fire.stones.length];
      ctx.beginPath();
      ctx.ellipse(Math.cos(angle) * 25, Math.sin(angle) * 17, 7, 5.5, angle, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.lineCap = 'round';
    for (const [color, width] of [[fire.outline, 9], [fire.wood, 5.5]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(-13, 6);
      ctx.lineTo(12, -4);
      ctx.moveTo(13, 6);
      ctx.lineTo(-12, -4);
      ctx.stroke();
    }
    if (lit) CampRenderer.flames(ctx, time + x, fire);
    else CampRenderer.smoke(ctx, time, fire);
    ctx.restore();
  }

  static flames(ctx, time, fire) {
    fire.flames.forEach(({ color, width, height, rate }) => {
      const lean = Math.sin(time * rate) * 4;
      const tall = height * (1 + Math.sin(time * rate * 1.7) * 0.12);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-width, 1);
      ctx.quadraticCurveTo(-width * 1.1, -tall * 0.5, lean, -tall);
      ctx.quadraticCurveTo(width * 1.1, -tall * 0.5, width, 1);
      ctx.quadraticCurveTo(0, 9, -width, 1);
      ctx.fill();
    });
    ctx.fillStyle = fire.ember;
    for (let index = 0; index < fire.embers; index++) {
      const progress = (time * 0.5 + index / fire.embers) % 1;
      ctx.globalAlpha = 0.8 * (1 - progress);
      ctx.beginPath();
      ctx.arc(Math.sin(index * 5 + progress * 6) * 14, -18 - progress * 62, 1.9 * (1 - progress * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  static smoke(ctx, time, fire) {
    ctx.fillStyle = fire.smoke;
    for (let index = 0; index < 4; index++) {
      const progress = (time * 0.22 + index / 4) % 1;
      ctx.globalAlpha = 0.28 * Math.sin(Math.PI * progress);
      ctx.beginPath();
      ctx.arc(Math.sin(progress * 5 + index) * 7, -progress * 66, 5 + progress * 9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  static chest(ctx, camp, time) {
    const { chest } = CampRenderer.settings;
    const at = CampSystem.chest(camp);
    const ready = camp.status === 'cleared';
    const open = camp.status === 'opened';
    ctx.save();
    ctx.translate(at.x, at.y);
    if (ready) GroundLight.render(ctx, 0, 0, 24 + Math.sin(time * 3) * 2, chest.light);
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = chest.outline;
    const box = (color, x, y, width, height, radius) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(x, y, width, height, radius);
      ctx.fill();
      ctx.stroke();
    };
    if (open) box(chest.lid, -21, -31, 42, 13, [9, 9, 2, 2]);
    box(open ? chest.inside : chest.body, -21, -19, 42, 26, 3);
    if (open) box(chest.body, -21, -10, 42, 17, 3);
    else box(chest.lid, -23, -25, 46, 15, [10, 10, 2, 2]);
    box(chest.band, -4, open ? -10 : -25, 8, open ? 17 : 32, 1);
    if (!open) {
      ctx.fillStyle = ready ? chest.gem : chest.locked;
      ctx.beginPath();
      ctx.moveTo(0, -19);
      ctx.lineTo(7, -10);
      ctx.lineTo(0, -1);
      ctx.lineTo(-7, -10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    if (ready) CampRenderer.sparkles(ctx, time, chest);
    ctx.restore();
  }

  static sparkles(ctx, time, chest) {
    ctx.fillStyle = chest.spark;
    for (let index = 0; index < 6; index++) {
      const progress = (time * 0.45 + index / 6) % 1;
      const size = 4.5 * Math.sin(Math.PI * progress);
      const x = Math.sin(index * 2.4) * 24;
      const y = -10 - progress * 44;
      ctx.beginPath();
      ctx.moveTo(x, y - size);
      ctx.quadraticCurveTo(x, y, x + size, y);
      ctx.quadraticCurveTo(x, y, x, y + size);
      ctx.quadraticCurveTo(x, y, x - size, y);
      ctx.quadraticCurveTo(x, y, x, y - size);
      ctx.fill();
    }
  }
}
