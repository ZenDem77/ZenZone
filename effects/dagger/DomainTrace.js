import { DAGGER_TRACE } from '../../data/dagger/place.js';
import { ChainLine } from '../../entities/dagger/ChainLine.js';
import { DaggerPose } from '../../entities/dagger/DaggerPose.js';
import { Easing } from '../../cinematics/Easing.js';
import { BoltArt } from './BoltArt.js';

const TAU = Math.PI * 2;
const { lines: LINES, binds: BINDS, shades: SHADES, hoist: HOIST } = DAGGER_TRACE;

export class DomainTrace {
  constructor() {
    this.reset();
  }

  reset() {
    this.lines = [];
    this.binds = [];
    this.shades = [];
    this.hoisted = null;
    this.level = 0;
    this.time = 0;
    this.standing = 1;
  }

  line(from, to, seed) {
    const { points } = BoltArt.strike({ x: from.x, y: from.y }, { x: to.x, y: to.y }, { seed });
    this.lines = [...this.lines, { points, age: 0 }].slice(-LINES.most);
  }

  bind(target, angle) {
    this.binds = [...this.binds, { target, angle, age: 0 }].slice(-BINDS.most);
  }

  hoist(target) {
    this.hoisted = { target, age: 0 };
  }

  liftOf(enemy) {
    const { hoisted } = this;
    if (!hoisted || hoisted.target !== enemy || enemy.isBody || enemy.swims) return 0;
    const { up, stay, down, high } = HOIST;
    const { age } = hoisted;
    if (age < up) return high * Easing.out(age / up);
    return high * (1 - Easing.clamp01((age - up - stay) / down) ** 2);
  }

  grow(level, player) {
    const { target } = player.lock;
    if (level <= this.level) return;
    for (; target && this.level < level; this.level++) this.stand(player, target);
  }

  stand(player, target) {
    const { poses } = player.shadows;
    const { center, settings } = player.domain;
    const reach = target.radius + SHADES.far;
    for (let index = 0; index < SHADES.each && this.shades.length < SHADES.most; index++) {
      const place = this.shades.length;
      const angle = SHADES.first + ((place * SHADES.step) % SHADES.most) * (TAU / SHADES.most);
      const at = { x: target.x + Math.cos(angle) * reach, y: target.y + Math.sin(angle) * reach, radius: player.radius };
      const { id, time } = poses[(poses.length - 1 - index + SHADES.most) % Math.max(1, poses.length)] ?? SHADES.pose;
      this.shades.push({ at, target, facing: angle + Math.PI, pose: { ...DaggerPose.at(id, time), look: 0, pace: 0 }, age: -index * SHADES.apart, shown: Math.hypot(at.x - center.x, at.y - center.y) < settings.radius - player.radius });
    }
  }

  update(realDt) {
    this.time += realDt;
    for (const mark of [...this.lines, ...this.binds, ...this.shades]) mark.age += realDt;
    this.binds = this.binds.filter(({ target }) => target.alive);
    this.shades = this.shades.filter(({ target }) => target.alive);
    if (!this.hoisted) return;
    this.hoisted.age += realDt;
    if (this.hoisted.age > HOIST.up + HOIST.stay + HOIST.down) this.hoisted = null;
  }

  under(ctx, figure, strength) {
    const alpha = ctx.globalAlpha * strength;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    this.renderLines(ctx, alpha);
    this.renderShades(ctx, figure, alpha);
    this.renderFoot(ctx, alpha);
    ctx.globalAlpha = alpha;
    this.binds.forEach((bind) => this.renderStake(ctx, bind));
    ctx.restore();
  }

  renderLines(ctx, alpha) {
    const { glow, core, fresh } = LINES;
    for (const { points, age } of this.lines) {
      const young = Math.max(0, 1 - age / fresh.time) ** 2;
      for (const { color, wide, opacity, grow } of [glow, core]) {
        ctx.globalAlpha = alpha * Math.min(1, opacity + grow * this.level + fresh.more * young);
        BoltArt.line(ctx, points, wide, color);
      }
    }
  }

  renderShades(ctx, figure, alpha) {
    if (this.standing <= 0) return;
    const { opacity, rise, look } = SHADES;
    for (const { at, facing, pose, age, shown } of this.shades) {
      const share = Easing.out(Easing.clamp01(age / rise));
      if (share <= 0 || !shown) continue;
      ctx.globalAlpha = alpha;
      figure.renderShade(ctx, { ...at, y: at.y + 12 * (1 - share) }, pose, facing, { ...look, opacity: opacity * share * this.standing });
    }
  }

  renderFoot(ctx, alpha) {
    if (!this.hoisted) return;
    const { target } = this.hoisted;
    const share = this.liftOf(target) / HOIST.high;
    if (share <= 0) return;
    ctx.globalAlpha = alpha * HOIST.shade.opacity * share;
    ctx.fillStyle = HOIST.shade.color;
    ctx.beginPath();
    ctx.ellipse(target.x, target.y + target.radius * 0.8, target.radius, target.radius * 0.4, 0, 0, TAU);
    ctx.fill();
  }

  renderStake(ctx, { target, angle, age }) {
    const { long, fly, size, spacing, colors, tight, stake } = BINDS;
    const share = Easing.out(Easing.clamp01(age / fly));
    const lift = this.liftOf(target);
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    const from = { x: target.x + cos * target.radius * 0.8, y: target.y + sin * target.radius * 0.8 - lift };
    const to = { x: target.x + cos * (target.radius + long * share), y: target.y + sin * (target.radius + long * share) };
    const shaken = Math.sin(age * tight.rate) * tight.size * Math.exp(-age * tight.calm);
    const middle = { x: (from.x + to.x) / 2 - sin * shaken, y: (from.y + to.y) / 2 + cos * shaken };
    if (share >= 1) {
      ctx.fillStyle = stake.color;
      ctx.beginPath();
      ctx.ellipse(to.x, to.y, stake.long, stake.wide, 0, 0, TAU);
      ctx.fill();
    }
    ChainLine.along(ctx, ChainLine.curve(from, middle, to), Math.max(2, Math.round(Math.hypot(to.x - from.x, to.y - from.y) / spacing)), size, this.level > 0 ? colors.bright : colors.plain);
  }

  over(ctx, strength) {
    const { loops, size, spacing, colors } = BINDS;
    const drawn = new Map();
    ctx.save();
    ctx.globalAlpha *= strength;
    for (const { target, age } of this.binds) {
      const index = drawn.get(target) ?? 0;
      drawn.set(target, index + 1);
      if (index >= loops.tilts.length) continue;
      const share = Easing.out(Easing.clamp01((age - BINDS.fly * 0.5) / loops.time));
      if (share <= 0) continue;
      const wide = target.radius * loops.wide;
      const tilt = loops.tilts[index];
      ctx.save();
      ctx.translate(target.x, target.y - this.liftOf(target) + target.radius * loops.down[index]);
      ctx.rotate(tilt);
      ChainLine.along(ctx, (t) => ({ x: -Math.cos(t * Math.PI) * wide, y: Math.sin(t * Math.PI) * wide * loops.flat }), Math.max(4, Math.round((wide * 2.4) / spacing)), size, colors.bright, { from: 0, to: share });
      ctx.restore();
    }
    ctx.restore();
  }
}
