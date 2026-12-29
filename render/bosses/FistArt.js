import { CONFIG } from '../../data/config.js';
import { HAZARD_VIEW } from '../../data/dungeonBosses.js';
import { PASH, PASH_VIEW } from '../../data/pash/fight.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { WarningZone } from '../WarningZone.js';

const TAU = Math.PI * 2;

export class FistArt {
  static ink(ctx, color, width) {
    ctx.strokeStyle = PASH_VIEW.fist.edge;
    ctx.lineWidth = width + 5;
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  static closed(ctx, r) {
    ctx.beginPath();
    ctx.moveTo(-r * 0.8, -r * 0.5);
    ctx.lineTo(-r * 0.1, -r * 0.62);
    for (let index = 0; index < 4; index++) {
      const y = r * (-0.62 + index * 0.31);
      ctx.bezierCurveTo(r * 1.12, y - r * 0.04, r * 1.12, y + r * 0.35, r * 0.62, y + r * 0.31);
    }
    ctx.lineTo(-r * 0.1, r * 0.62);
    ctx.lineTo(-r * 0.8, r * 0.5);
    ctx.closePath();
  }

  static open(ctx, r) {
    ctx.beginPath();
    ctx.moveTo(-r * 0.75, -r * 0.42);
    ctx.quadraticCurveTo(-r * 0.4, -r * 0.62, -r * 0.35, -r * 0.7);
    ctx.quadraticCurveTo(-r * 0.2, -r * 1.12, r * 0.12, -r * 0.94);
    ctx.quadraticCurveTo(r * 0.16, -r * 0.7, r * 0.1, -r * 0.6);
    for (let index = 0; index < 4; index++) {
      const y = r * (-0.58 + index * 0.3);
      const tip = r * [0.92, 1.04, 1, 0.82][index];
      ctx.lineTo(tip - r * 0.12, y);
      ctx.quadraticCurveTo(tip + r * 0.06, y + r * 0.13, tip - r * 0.12, y + r * 0.26);
      ctx.lineTo(r * 0.3, y + r * 0.28);
    }
    ctx.quadraticCurveTo(-r * 0.1, r * 0.84, -r * 0.75, r * 0.42);
    ctx.closePath();
  }

  static trail(ctx, r, color, age, long) {
    const { trail, wind } = PASH_VIEW.fist;
    ctx.lineCap = 'round';
    for (let index = 0; index < trail; index++) {
      const y = r * 0.75 * ((index / (trail - 1)) * 2 - 1);
      const sway = Math.sin(age * 16 + index * 2.1) * r * 0.12;
      const length = r * long * (1 - Math.abs(y / r) * 0.45);
      ctx.beginPath();
      ctx.moveTo(-r * 0.7, y);
      ctx.quadraticCurveTo(-r * 0.7 - length * 0.5, y + sway, -r * 0.7 - length, y * 0.6 - sway);
      ctx.globalAlpha = 0.5;
      ctx.strokeStyle = index % 2 ? color : wind;
      ctx.lineWidth = Math.max(2, r * 0.09);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  static shape(ctx, r, clenched, color, body) {
    if (clenched) FistArt.closed(ctx, r);
    else FistArt.open(ctx, r);
    ctx.lineJoin = 'round';
    ctx.fillStyle = body;
    ctx.fill();
    FistArt.ink(ctx, color, Math.max(4, r * 0.11));
    ctx.beginPath();
    if (clenched) {
      [-0.31, 0, 0.31].forEach((y) => {
        ctx.moveTo(r * 0.3, y * r);
        ctx.lineTo(r * 0.72, y * r);
      });
    } else {
      ctx.arc(-r * 0.05, 0, r * 0.34, 0.5, TAU * 0.86);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(2, r * 0.06);
    ctx.stroke();
  }

  static fist(ctx, { x, y, radius, angle, age, color, clenched, stage }) {
    const resting = stage === 'hang';
    ctx.save();
    ctx.translate(x, y);
    GlowDisc.render(ctx, 0, 0, radius * 1.7, color, 0.35);
    ctx.rotate(angle);
    FistArt.trail(ctx, radius, color, age, resting ? 0.7 : clenched ? 3.4 : 2);
    FistArt.shape(ctx, radius * (clenched ? 1.08 : 1), clenched, color, clenched ? 'rgba(255, 238, 232, 0.86)' : 'rgba(255, 249, 226, 0.82)');
    ctx.restore();
  }

  static burst(ctx, { radius, type }, share) {
    const color = HAZARD_VIEW.colors[type];
    ctx.globalAlpha = 1 - share;
    ctx.lineCap = 'round';
    for (let index = 0; index < 12; index++) {
      const angle = (index / 12) * TAU;
      const from = radius * (0.3 + share * 0.6);
      const to = radius * (0.65 + share * 0.6) * (index % 2 ? 0.86 : 1);
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * from, Math.sin(angle) * from);
      ctx.lineTo(Math.cos(angle) * to, Math.sin(angle) * to);
      FistArt.ink(ctx, index % 2 ? '#ffffff' : color, 6 * (1 - share) + 1);
    }
  }

  static palm(ctx, { radius, type }, share) {
    ctx.globalAlpha = 1 - share * share;
    ctx.scale(1 + share * 0.08, 1 + share * 0.08);
    FistArt.shape(ctx, radius * 0.95, false, HAZARD_VIEW.colors[type], 'rgba(255, 238, 232, 0.8)');
  }

  static lurking(ctx, { x, y, radius, age }, share) {
    const { deep, eye } = PASH_VIEW.rising;
    const near = radius * (0.35 + 0.6 * share);
    ctx.save();
    ctx.translate(x, y);
    const pit = ctx.createRadialGradient(0, 0, near * 0.2, 0, 0, radius);
    pit.addColorStop(0, deep);
    pit.addColorStop(0.8, `${deep}d0`);
    pit.addColorStop(1, `${deep}00`);
    ctx.globalAlpha = 0.4 + 0.55 * share;
    ctx.fillStyle = pit;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = share;
    ctx.rotate(-TAU / 4);
    FistArt.closed(ctx, near * 0.62);
    ctx.fillStyle = 'rgba(70, 60, 110, 0.75)';
    ctx.fill();
    ctx.strokeStyle = eye;
    ctx.lineWidth = 2 + 1.5 * Math.sin(age * 20);
    ctx.stroke();
    ctx.restore();
  }

  static rising(ctx, { radius, type }, share) {
    const color = HAZARD_VIEW.colors[type];
    const up = 1 - (1 - Math.min(1, share * 3.2)) ** 3;
    ctx.globalAlpha = 1 - Math.max(0, share - 0.55) / 0.45;
    FistArt.splash(ctx, radius, share);
    ctx.save();
    ctx.beginPath();
    ctx.rect(-radius * 1.6, -radius * 3, radius * 3.2, radius * 3);
    ctx.ellipse(0, 0, radius * 0.9, radius * 0.42, 0, 0, TAU / 2);
    ctx.clip();
    ctx.translate(0, radius * (1.3 - 1.75 * up));
    ctx.rotate(-TAU / 4);
    FistArt.shape(ctx, radius * 0.82, true, color, 'rgba(226, 216, 255, 0.92)');
    ctx.restore();
  }

  static splash(ctx, radius, share) {
    const { shards } = PASH_VIEW.rising;
    ctx.save();
    ctx.lineJoin = 'round';
    for (let index = 0; index < shards; index++) {
      const angle = (index / shards) * TAU + 0.3;
      const far = radius * (0.55 + (0.75 + 0.3 * (index % 3)) * share);
      const size = radius * 0.13 * (1 - share) * (1 + (index % 2) * 0.6);
      ctx.save();
      ctx.translate(Math.cos(angle) * far, Math.sin(angle) * far * 0.6 - Math.sin(share * Math.PI) * radius * 0.5);
      ctx.rotate(angle + share * 5);
      ctx.beginPath();
      [[size, 0], [-size * 0.6, size * 0.6], [-size * 0.5, -size * 0.5]].forEach(([px, py]) => ctx.lineTo(px, py));
      ctx.closePath();
      ctx.fillStyle = index % 2 ? '#ffffff' : '#cfe0ff';
      ctx.fill();
      ctx.strokeStyle = PASH_VIEW.fist.edge;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  static storm(ctx, { boss, angle, length, settings, live, age, fists }) {
    const { warn, width, speed } = settings;
    const { red } = CONFIG.theme.telegraph;
    ctx.save();
    ctx.translate(boss.x, boss.y);
    ctx.rotate(angle);
    WarningZone.paint(ctx, (share) => {
      ctx.beginPath();
      ctx.rect(0, (-width / 2) * share, length, width * share);
    }, red, live ? 0.35 : Math.min(1, age / warn));
    if (live) {
      const time = age - warn;
      const reach = length - PASH.moves.long.radius;
      const lap = reach / speed;
      fists.forEach(({ delay, side, size }) => {
        const flown = time - delay * lap;
        if (flown < 0) return;
        const share = (flown % lap) / lap;
        const r = 27 * size;
        ctx.save();
        ctx.globalAlpha = Math.min(1, share * 6);
        ctx.translate(boss.radius + share * (reach - boss.radius), side * (width - r * 2));
        FistArt.trail(ctx, r, red, age + delay * 9, 2.2);
        FistArt.shape(ctx, r, true, red, 'rgba(255, 238, 232, 0.86)');
        ctx.restore();
      });
      ctx.fillStyle = red;
      ctx.globalAlpha = 0.45 + 0.2 * Math.sin(age * 40);
      ctx.fillRect(length - 26, -width / 2, 26, width);
    }
    ctx.restore();
  }
}
