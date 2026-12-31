import { CONFIG } from '../data/config.js';
import { CLASS_LOOKS } from '../data/classLooks.js';
import { ShapePainter } from './ShapePainter.js';

const TAU = Math.PI * 2;

export class ClassLook {
  constructor(look) {
    this.look = look;
    this.angle = null;
    this.stretch = 1;
  }

  static for(id) {
    return CLASS_LOOKS[id] ? new ClassLook(CLASS_LOOKS[id]) : null;
  }

  static renderIcon(ctx, classDef, path, x, y, radius, time = 0, lift = 0) {
    if (classDef.entity.renderIcon) {
      const { icons } = CONFIG.classLook;
      const { angle, size } = icons[classDef.id] ?? icons.plain;
      classDef.entity.renderIcon(ctx, path?.at(-1) ?? null, { x: x + Math.cos(angle) * lift, y: y + Math.sin(angle) * lift, radius: radius * size, time, angle });
      return;
    }
    ClassLook.paintIcon(ctx, ClassLook.for(path?.at(-1) ?? classDef.id), classDef.color, { x, y: y - lift, radius, time });
  }

  static paintIcon(ctx, look, color, { x, y, radius, time = 0, angle = -Math.PI / 2 }) {
    const { outlineColor, outlineWidth } = CONFIG.player;
    const player = { x: 0, y: 0, radius, aimAngle: angle };
    ctx.save();
    ctx.translate(x, y);
    look?.renderBack(ctx, player, time);
    ctx.fillStyle = look?.color ?? color;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = outlineWidth;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    ctx.fill();
    ctx.stroke();
    look?.renderFront(ctx, player, time);
    ctx.restore();
  }

  get color() {
    return this.look.color;
  }

  get accent() {
    return this.look.accent;
  }

  get weapon() {
    return this.look.weapon;
  }

  update(realDt, player, clock) {
    const { turnRate, stretchRate, moveStretch, dashStretch } = CONFIG.classLook.cape;
    const { x, y } = player.moveInput;
    const moving = x !== 0 || y !== 0;
    const dashing = player.isDashing(clock);
    const target = moving ? Math.atan2(-y, -x) : player.aimAngle + Math.PI;
    this.angle ??= target;
    const turn = Math.atan2(Math.sin(target - this.angle), Math.cos(target - this.angle));
    this.angle += turn * Math.min(1, realDt * turnRate);
    const stretch = dashing ? dashStretch : moving ? moveStretch : 1;
    this.stretch += (stretch - this.stretch) * Math.min(1, realDt * stretchRate);
  }

  renderBack(ctx, player, time) {
    const { x, y, radius, aimAngle } = player;
    const { cape, under } = this.look;
    ctx.save();
    ctx.translate(x, y);
    if (cape) {
      ctx.save();
      ctx.rotate(this.angle ?? aimAngle + Math.PI);
      if (cape.tails) this.renderTails(ctx, cape, radius, time);
      else this.renderCape(ctx, cape, radius, time);
      ctx.restore();
    }
    ctx.rotate(aimAngle);
    ShapePainter.draw(ctx, under, radius, time);
    ctx.restore();
  }

  renderFront(ctx, player, time) {
    const { x, y, radius, aimAngle } = player;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(aimAngle);
    ShapePainter.draw(ctx, this.look.over, radius, time);
    ctx.restore();
  }

  renderAura(ctx, player, time) {
    const { aura } = this.look;
    if (!aura) return;
    ctx.save();
    ctx.translate(player.x, player.y);
    ShapePainter.draw(ctx, aura.parts, player.radius, time);
    if (aura.motes) this.renderMotes(ctx, aura.motes, player.radius, time);
    ctx.restore();
  }

  renderMotes(ctx, { count, color, size, radius, rate, rise = 0, star = false }, unit, time) {
    ctx.fillStyle = color;
    for (let index = 0; index < count; index++) {
      const share = index / count;
      const life = (time * rate + share * 3.7) % 1;
      const angle = share * TAU + (rise ? Math.floor(time * rate + share * 3.7) * 2.4 : time * rate * 2);
      const distance = radius * unit * (rise ? 0.6 + 0.4 * Math.sin(index * 5) : 1);
      const alpha = Math.sin(life * Math.PI);
      const px = Math.cos(angle) * distance;
      const py = Math.sin(angle) * distance - life * rise * unit;
      ctx.save();
      ctx.globalAlpha *= alpha;
      ctx.translate(px, py);
      ctx.beginPath();
      if (star) ShapePainter.traceRays(ctx, { count: 4, from: size * 0.4, to: size * 2, spread: Math.PI / 4 }, 1);
      else ctx.arc(0, 0, size, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }

  hem(cape, unit, time) {
    const { segments, sway, swayRate } = CONFIG.classLook.cape;
    const length = cape.length * unit * this.stretch;
    return Array.from({ length: segments + 1 }, (_, index) => {
      const across = (index / segments) * 2 - 1;
      const wave = Math.sin(time * swayRate + index * 1.3) * sway * unit;
      const notch = cape.ragged && index % 2 === 1 ? cape.ragged * unit : 0;
      return [length * (1 - 0.12 * across ** 2) + wave - notch, across * cape.flare * unit];
    });
  }

  renderCape(ctx, cape, unit, time) {
    const hem = this.hem(cape, unit, time);
    const { outline } = CONFIG.classLook;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -cape.width * unit);
    hem.forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.lineTo(0, cape.width * unit);
    ctx.closePath();
    ctx.fillStyle = cape.color;
    ctx.fill();
    ctx.strokeStyle = outline.color;
    ctx.lineWidth = outline.width;
    ctx.stroke();
    ctx.strokeStyle = cape.trim;
    ctx.lineWidth = cape.trimWidth;
    ctx.beginPath();
    hem.forEach(([x, y], index) => (index === 0 ? ctx.moveTo(x - cape.trimWidth, y * 0.94) : ctx.lineTo(x - cape.trimWidth, y * 0.94)));
    ctx.stroke();
    ctx.globalAlpha *= CONFIG.classLook.cape.foldOpacity;
    ctx.lineWidth = outline.width;
    ctx.beginPath();
    for (const side of [-0.4, 0.4]) {
      ctx.moveTo(unit, side * cape.width * unit);
      ctx.lineTo(cape.length * unit * this.stretch * 0.82, side * cape.flare * unit);
    }
    ctx.stroke();
  }

  renderTails(ctx, cape, unit, time) {
    const { outline, cape: motion } = CONFIG.classLook;
    const length = cape.length * unit * this.stretch;
    for (let tail = 0; tail < cape.tails; tail++) {
      const side = cape.tails === 1 ? 0 : (tail / (cape.tails - 1)) * 2 - 1;
      const points = Array.from({ length: motion.segments + 1 }, (_, index) => {
        const t = index / motion.segments;
        return [t * length, side * cape.flare * unit * t + Math.sin(time * motion.swayRate + tail * 2 - t * 4) * motion.tailSway * unit * t];
      });
      const half = (cape.width * unit) / 2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.fillStyle = cape.color;
      ctx.strokeStyle = outline.color;
      ctx.lineWidth = outline.width;
      ctx.beginPath();
      points.forEach(([x, y]) => ctx.lineTo(x, y - half));
      ctx.lineTo(points.at(-1)[0] + half * 1.6, points.at(-1)[1]);
      points.toReversed().forEach(([x, y]) => ctx.lineTo(x, y + half));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = cape.trim;
      ctx.lineWidth = cape.trimWidth;
      ctx.beginPath();
      points.forEach(([x, y]) => ctx.lineTo(x, y));
      ctx.stroke();
    }
  }
}
