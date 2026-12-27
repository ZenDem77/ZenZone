import { CONFIG } from '../../data/config.js';
import { REAPER_BODY, REAPER_FIGURES } from '../../data/reaper/figure.js';
import { ClothStrip } from '../katana/ClothStrip.js';
import { Scythe } from './Scythe.js';

const TAU = Math.PI * 2;
const SHOULDER = { x: 1, y: 15 };
const LIGHT = -2.2;
const LEFT_HAND = -25;
const { ink: INK } = REAPER_BODY;

export class ReaperFigure {
  constructor() {
    this.wear(null);
  }

  wear(id) {
    this.id = REAPER_FIGURES[id] ? id : 'base';
    this.settings = REAPER_FIGURES[this.id];
    this.cloth = this.settings.cloth.map((strip) => new ClothStrip(strip));
  }

  still(dx = 0, dy = 0) {
    return Object.assign(Object.create(ReaperFigure.prototype), this, { cloth: this.cloth.map((strip) => strip.still(dx, dy)) });
  }

  reset() {
    this.cloth.forEach((strip) => strip.reset());
  }

  static turn({ x, y }, angle) {
    return { x: x * Math.cos(angle) - y * Math.sin(angle), y: x * Math.sin(angle) + y * Math.cos(angle) };
  }

  frame(body, pose, facing) {
    const lean = ReaperFigure.turn({ x: pose.leanX, y: pose.leanY }, facing);
    return { x: body.x + lean.x, y: body.y + lean.y };
  }

  headFrame(center, pose, facing) {
    const angle = facing + pose.look * 0.92 + pose.turn * 0.1;
    const forward = 3 + pose.leanX * 0.24 + pose.tip;
    return { x: center.x + Math.cos(angle) * forward, y: center.y + Math.sin(angle) * forward, angle };
  }

  update(dt, body, pose, facing, time, wind) {
    const center = this.frame(body, pose, facing);
    const torso = facing + pose.turn;
    const shape = { ...center, radius: body.radius };
    for (const strip of this.cloth) {
      const at = ReaperFigure.turn({ x: strip.settings.at[0], y: strip.settings.at[1] }, torso);
      strip.update(dt, { x: center.x + at.x, y: center.y + at.y }, torso + Math.PI, shape, time, wind);
    }
  }

  render(ctx, body, pose, facing, options) {
    const { unarmed = false, color, flash = null, time = 0 } = options;
    const center = this.frame(body, pose, facing);
    const tint = { color: flash ?? color, flash };
    const local = (draw) => {
      ctx.save();
      ctx.translate(center.x, center.y);
      ctx.rotate(facing);
      draw();
      ctx.restore();
    };
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    this.renderFeet(ctx, body, pose, facing);
    if (this.settings.halo) this.renderHalo(ctx, center, facing + pose.turn, time);
    this.cloth.forEach((strip) => strip.render(ctx, tint));
    const low = !unarmed && pose.rise < 0.5;
    if (low) local(() => this.renderScythe(ctx, pose, options));
    const along = { x: Math.cos(pose.pole), y: Math.sin(pose.pole) };
    const held = { x: pose.gripX + along.x * LEFT_HAND, y: pose.gripY + along.y * LEFT_HAND };
    const left = { x: pose.leftX + (held.x - pose.leftX) * pose.both, y: pose.leftY + (held.y - pose.leftY) * pose.both };
    local(() => {
      this.renderArm(ctx, ReaperFigure.turn({ x: SHOULDER.x, y: -SHOULDER.y }, pose.turn), left, -6, tint);
      this.renderArm(ctx, ReaperFigure.turn(SHOULDER, pose.turn), { x: pose.gripX, y: pose.gripY }, 6, tint);
    });
    local(() => this.renderBody(ctx, body.radius, pose, facing, tint, options));
    this.renderHood(ctx, center, pose, facing, tint, options);
    if (!unarmed && !low) local(() => {
      this.renderScythe(ctx, pose, options);
      this.renderHand(ctx, { x: pose.gripX, y: pose.gripY }, tint);
    });
  }

  paint(ctx, radius, angle) {
    const { hood, face, body } = this.settings;
    ctx.save();
    ctx.rotate(angle);
    ctx.fillStyle = REAPER_BODY.dark;
    ctx.beginPath();
    ctx.ellipse(radius * 0.92, 0, radius * 0.5, radius * 0.86, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = hood.shade;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = face.glow ?? face.eyes;
    for (const side of face.one ? [-1] : [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(radius * 0.86, side * radius * 0.34, 1.7, 3.4, 0, 0, TAU);
      ctx.fill();
    }
    ctx.strokeStyle = body.wrap;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(-radius * 0.2, radius * 0.8);
    ctx.lineTo(radius * 0.4, radius * 0.7);
    ctx.stroke();
    ctx.restore();
  }

  renderFeet(ctx, body, pose, facing) {
    const { color, wrap } = this.settings.foot;
    for (const [x, y] of [[pose.footLX, pose.footLY], [pose.footRX, pose.footRY]]) {
      const at = ReaperFigure.turn({ x: x * 1.12, y: y * 1.12 }, facing);
      ctx.save();
      ctx.translate(body.x + at.x, body.y + at.y);
      ctx.rotate(facing + pose.turn * 0.35);
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.ellipse(3, 0, 12.8, 7.6, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(3, 0, 10.4, 5.3, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = wrap;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(1, -4.8);
      ctx.lineTo(3.4, 4.8);
      ctx.moveTo(5.4, -4.6);
      ctx.lineTo(7.6, 4.2);
      ctx.stroke();
      ctx.restore();
    }
  }

  renderHalo(ctx, center, torso, time) {
    const { radius, back, blades, gap, color, edge, length, spin } = this.settings.halo;
    ctx.save();
    ctx.translate(center.x - Math.cos(torso) * back, center.y - Math.sin(torso) * back);
    ctx.rotate(torso + Math.sin(time * spin * TAU) * 0.2);
    for (let index = 0; index < blades; index++) {
      if (gap.includes(index)) continue;
      ctx.save();
      ctx.rotate((index / blades) * TAU + Math.PI / blades);
      ctx.translate(radius, Math.sin(time * 1.3 + index * 1.9) * 1.6);
      ctx.beginPath();
      ctx.moveTo(-3, -length * 0.6);
      ctx.quadraticCurveTo(9, -length * 0.1, 0, length * 0.7);
      ctx.quadraticCurveTo(2.5, -length * 0.05, -3, -length * 0.6);
      ctx.closePath();
      ctx.strokeStyle = edge;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  renderScythe(ctx, pose, { flash = null, wild = 0, time = 0, stain = 0 }) {
    ctx.save();
    ctx.translate(pose.gripX, pose.gripY);
    ctx.rotate(pose.pole);
    const grow = 1 + pose.rise * 0.2;
    ctx.scale(grow * (1 - pose.rise * 0.5), grow);
    Scythe.render(ctx, this.settings.scythe, { ink: INK, wild, time, edge: Math.sign(pose.edge) * Math.max(0.28, Math.abs(pose.edge)), flash, stain, drip: REAPER_BODY.wild.drip });
    ctx.restore();
  }

  renderArm(ctx, from, to, bend, { flash }) {
    const { color, shade, wrap } = this.settings.sleeve;
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const length = Math.hypot(dx, dy) || 1;
    const nx = -dy / length;
    const ny = dx / length;
    const mid = { x: (from.x + to.x) / 2 + nx * bend, y: (from.y + to.y) / 2 + ny * bend };
    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.quadraticCurveTo(mid.x, mid.y, to.x, to.y);
    };
    for (const [stroke, width] of [[INK, 15.6], [flash ?? shade, 11], [flash ?? color, 8]]) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      trace();
      ctx.stroke();
    }
    if (!flash) {
      ctx.strokeStyle = wrap;
      ctx.lineWidth = 1.9;
      for (const t of [0.42, 0.58, 0.74, 0.88]) {
        const u = 1 - t;
        const x = u * u * from.x + 2 * u * t * mid.x + t * t * to.x;
        const y = u * u * from.y + 2 * u * t * mid.y + t * t * to.y;
        ctx.beginPath();
        ctx.moveTo(x + nx * 4.6 - (dx / length) * 1.3, y + ny * 4.6 - (dy / length) * 1.3);
        ctx.lineTo(x - nx * 4.6 + (dx / length) * 1.3, y - ny * 4.6 + (dy / length) * 1.3);
        ctx.stroke();
      }
    }
    this.renderHand(ctx, to, { flash });
  }

  renderHand(ctx, { x, y }, { flash }) {
    ctx.fillStyle = flash ?? this.settings.hand;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(x, y, 5.2, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }

  renderBody(ctx, radius, pose, facing, { color, flash }, { outline = null, streak = null }) {
    const { shade, light, wrap } = this.settings.body;
    const { chains } = this.settings;
    ctx.save();
    if (streak !== null) {
      ctx.rotate(streak - facing);
      ctx.scale(REAPER_BODY.streak.along, REAPER_BODY.streak.across);
      ctx.rotate(facing - streak);
    }
    ctx.scale(pose.long, pose.wide);
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    ctx.fillStyle = color;
    ctx.fill();
    if (!flash) {
      ctx.save();
      ctx.clip();
      ctx.save();
      ctx.rotate(LIGHT - facing);
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.arc(0, 0, radius + 1, Math.PI / 2, -Math.PI / 2);
      ctx.ellipse(0, 0, radius * 0.42, radius + 1, 0, -Math.PI / 2, Math.PI / 2, true);
      ctx.fill();
      ctx.strokeStyle = light;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, radius - 3.6, -0.75, 0.75);
      ctx.stroke();
      ctx.restore();
      ctx.rotate(pose.turn);
      ctx.strokeStyle = wrap;
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(-22, 14);
      ctx.quadraticCurveTo(0, 20, 22, 12);
      ctx.moveTo(-24, 7);
      ctx.quadraticCurveTo(0, 14, 24, 5);
      ctx.moveTo(-18, -20);
      ctx.quadraticCurveTo(2, -10, 22, -14);
      ctx.stroke();
      if (chains) this.renderChains(ctx, chains);
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    ctx.strokeStyle = outline?.color ?? INK;
    ctx.lineWidth = outline?.width ?? CONFIG.player.outlineWidth;
    ctx.stroke();
    ctx.restore();
  }

  renderChains(ctx, { color, links }) {
    for (const [x, y, count] of links) {
      for (let index = 0; index < count; index++) {
        const at = x + index * 5.6;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.ellipse(at, y - Math.sin((index / (count - 1)) * Math.PI) * 5, index % 2 ? 3.4 : 2.6, index % 2 ? 1.6 : 2.6, 0, 0, TAU);
        ctx.stroke();
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
  }

  renderHood(ctx, center, pose, facing, { flash }, { mood = 0, wild = 0, time = 0 }) {
    const { radius, color, shade, light, point } = this.settings.hood;
    const { x, y, angle } = this.headFrame(center, pose, facing);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(radius * 0.86, radius * 0.62);
    ctx.quadraticCurveTo(radius * 0.4, radius * 1.12, -radius * 0.4, radius * 0.9);
    ctx.quadraticCurveTo(-radius * 1.05, radius * 0.5, -point * 1.28, 2 + pose.look * 6);
    ctx.quadraticCurveTo(-radius * 1.05, -radius * 0.56, -radius * 0.4, -radius * 0.9);
    ctx.quadraticCurveTo(radius * 0.4, -radius * 1.12, radius * 0.86, -radius * 0.62);
    ctx.quadraticCurveTo(radius * 0.62, 0, radius * 0.86, radius * 0.62);
    ctx.closePath();
    ctx.fillStyle = flash ?? color;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.fill();
    if (!flash) this.shadeHood(ctx, { radius, shade, light, point, angle });
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(radius * 0.86, radius * 0.62);
    ctx.quadraticCurveTo(radius * 1.24, 0, radius * 0.86, -radius * 0.62);
    ctx.quadraticCurveTo(radius * 0.3, 0, radius * 0.86, radius * 0.62);
    ctx.closePath();
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = flash ?? '#0c0809';
    ctx.fill();
    if (!flash) this.renderFace(ctx, radius, { mood, wild, time });
    ctx.restore();
    ctx.restore();
  }

  shadeHood(ctx, { radius, shade, light, point, angle }) {
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = shade;
    ctx.lineWidth = 2;
    for (const side of [-1, 1]) {
      for (const share of [0.3, 0.68]) {
        ctx.beginPath();
        ctx.moveTo(radius * 0.7, side * radius * share * 0.8);
        ctx.quadraticCurveTo(-radius * 0.3, side * radius * share * 1.1, -point * 1.2, side);
        ctx.stroke();
      }
    }
    ctx.rotate(LIGHT - angle);
    ctx.strokeStyle = light;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.74, -0.7, 0.7);
    ctx.stroke();
    ctx.restore();
  }

  renderFace(ctx, radius, { mood, wild, time }) {
    const { eyes, bandage, one, glow } = this.settings.face;
    const { wild: look } = REAPER_BODY;
    const wide = [2.1, 2.2, 2.7, 3.2][Math.max(0, mood)];
    const color = wild > 0 ? look.eyes : eyes;
    ctx.save();
    if (one || wild > 0) {
      ctx.shadowColor = wild > 0 ? look.trail : glow;
      ctx.shadowBlur = 9;
    }
    ctx.fillStyle = color;
    const sides = one || wild > 0 ? [-1] : [-1, 1];
    for (const side of sides) {
      ctx.save();
      ctx.translate(radius * 0.84, side * radius * 0.3);
      ctx.rotate(side * (mood < 0 ? -0.5 : 0.18));
      ctx.beginPath();
      if (mood < 0) ctx.rect(-1, -2.6, 2, 5.2);
      else ctx.ellipse(0, 0, wide * 0.72, wide, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    if (one || wild > 0) {
      ctx.strokeStyle = bandage;
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(radius * 0.72, radius * 0.1);
      ctx.lineTo(radius * 0.92, radius * 0.56);
      ctx.stroke();
    }
    if (mood <= 0) return;
    const open = [0, 0.8, 1.4, 2.4][mood] * (1 + 0.25 * Math.sin(time * 26));
    ctx.fillStyle = '#efe6d8';
    ctx.beginPath();
    const steps = 8;
    const span = [0, 0.26, 0.36, 0.46][mood];
    for (let index = 0; index <= steps; index++) {
      const at = -span + (span * 2 * index) / steps;
      const far = radius * 1.08 + (index % 2 ? open : 0);
      ctx.lineTo(Math.cos(at) * far, Math.sin(at) * far);
    }
    for (let index = steps; index >= 0; index--) {
      const at = -span + (span * 2 * index) / steps;
      const far = radius * 1.08 - (index % 2 ? open * 0.4 : open);
      ctx.lineTo(Math.cos(at) * far, Math.sin(at) * far);
    }
    ctx.closePath();
    ctx.fill();
  }
}
