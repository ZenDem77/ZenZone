import { CONFIG } from '../../data/config.js';
import { KATANA_BODY, KATANA_FIGURES } from '../../data/katana/figure.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { MoonShape } from '../../render/MoonShape.js';
import { ClothStrip } from './ClothStrip.js';
import { KatanaBlade } from './KatanaBlade.js';
import { KatanaMotion } from './KatanaMotion.js';

const TAU = Math.PI * 2;
const SHOULDER = { x: 1, y: 15.5 };
const LIGHT = -2.2;
const { ink: INK } = KATANA_BODY;

export class KatanaFigure {
  constructor() {
    this.wear(null);
  }

  wear(id) {
    this.id = KATANA_FIGURES[id] ? id : 'base';
    this.settings = KATANA_FIGURES[this.id];
    this.cloth = this.settings.cloth.map((strip) => new ClothStrip(strip));
    this.tail = this.settings.hair?.tail ? new ClothStrip(this.settings.hair.tail) : null;
    const { hat } = this.settings;
    const random = new SeededRandom(hat?.seed ?? 1);
    this.straw = Array.from({ length: hat?.lines ?? 0 }, (_, index) => ({ angle: ((index + random.range(-0.25, 0.25)) / hat.lines) * TAU, from: random.range(0.1, 0.32), to: random.range(0.82, 1), width: random.range(0.7, 1.5) }));
  }

  still(dx = 0, dy = 0) {
    return Object.assign(Object.create(KatanaFigure.prototype), this, { cloth: this.cloth.map((strip) => strip.still(dx, dy)), tail: this.tail?.still(dx, dy) ?? null });
  }

  reset() {
    [...this.cloth, this.tail].forEach((strip) => strip?.reset());
  }

  static turn({ x, y }, angle) {
    return { x: x * Math.cos(angle) - y * Math.sin(angle), y: x * Math.sin(angle) + y * Math.cos(angle) };
  }

  frame(body, pose, facing) {
    const lean = KatanaFigure.turn({ x: pose.leanX, y: pose.leanY }, facing);
    return { x: body.x + lean.x, y: body.y + lean.y };
  }

  headFrame(center, pose, facing) {
    const angle = facing + pose.look * 0.92 + pose.turn * 0.12;
    const forward = 2.2 + pose.leanX * 0.22;
    return { x: center.x + Math.cos(angle) * forward, y: center.y + Math.sin(angle) * forward, angle };
  }

  update(dt, body, pose, facing, time, wind) {
    const center = this.frame(body, pose, facing);
    const torso = facing + pose.turn;
    const shape = { ...center, radius: body.radius };
    for (const strip of this.cloth) {
      const at = KatanaFigure.turn({ x: strip.settings.at[0], y: strip.settings.at[1] }, torso);
      strip.update(dt, { x: center.x + at.x, y: center.y + at.y }, torso + Math.PI, shape, time, wind);
    }
    if (!this.tail) return;
    const head = this.headFrame(center, pose, facing);
    const at = KatanaFigure.turn({ x: this.tail.settings.at[0], y: this.tail.settings.at[1] }, head.angle);
    this.tail.update(dt, { x: head.x + at.x, y: head.y + at.y }, head.angle + Math.PI, { ...shape, radius: body.radius * 0.7 }, time, wind);
  }

  bladeFrame(pose) {
    const { length, handle } = this.settings.blade;
    const grip = handle.length * 0.46;
    const sheathed = {
      x: pose.sayaX - Math.cos(pose.sayaAngle) * pose.out * length,
      y: pose.sayaY - Math.sin(pose.sayaAngle) * pose.out * length,
      angle: pose.sayaAngle,
    };
    const angle = sheathed.angle + KatanaMotion.between(sheathed.angle, pose.blade) * pose.free;
    const held = { x: pose.handX + Math.cos(pose.blade) * grip, y: pose.handY + Math.sin(pose.blade) * grip };
    const at = { x: sheathed.x + (held.x - sheathed.x) * pose.free, y: sheathed.y + (held.y - sheathed.y) * pose.free };
    const onHandle = Math.max(pose.free, Math.min(1, pose.out * 14));
    const palm = { x: at.x - Math.cos(angle) * grip, y: at.y - Math.sin(angle) * grip };
    return { ...at, angle, shown: pose.free > 0.02 ? 1 : pose.out, hand: { x: pose.handX + (palm.x - pose.handX) * onHandle, y: pose.handY + (palm.y - pose.handY) * onHandle } };
  }

  along(body, pose, facing, share) {
    const { length } = this.settings.blade;
    const blade = this.bladeFrame(pose);
    const reach = share * length * (1 - pose.rise * 0.62);
    const local = { x: blade.x + Math.cos(blade.angle) * reach, y: blade.y + Math.sin(blade.angle) * reach };
    const center = this.frame(body, pose, facing);
    const at = KatanaFigure.turn(local, facing);
    return { x: center.x + at.x, y: center.y + at.y };
  }

  mouthOf(body, pose, facing) {
    const center = this.frame(body, pose, facing);
    const at = KatanaFigure.turn({ x: pose.sayaX, y: pose.sayaY }, facing);
    return { x: center.x + at.x, y: center.y + at.y };
  }

  render(ctx, body, pose, facing, options) {
    const { unarmed = false, color, flash = null, moon = null, lag = { x: 0, y: 0 }, time = 0 } = options;
    const center = this.frame(body, pose, facing);
    const blade = this.bladeFrame(pose);
    const tint = { color: flash ?? color, flash };
    const local = (draw, angle = facing) => {
      ctx.save();
      ctx.translate(center.x, center.y);
      ctx.rotate(angle);
      draw();
      ctx.restore();
    };
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    this.renderFeet(ctx, body, pose, facing);
    if (this.settings.halo) this.renderHalo(ctx, center, facing + pose.turn, time);
    if (!unarmed) local(() => this.renderSheath(ctx, pose));
    if (!unarmed && pose.free <= 0.5) local(() => this.renderKatana(ctx, blade, pose, options));
    this.cloth.forEach((strip) => strip.render(ctx, tint));
    moon?.(ctx);
    local(() => {
      this.renderArm(ctx, KatanaFigure.turn({ x: SHOULDER.x, y: -SHOULDER.y }, pose.turn), { x: pose.leftX, y: pose.leftY }, -5, { x: 0, y: 0 }, tint);
      this.renderArm(ctx, KatanaFigure.turn(SHOULDER, pose.turn), unarmed ? { x: pose.handX, y: pose.handY } : blade.hand, 6, lag, tint);
    });
    local(() => this.renderBody(ctx, body.radius, pose, facing, tint, options));
    this.tail?.render(ctx, tint);
    this.renderHead(ctx, center, pose, facing, tint);
    if (!unarmed && pose.free > 0.5) local(() => {
      this.renderKatana(ctx, blade, pose, options);
      this.renderHand(ctx, blade.hand, tint);
    });
  }

  renderFeet(ctx, body, pose, facing) {
    const { color, sole } = this.settings.foot;
    for (const [x, y] of [[pose.footLX, pose.footLY], [pose.footRX, pose.footRY]]) {
      const at = KatanaFigure.turn({ x: x * 1.12, y: y * 1.12 }, facing);
      ctx.save();
      ctx.translate(body.x + at.x, body.y + at.y);
      ctx.rotate(facing + pose.turn * 0.35);
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.ellipse(3, 0, 12.6, 7.4, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = sole;
      ctx.beginPath();
      ctx.ellipse(3, 0, 10.4, 5.2, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(2, -4.8);
      ctx.lineTo(9, 0);
      ctx.lineTo(2, 4.8);
      ctx.stroke();
      ctx.restore();
    }
  }

  renderHalo(ctx, center, torso, time) {
    const { radius, back, color, edge, line, gaps, spin } = this.settings.halo;
    ctx.save();
    ctx.translate(center.x - Math.cos(torso) * back, center.y - Math.sin(torso) * back);
    ctx.rotate(torso + Math.sin(time * spin * TAU) * 0.14);
    [[edge, line + 3.4, 0.5], [color, line, 1]].forEach(([stroke, width, opacity]) => {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.globalAlpha = opacity;
      let from = gaps[0][0] + gaps[0][1];
      gaps.forEach((_, index) => {
        const [start, size] = gaps[(index + 1) % gaps.length];
        const to = index === gaps.length - 1 ? start + TAU : start;
        ctx.beginPath();
        ctx.arc(0, 0, radius, from, to);
        ctx.stroke();
        from = start + size;
      });
    });
    ctx.restore();
  }

  renderSheath(ctx, pose) {
    ctx.save();
    ctx.translate(pose.sayaX, pose.sayaY);
    ctx.rotate(pose.sayaAngle);
    KatanaBlade.renderSheath(ctx, this.settings.blade, { edge: -1 });
    ctx.restore();
  }

  renderKatana(ctx, blade, pose, { glint = null, light = 0 }) {
    const sheathed = pose.free <= 0.5;
    ctx.save();
    ctx.translate(blade.x, blade.y);
    ctx.rotate(blade.angle);
    if (sheathed && blade.shown < 0.98) {
      ctx.beginPath();
      ctx.rect(-60, -60, 60 + this.settings.blade.length * Math.max(blade.shown, 0) + 1, 120);
      ctx.clip();
    }
    const grow = 1 + pose.rise * 0.16;
    ctx.scale(grow, grow);
    KatanaBlade.render(ctx, this.settings.blade, { edge: sheathed ? -1 : pose.edge, rise: pose.rise, shown: sheathed ? Math.max(0.03, blade.shown) : 1, glint, light: Math.max(light, this.settings.glow ?? 0) });
    ctx.restore();
  }

  renderArm(ctx, from, to, bend, lag, { flash }) {
    const { color, shade, cuff } = this.settings.sleeve;
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const length = Math.hypot(dx, dy) || 1;
    const nx = -dy / length;
    const ny = dx / length;
    const wrist = { x: to.x - (dx / length) * 4, y: to.y - (dy / length) * 4 };
    const mid = { x: (from.x + wrist.x) / 2 + nx * bend, y: (from.y + wrist.y) / 2 + ny * bend };
    const drag = { x: Math.max(-9, Math.min(9, -lag.x)), y: Math.max(-9, Math.min(9, -lag.y)) };
    const wide = 8.6;
    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(from.x + nx * 7.5, from.y + ny * 7.5);
      ctx.quadraticCurveTo(mid.x + nx * 7.5, mid.y + ny * 7.5, wrist.x + nx * wide + drag.x, wrist.y + ny * wide + drag.y);
      ctx.lineTo(wrist.x - nx * wide + drag.x, wrist.y - ny * wide + drag.y);
      ctx.quadraticCurveTo(mid.x - nx * 7.5, mid.y - ny * 7.5, from.x - nx * 7.5, from.y - ny * 7.5);
      ctx.closePath();
    };
    trace();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5.6;
    ctx.stroke();
    ctx.fillStyle = flash ?? color;
    ctx.fill();
    ctx.strokeStyle = flash ?? shade;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(from.x - nx * 2, from.y - ny * 2);
    ctx.quadraticCurveTo(mid.x - nx * 3, mid.y - ny * 3, wrist.x - nx * 3 + drag.x * 0.7, wrist.y - ny * 3 + drag.y * 0.7);
    ctx.stroke();
    ctx.strokeStyle = flash ?? cuff;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(wrist.x + nx * (wide - 1.4) + drag.x, wrist.y + ny * (wide - 1.4) + drag.y);
    ctx.lineTo(wrist.x - nx * (wide - 1.4) + drag.x, wrist.y - ny * (wide - 1.4) + drag.y);
    ctx.stroke();
    this.renderHand(ctx, to, { flash });
  }

  renderHand(ctx, { x, y }, { flash }) {
    ctx.fillStyle = flash ?? this.settings.hand;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }

  renderBody(ctx, radius, pose, facing, { color, flash }, { outline, streak = null }) {
    const { shade, light, collar, sash } = this.settings.body;
    const { plate } = this.settings;
    ctx.save();
    if (streak !== null) {
      ctx.rotate(streak - facing);
      ctx.scale(KATANA_BODY.streak.along, KATANA_BODY.streak.across);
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
      ctx.strokeStyle = sash;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, radius - 1.6, 2.35, TAU - 2.35);
      ctx.stroke();
      ctx.strokeStyle = collar;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-9, 13);
      ctx.quadraticCurveTo(8, 14, 23, 2);
      ctx.moveTo(-9, -13);
      ctx.quadraticCurveTo(9, -13, 22, 5);
      ctx.stroke();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    ctx.strokeStyle = outline?.color ?? INK;
    ctx.lineWidth = outline?.width ?? CONFIG.player.outlineWidth;
    ctx.stroke();
    ctx.restore();
    if (plate) this.renderPlate(ctx, plate, pose, flash);
  }

  paint(ctx, radius, angle) {
    const { collar, light } = this.settings.body;
    ctx.save();
    ctx.rotate(angle);
    ctx.lineCap = 'round';
    [[light, 6.4, 1.4], [collar, 3.6, 0]].forEach(([color, width, shift]) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(-radius * 0.4, radius * 0.56 + shift);
      ctx.quadraticCurveTo(radius * 0.36, radius * 0.56 + shift, radius * 1.02, -radius * 0.1);
      ctx.moveTo(-radius * 0.4, -radius * 0.56 - shift);
      ctx.quadraticCurveTo(radius * 0.36, -radius * 0.56 - shift, radius * 1.02, radius * 0.16);
      ctx.stroke();
    });
    ctx.restore();
  }

  renderPlate(ctx, { at, radius, color, shade, light }, pose, flash) {
    ctx.save();
    ctx.rotate(pose.turn);
    ctx.translate(at[0], at[1]);
    ctx.fillStyle = flash ?? color;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 1.25, radius * 0.82, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    if (!flash) {
      ctx.lineWidth = 1.8;
      [[shade, 0.55], [shade, 0.1], [light, -0.35]].forEach(([stroke, y]) => {
        ctx.strokeStyle = stroke;
        ctx.beginPath();
        ctx.moveTo(-radius * 0.95, y * radius * 0.8);
        ctx.quadraticCurveTo(0, (y + 0.34) * radius * 0.8, radius * 0.95, y * radius * 0.8);
        ctx.stroke();
      });
    }
    ctx.restore();
  }

  renderHead(ctx, center, pose, facing, tint) {
    const { x, y, angle } = this.headFrame(center, pose, facing);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    if (this.settings.head === 'hat') this.renderHat(ctx, this.settings.hat, angle, tint);
    else this.renderHair(ctx, this.settings.hair, angle, tint);
    ctx.restore();
  }

  renderHat(ctx, { radius, color, shade, light, rim }, angle, { flash }) {
    ctx.fillStyle = flash ?? color;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0.14, TAU - 0.2);
    ctx.lineTo(radius * 0.8, -1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (flash) return;
    ctx.save();
    ctx.clip();
    ctx.save();
    ctx.rotate(LIGHT - angle);
    ctx.globalAlpha *= 0.62;
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, radius, 1.75, TAU - 1.75);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha /= 0.62;
    ctx.globalAlpha *= 0.75;
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, radius, -0.55, 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = rim;
    ctx.globalAlpha *= 0.55;
    for (const { angle: at, from, to, width } of this.straw) {
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(Math.cos(at) * from * radius, Math.sin(at) * from * radius);
      ctx.lineTo(Math.cos(at) * to * radius, Math.sin(at) * to * radius);
      ctx.stroke();
    }
    ctx.lineWidth = 1.1;
    [0.44, 0.76].forEach((share) => {
      ctx.beginPath();
      ctx.arc(0, 0, radius * share, 0, TAU);
      ctx.stroke();
    });
    ctx.restore();
    ctx.fillStyle = rim;
    ctx.beginPath();
    ctx.arc(0, 0, 2, 0, TAU);
    ctx.fill();
  }

  renderHair(ctx, { radius, color, shade, light, tie, pin }, angle, { flash }) {
    ctx.fillStyle = flash ?? color;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(radius * 0.98, 2);
    ctx.quadraticCurveTo(radius * 1.05, radius * 0.72, radius * 0.3, radius * 0.96);
    ctx.quadraticCurveTo(-radius * 0.7, radius * 1.02, -radius * 1.02, radius * 0.16);
    ctx.lineTo(-radius * 1.02, -radius * 0.16);
    ctx.quadraticCurveTo(-radius * 0.7, -radius * 1.02, radius * 0.3, -radius * 0.96);
    ctx.quadraticCurveTo(radius * 1.02, -radius * 0.7, radius * 1.06, -4);
    ctx.lineTo(radius * 0.72, -1.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (flash) return;
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = shade;
    ctx.lineWidth = 1.7;
    for (const side of [-1, 1]) {
      for (const share of [0.28, 0.62, 0.9]) {
        ctx.beginPath();
        ctx.moveTo(radius, side * radius * share * 0.5);
        ctx.quadraticCurveTo(0, side * radius * share * 1.2, -radius, side * 1.5);
        ctx.stroke();
      }
    }
    ctx.rotate(LIGHT - angle);
    ctx.strokeStyle = light;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.66, -0.7, 0.62);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = tie;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-radius - 3, -5, 5, 10, 2);
    ctx.fill();
    ctx.stroke();
    if (!pin) return;
    ctx.save();
    ctx.translate(-radius * 0.35, -radius * 0.72);
    ctx.rotate(0.5);
    MoonShape.trace(ctx, 5.4, 0.3);
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.fillStyle = pin;
    ctx.fill();
    ctx.restore();
  }
}
