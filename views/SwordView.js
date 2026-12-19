import { CONFIG } from '../data/config.js';

const TAU = Math.PI * 2;
const DEGREES = Math.PI / 180;

export class SwordView {
  constructor(sword) {
    this.sword = sword;
  }

  render(ctx, player, clock) {
    const pose = this.sword.pose(player, clock);
    const r = player.radius;
    const flashing = clock < this.sword.flashUntil;
    ctx.save();
    ctx.translate(pose.x, pose.y);
    ctx.rotate(pose.angle);
    ctx.lineJoin = 'round';
    this.renderBlade(ctx, r, player, flashing, pose.strike);
    this.renderGuard(ctx, r, flashing);
    this.renderGrip(ctx, r, flashing);
    this.renderPommel(ctx, r, flashing);
    this.renderHand(ctx, r, player, flashing);
    ctx.restore();
  }

  fillAndOutline(ctx, color, flashing) {
    const { outline, parry } = this.sword.settings;
    ctx.fillStyle = flashing ? parry.flashColor : color;
    ctx.fill();
    ctx.strokeStyle = outline.color;
    ctx.lineWidth = outline.width;
    ctx.stroke();
  }

  bladePath(ctx, r, player) {
    const { blade } = this.sword.settings;
    const start = blade.start * r;
    const length = this.sword.bladeLength(player);
    const half = (blade.width * r) / 2;
    const straightEnd = start + length * blade.straightShare;
    ctx.beginPath();
    ctx.moveTo(start, -half);
    ctx.lineTo(straightEnd, -half);
    ctx.lineTo(start + length, 0);
    ctx.lineTo(straightEnd, half);
    ctx.lineTo(start, half);
    ctx.closePath();
    return { start, length, half };
  }

  renderBlade(ctx, r, player, flashing, strike) {
    const { blade, outline, gleam, parry } = this.sword.settings;
    const { start, length, half } = this.bladePath(ctx, r, player);
    ctx.save();
    ctx.clip();
    ctx.fillStyle = flashing ? parry.flashColor : blade.lowerColor;
    ctx.fillRect(start, 0, length, half);
    ctx.fillStyle = flashing ? parry.flashColor : blade.upperColor;
    ctx.fillRect(start, -half, length, half);
    ctx.strokeStyle = blade.fuller.color;
    ctx.lineWidth = blade.fuller.width;
    ctx.beginPath();
    ctx.moveTo(start + length * blade.fuller.from, 0);
    ctx.lineTo(start + length * blade.fuller.to, 0);
    ctx.stroke();
    if (strike !== null && strike !== undefined) {
      const x = start + length * strike;
      const lean = Math.tan(gleam.slantDegrees * DEGREES) * half;
      ctx.globalAlpha = gleam.opacity;
      ctx.strokeStyle = gleam.color;
      ctx.lineWidth = gleam.width;
      ctx.beginPath();
      ctx.moveTo(x - lean, half);
      ctx.lineTo(x + lean, -half);
      ctx.stroke();
    }
    ctx.restore();
    this.bladePath(ctx, r, player);
    ctx.strokeStyle = outline.color;
    ctx.lineWidth = outline.width;
    ctx.stroke();
  }

  renderGuard(ctx, r, flashing) {
    const { guard } = this.sword.settings;
    const depth = (guard.end - guard.start) * r;
    const width = guard.width * r;
    ctx.beginPath();
    ctx.roundRect(guard.start * r, -width / 2, depth, width, guard.cornerRadius * r);
    this.fillAndOutline(ctx, guard.color, flashing);
  }

  renderGrip(ctx, r, flashing) {
    const { grip } = this.sword.settings;
    const length = grip.length * r;
    const half = (grip.width * r) / 2;
    ctx.beginPath();
    ctx.rect(0, -half, length, half * 2);
    this.fillAndOutline(ctx, grip.color, flashing);
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = grip.wrapColor;
    ctx.lineWidth = grip.wrapWidth;
    const slant = grip.wrapSlant * r;
    for (let i = 1; i <= grip.wraps; i++) {
      const x = (length * i) / (grip.wraps + 1);
      ctx.beginPath();
      ctx.moveTo(x - slant, half);
      ctx.lineTo(x + slant, -half);
      ctx.stroke();
    }
    ctx.restore();
  }

  renderPommel(ctx, r, flashing) {
    const { pommel } = this.sword.settings;
    ctx.beginPath();
    ctx.arc(-pommel.offset * r, 0, pommel.radius * r, 0, TAU);
    this.fillAndOutline(ctx, pommel.color, flashing);
  }

  renderHand(ctx, r, player, flashing) {
    const { hand } = this.sword.settings;
    ctx.beginPath();
    ctx.arc(0, 0, hand.radius * r, 0, TAU);
    this.fillAndOutline(ctx, player.classDef.color, flashing);
  }

  renderArea(ctx, player, clock) {
    const { showSwingArea, area } = this.sword.settings;
    if (!showSwingArea || !this.sword.swing) return;
    const { sweepDuration } = CONFIG.classAttacks.melee;
    const elapsed = clock - this.sword.swing.startedAt;
    if (elapsed > sweepDuration + area.fade) return;
    const fade = elapsed <= sweepDuration ? 1 : 1 - (elapsed - sweepDuration) / area.fade;
    const { fromAngle, toAngle } = this.sword.swing;
    ctx.save();
    ctx.fillStyle = player.classDef.color;
    ctx.strokeStyle = player.classDef.color;
    ctx.beginPath();
    ctx.moveTo(player.x, player.y);
    ctx.arc(player.x, player.y, player.reach, Math.min(fromAngle, toAngle), Math.max(fromAngle, toAngle));
    ctx.closePath();
    ctx.globalAlpha = area.fillOpacity * fade;
    ctx.fill();
    ctx.globalAlpha = area.edgeOpacity * fade;
    ctx.lineWidth = area.edgeWidth;
    ctx.stroke();
    ctx.restore();
  }

  renderTrail(ctx, player, clock) {
    if (this.sword.heavySwing) {
      this.renderHeavyTrail(ctx, player, clock);
      return;
    }
    const phases = this.sword.phases(clock);
    if (!phases || phases.elapsed <= 0) return;
    const { trail } = this.sword.settings;
    const { elapsed, strike } = phases;
    if (elapsed > strike + trail.fade) return;
    const fade = elapsed <= strike ? 1 : 1 - (elapsed - strike) / trail.fade;
    const head = this.sword.swingAngle(player, clock).angle;
    const tail = this.sword.swing.fromAngle;
    const outer = player.reach;
    const thickness = trail.thickness * player.radius;
    ctx.save();
    ctx.fillStyle = trail.color;
    for (let i = 0; i < trail.segments; i++) {
      const a = i / trail.segments;
      const b = (i + 1) / trail.segments;
      const angleA = tail + (head - tail) * a;
      const angleB = tail + (head - tail) * b;
      const innerA = outer - thickness * a;
      const innerB = outer - thickness * b;
      ctx.globalAlpha = trail.opacity * fade * b;
      ctx.beginPath();
      ctx.moveTo(player.x + Math.cos(angleA) * outer, player.y + Math.sin(angleA) * outer);
      ctx.lineTo(player.x + Math.cos(angleB) * outer, player.y + Math.sin(angleB) * outer);
      ctx.lineTo(player.x + Math.cos(angleB) * innerB, player.y + Math.sin(angleB) * innerB);
      ctx.lineTo(player.x + Math.cos(angleA) * innerA, player.y + Math.sin(angleA) * innerA);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  renderHeavyTrail(ctx, player, clock) {
    const { trail: heavyTrail, strike } = this.sword.heavySwing.settings;
    const elapsed = this.sword.heavyElapsed(clock);
    if (elapsed <= 0 || elapsed > strike + heavyTrail.fade) return;
    const fade = elapsed <= strike ? 1 : 1 - (elapsed - strike) / heavyTrail.fade;
    const { from, to } = this.sword.heavyArc();
    const head = elapsed <= strike ? from + (to - from) * (elapsed / strike) ** 3 : to;
    const thickness = this.sword.settings.trail.thickness * heavyTrail.widthScale * player.radius;
    this.fillTrail(ctx, player, from, head, thickness, heavyTrail.color, heavyTrail.opacity * fade);
    this.fillTrail(ctx, player, from, head, thickness * heavyTrail.edgeShare, heavyTrail.edgeColor, heavyTrail.opacity * fade);
  }

  fillTrail(ctx, player, tail, head, thickness, color, opacity) {
    const { segments } = this.sword.settings.trail;
    const outer = player.reach;
    ctx.save();
    ctx.fillStyle = color;
    for (let i = 0; i < segments; i++) {
      const a = i / segments;
      const b = (i + 1) / segments;
      const angleA = tail + (head - tail) * a;
      const angleB = tail + (head - tail) * b;
      const innerA = outer - thickness * a;
      const innerB = outer - thickness * b;
      ctx.globalAlpha = opacity * b;
      ctx.beginPath();
      ctx.moveTo(player.x + Math.cos(angleA) * outer, player.y + Math.sin(angleA) * outer);
      ctx.lineTo(player.x + Math.cos(angleB) * outer, player.y + Math.sin(angleB) * outer);
      ctx.lineTo(player.x + Math.cos(angleB) * innerB, player.y + Math.sin(angleB) * innerB);
      ctx.lineTo(player.x + Math.cos(angleA) * innerA, player.y + Math.sin(angleA) * innerA);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
}
