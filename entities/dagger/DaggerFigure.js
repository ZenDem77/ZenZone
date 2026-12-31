import { DAGGER_BODY, DAGGER_FIGURES } from '../../data/dagger/figure.js';
import { UmbraWings } from '../../cinematics/dagger/UmbraWings.js';
import { BoltArt } from '../../effects/dagger/BoltArt.js';
import { Comfort } from '../../systems/Comfort.js';
import { BurningScarf } from './BurningScarf.js';
import { ChainLine } from './ChainLine.js';
import { DaggerBlades } from './DaggerBlades.js';
import { HandChain } from './HandChain.js';
import { ShadowHair } from './ShadowHair.js';

const TAU = Math.PI * 2;
const SHOULDER = 17;
const LIGHT = -2.2;
const RUN = 220;
const SCARF_TURN = 0.3;

export class DaggerFigure {
  constructor() {
    this.wear(null);
  }

  wear(id) {
    this.id = DAGGER_FIGURES[id] ? id : 'base';
    this.settings = DAGGER_FIGURES[this.id];
    this.hair = new ShadowHair(this.settings.hair);
    this.scarf = new BurningScarf(this.settings.scarf);
    this.chain = new HandChain(this.settings.chain);
    this.hairClock ??= 0;
    this.stream = { x: 0, y: 0 };
    this.last = null;
  }

  still(dx = 0, dy = 0) {
    return Object.assign(Object.create(DaggerFigure.prototype), this, { scarf: this.scarf.still(dx, dy), chain: this.chain.still(dx, dy) });
  }

  reset() {
    this.scarf.reset();
    this.chain.reset();
    this.stream = { x: 0, y: 0 };
    this.last = null;
  }

  static turn({ x, y }, angle) {
    return { x: x * Math.cos(angle) - y * Math.sin(angle), y: x * Math.sin(angle) + y * Math.cos(angle) };
  }

  frame(body, pose, facing) {
    const lean = DaggerFigure.turn({ x: pose.leanX, y: pose.leanY }, facing);
    return { x: body.x + lean.x, y: body.y + lean.y };
  }

  headFrame(center, pose, facing) {
    const angle = facing + (pose.look ?? 0) * 0.92 + pose.turn * 0.12;
    const forward = DAGGER_BODY.head.forward + pose.tip;
    return { x: center.x + Math.cos(angle) * forward, y: center.y + Math.sin(angle) * forward, angle };
  }

  update(dt, body, pose, facing, time, wind) {
    const center = this.frame(body, pose, facing);
    const torso = facing + pose.turn;
    const place = (x, y, angle = facing) => {
      const at = DaggerFigure.turn({ x, y }, angle);
      return { x: center.x + at.x, y: center.y + at.y };
    };
    this.blow(dt, center);
    const { at, turn } = this.scarf.settings;
    this.scarf.update(dt, place(at[0], at[1], torso), facing + pose.turn * SCARF_TURN + Math.PI - turn, { ...center, radius: body.radius }, time, wind);
    this.chain.update(dt, place(pose.rightX, pose.rightY), place(pose.chainX, pose.chainY), place(pose.leftX, pose.leftY));
  }

  blow(dt, center) {
    const { follow, speed } = DAGGER_BODY.hair;
    if (dt > 0 && this.last) {
      const [vx, vy] = [(center.x - this.last.x) / dt, (center.y - this.last.y) / dt];
      const pace = Math.hypot(vx, vy);
      const share = Math.min(1, pace / RUN) / (pace || 1);
      const step = 1 - Math.exp(-follow * dt);
      this.stream = { x: this.stream.x + (-vx * share - this.stream.x) * step, y: this.stream.y + (-vy * share - this.stream.y) * step };
    }
    this.last = center;
    this.hairClock += dt * (speed[0] + (speed[1] - speed[0]) * Math.min(1, Math.hypot(this.stream.x, this.stream.y)));
  }

  render(ctx, body, pose, facing, options = {}) {
    const { unarmed = false, flash = null, open = 0, bolts = [], climbing = [], strength = 1 } = options;
    const center = this.frame(body, pose, facing);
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
    if (open > 0) local(() => this.renderOpen(ctx, pose, options));
    const behind = pose.chainX < 0;
    if (!unarmed && behind) this.chain.render(ctx, { flash });
    this.scarf.render(ctx, { flash, clock: this.hairClock, ink: this.scarf.settings.ink });
    local(() => {
      this.renderArm(ctx, pose, -1, flash, unarmed);
      this.renderArm(ctx, pose, 1, flash, unarmed);
      this.renderBody(ctx, body.radius, pose, facing, options);
    });
    this.renderHead(ctx, center, pose, facing, options);
    if (!unarmed && !behind) this.chain.render(ctx, { flash });
    local(() => {
      bolts.forEach((bolt) => BoltArt.render(ctx, bolt, strength));
      if (!unarmed) this.renderBlades(ctx, pose, flash);
      climbing.forEach((climber) => this.renderClimb(ctx, pose, climber, strength));
      this.renderHand(ctx, pose.rightX, pose.rightY, flash);
      this.renderHand(ctx, pose.leftX, pose.leftY, flash);
    });
  }

  renderClimb(ctx, pose, { side, bolt, wait }, strength) {
    if (wait > 0) return;
    ctx.save();
    ctx.translate(pose[`${side}X`], pose[`${side}Y`]);
    ctx.rotate(pose[`${side}Blade`]);
    BoltArt.render(ctx, bolt, strength * Comfort.flash(1));
    ctx.restore();
  }

  renderFeet(ctx, body, pose, facing) {
    const { ink, foot } = this.settings;
    for (const [x, y, side] of [[pose.footLX, pose.footLY, -1], [pose.footRX, pose.footRY, 1]]) {
      const at = DaggerFigure.turn({ x: x + 4, y }, facing);
      ctx.save();
      ctx.translate(body.x + at.x, body.y + at.y);
      ctx.rotate(facing + pose.turn * 0.3 + side * 0.16);
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.ellipse(0, 0, 12.6, 7.4, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = foot;
      ctx.beginPath();
      ctx.ellipse(0, 0, 10.2, 5, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }

  renderOpen(ctx, pose, { open, time = 0 }) {
    const { open: shape, chain, body } = this.settings;
    if (!shape) return;
    const opacity = ctx.globalAlpha;
    const glow = ctx.createRadialGradient(0, 0, 12, 0, 0, shape.reach);
    glow.addColorStop(0, shape.aura[0]);
    glow.addColorStop(1, shape.aura[1]);
    ctx.globalAlpha = opacity * open;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, shape.reach, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = opacity;
    ctx.save();
    ctx.rotate(pose.turn);
    UmbraWings.render(ctx, { open, time, chain, edge: shape.ink, fill: body.shade });
    ctx.restore();
  }

  renderArm(ctx, pose, side, flash, unarmed) {
    const { inner, sleeve, line } = this.settings;
    const { wrap } = DAGGER_BODY.chain;
    const from = DaggerFigure.turn({ x: 0, y: side * SHOULDER }, pose.turn);
    const to = side > 0 ? { x: pose.rightX, y: pose.rightY } : { x: pose.leftX, y: pose.leftY };
    const middle = { x: (from.x + to.x) / 2 - 1, y: (from.y + to.y) / 2 + side * 5 };
    for (const [color, width] of [[inner, 12 + line], [flash ?? sleeve.shade, 10.5], [flash ?? sleeve.color, 7.5]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.quadraticCurveTo(middle.x, middle.y, to.x, to.y);
      ctx.stroke();
    }
    if (side < 0 || flash || unarmed) return;
    const pointAt = ChainLine.curve(from, middle, to);
    for (const at of wrap.at) {
      const point = pointAt(at);
      const next = pointAt(at + 0.02);
      ChainLine.link(ctx, point.x, point.y, Math.atan2(next.y - point.y, next.x - point.x) + Math.PI / 2, wrap.size, true, this.settings.chain);
    }
  }

  renderBody(ctx, radius, pose, facing, { color, flash = null, streak = null, open = 0 }) {
    const { ink, line, body, shoulders } = this.settings;
    ctx.save();
    if (streak !== null) {
      ctx.rotate(streak - facing);
      ctx.scale(DAGGER_BODY.streak.along, DAGGER_BODY.streak.across);
      ctx.rotate(facing - streak);
    }
    ctx.scale(pose.long, pose.wide);
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    ctx.fillStyle = flash ?? color;
    ctx.fill();
    if (!flash) this.shadeBody(ctx, radius, pose, facing, body);
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    ctx.strokeStyle = ink;
    ctx.lineWidth = line;
    ctx.stroke();
    this.brighten(ctx, open, line);
    if (!flash) {
      ctx.rotate(pose.turn);
      shoulders.forEach((side) => this.renderShoulder(ctx, side));
    }
    ctx.restore();
  }

  brighten(ctx, open, line) {
    if (open <= 0 || !this.settings.open) return;
    const opacity = ctx.globalAlpha;
    ctx.globalAlpha = opacity * open;
    ctx.strokeStyle = this.settings.open.ink;
    ctx.lineWidth = line;
    ctx.stroke();
    ctx.globalAlpha = opacity;
  }

  shadeBody(ctx, radius, pose, facing, { shade, light, strap, edge }) {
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
    ctx.lineWidth = edge.line;
    ctx.beginPath();
    ctx.arc(0, 0, radius - edge.inset, -0.8, 0.8);
    ctx.stroke();
    ctx.restore();
    ctx.rotate(pose.turn);
    ctx.strokeStyle = strap;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-20, -16);
    ctx.quadraticCurveTo(4, -8, 22, 14);
    ctx.stroke();
    ctx.restore();
  }

  renderShoulder(ctx, side) {
    const { inner, body, cuff } = this.settings;
    ctx.save();
    ctx.translate(-1, side * 18);
    ctx.beginPath();
    ctx.moveTo(-9, -side * 3);
    ctx.quadraticCurveTo(-7, side * 9, 3, side * 8.5);
    ctx.quadraticCurveTo(11, side * 6, 12, -side * 2);
    ctx.quadraticCurveTo(2, -side * 6, -9, -side * 3);
    ctx.closePath();
    ctx.strokeStyle = inner;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = body.strap;
    ctx.fill();
    ctx.strokeStyle = cuff;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-6, side * 3);
    ctx.quadraticCurveTo(0, side * 7, 8, side * 3);
    ctx.stroke();
    ctx.restore();
  }

  renderHead(ctx, center, pose, facing, { flash = null, share = 0, flare = 0, time = 0, open = 0, wired = false }) {
    const { ink, inner, head } = this.settings;
    const { radius, line } = DAGGER_BODY.head;
    const { x, y, angle } = this.headFrame(center, pose, facing);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    ctx.strokeStyle = inner;
    ctx.lineWidth = line;
    ctx.stroke();
    ctx.fillStyle = flash ?? head.skin;
    ctx.fill();
    if (!flash) this.renderMask(ctx, head.mask);
    const wind = DaggerFigure.turn(this.stream, -angle);
    this.hair.render(ctx, { share, flare, wind, clock: this.hairClock, flash, ink, out: pose.fall, wired });
    if (!flash) this.renderEyes(ctx, pose, time, open);
    this.hair.renderFringe(ctx, { clock: this.hairClock, flash, inner, wired });
    ctx.restore();
  }

  renderMask(ctx, color) {
    ctx.save();
    ctx.clip();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(4, -20);
    ctx.quadraticCurveTo(18.5, 0, 4, 20);
    ctx.lineTo(24, 20);
    ctx.lineTo(24, -20);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  renderEyes(ctx, { gaze, pace = 0 }, time, open) {
    const { eye } = this.settings.head;
    const { blink, x, y } = DAGGER_BODY.eye;
    const shut = time % blink.every < blink.lasts ? blink.least : 1;
    const wide = Math.min(shut, gaze) * (gaze > 1 ? gaze : 1);
    const trail = Math.max(pace, open) * 0.45;
    const opacity = ctx.globalAlpha;
    for (const side of [1, -1]) {
      ctx.save();
      ctx.translate(x, side * -y);
      ctx.rotate(side * 0.34);
      if (trail > 0.02) {
        ctx.globalAlpha = opacity * trail;
        ctx.fillStyle = eye;
        ctx.beginPath();
        ctx.moveTo(0, side * 2);
        ctx.quadraticCurveTo(-2, side * 9, -13, side * 12);
        ctx.quadraticCurveTo(-3, side * 6, 0, -side);
        ctx.fill();
        ctx.globalAlpha = opacity;
      }
      ctx.fillStyle = DAGGER_BODY.ink;
      ctx.beginPath();
      ctx.ellipse(0, 0, 3 * wide, 4.6, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = eye;
      ctx.beginPath();
      ctx.ellipse(0.2, 0, 1.8 * wide, 3.6, 0, 0, TAU);
      ctx.fill();
      if (wide > 0.6) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(0.4, -side * 0.6, 0.8, 1.2, 0, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  renderBlades(ctx, pose, flash) {
    const { blade, cuff, chain } = this.settings;
    const look = { blade, cuff, chain, ink: DAGGER_BODY.ink };
    if (pose.out < 0.5) DaggerBlades.render(ctx, look, { x: pose.rightX, y: pose.rightY, angle: pose.rightBlade, flash });
    DaggerBlades.render(ctx, look, { x: pose.leftX, y: pose.leftY, angle: pose.leftBlade, flash });
  }

  renderHand(ctx, x, y, flash) {
    const { hand, ink } = this.settings;
    ctx.beginPath();
    ctx.arc(x, y, 5.2, 0, TAU);
    ctx.fillStyle = flash ?? hand;
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }

  renderShade(ctx, body, pose, facing, { opacity = 1, share = 0, color = DAGGER_BODY.shade.color, eye = DAGGER_BODY.shade.eye, rim = null, steel = null } = {}) {
    ctx.save();
    ctx.globalAlpha *= opacity;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (rim) this.shadeParts(ctx, body, pose, facing, share, rim.color, rim.width);
    this.shadeParts(ctx, body, pose, facing, share, color);
    if (steel) this.shadeSteel(ctx, body, pose, facing, steel);
    if (eye) this.shadeEyes(ctx, this.headFrame(this.frame(body, pose, facing), pose, facing), eye);
    ctx.restore();
  }

  shadeSteel(ctx, body, pose, facing, color) {
    const center = this.frame(body, pose, facing);
    ctx.save();
    ctx.fillStyle = color;
    ctx.translate(center.x, center.y);
    ctx.rotate(facing);
    for (const [x, y, angle] of [[pose.rightX, pose.rightY, pose.rightBlade], [pose.leftX, pose.leftY, pose.leftBlade]]) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      DaggerBlades.traceBlade(ctx, this.settings.blade.length);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  shadeEyes(ctx, { x, y, angle }, color) {
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    for (const side of [1, -1]) {
      ctx.beginPath();
      ctx.ellipse(DAGGER_BODY.eye.x, side * DAGGER_BODY.eye.y, 1.6, 3.2, side * -0.34, 0, TAU);
      ctx.fill();
    }
  }

  shadeParts(ctx, body, pose, facing, share, color, grow = 0) {
    const center = this.frame(body, pose, facing);
    const { blade } = this.settings;
    const paint = () => {
      ctx.fill();
      if (grow === 0) return;
      ctx.lineWidth = grow * 2;
      ctx.stroke();
    };
    ctx.save();
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.translate(center.x, center.y);
    ctx.rotate(facing);
    for (const side of [1, -1]) {
      const [x, y, angle] = side > 0 ? [pose.rightX, pose.rightY, pose.rightBlade] : [pose.leftX, pose.leftY, pose.leftBlade];
      const from = DaggerFigure.turn({ x: 0, y: side * SHOULDER }, pose.turn);
      ctx.lineWidth = 13 + grow * 2;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.quadraticCurveTo((from.x + x) / 2 - 1, (from.y + y) / 2 + side * 5, x, y);
      ctx.stroke();
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      DaggerBlades.traceBlade(ctx, blade.length);
      paint();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.ellipse(0, 0, body.radius * pose.long + grow, body.radius * pose.wide + grow, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.save();
    const { x, y, angle } = this.headFrame(center, pose, facing);
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    this.hair.traceLayer(ctx, 0, { rise: this.hair.rise(share), wind: { x: 0, y: 0 }, clock: this.hairClock });
    paint();
    ctx.beginPath();
    ctx.arc(0, 0, DAGGER_BODY.head.radius + 1 + grow, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  paint(ctx, radius, angle) {
    ctx.save();
    ctx.rotate(angle);
    ctx.fillStyle = this.settings.head.mask;
    ctx.beginPath();
    ctx.ellipse(radius * 0.96, 0, radius * 0.42, radius * 0.8, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}
