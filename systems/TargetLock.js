import { TARGET_LOCK } from '../data/reaper/combat.js';

const TAU = Math.PI * 2;

export class TargetLock {
  constructor(settings = TARGET_LOCK) {
    this.settings = settings;
    this.reset();
  }

  reset() {
    this.target = null;
    this.pointed = null;
    this.pointedAt = 0;
    this.age = 0;
    this.turn = 0;
    this.full = 0;
    this.fullFor = 0;
  }

  static gap(player, enemy) {
    return Math.hypot(enemy.x - player.x, enemy.y - player.y) - enemy.radius;
  }

  static canTake(enemy) {
    return enemy.alive && !enemy.intangible && !enemy.sheltered;
  }

  update(player, point, world, clock) {
    const { leave } = this.settings;
    if (this.target && (!TargetLock.canTake(this.target) || !world.enemies.includes(this.target) || TargetLock.gap(player, this.target) > leave)) this.target = null;
    const pointed = this.pointedOut(player, point, world, clock);
    if (pointed) this.take(pointed);
    else if (!this.target) this.take(this.choose(player, world));
  }

  pointedOut(player, point, world, clock) {
    const { point: slack, pointFor, leave } = this.settings;
    const off = (enemy) => Math.hypot(enemy.x - point.x, enemy.y - point.y) - enemy.radius;
    const under = world.enemies.filter((enemy) => TargetLock.canTake(enemy) && off(enemy) <= slack && TargetLock.gap(player, enemy) <= leave).sort((a, b) => off(a) - off(b))[0] ?? null;
    if (under !== this.pointed) {
      this.pointed = under;
      this.pointedAt = clock;
    }
    return under && under !== this.target && clock - this.pointedAt >= pointFor ? under : null;
  }

  choose(player, world) {
    const { take, fighting } = this.settings;
    const near = world.enemies.filter((enemy) => TargetLock.canTake(enemy) && TargetLock.gap(player, enemy) <= take);
    const cost = (enemy) => TargetLock.gap(player, enemy) - (enemy.fearless ? take : 0) - (['windup', 'chasing', 'recovery', 'staggered', 'busy'].includes(enemy.state) ? fighting : 0);
    return near.reduce((best, enemy) => (best === null || cost(enemy) < cost(best) ? enemy : best), null);
  }

  take(enemy) {
    if (enemy === this.target) return;
    this.target = enemy;
    this.age = 0;
  }

  updateRealtime(realDt, full = false) {
    this.full += ((full ? 1 : 0) - this.full) * (1 - Math.exp(-this.settings.marker.full.rate * realDt));
    this.fullFor = full ? this.fullFor + realDt : 0;
    this.age += realDt;
    this.turn += realDt * this.settings.marker.turn;
  }

  render(ctx) {
    const { target } = this;
    if (!target?.alive) return;
    const { marker } = this.settings;
    const { ink, color, pop, grow, opacity, full } = marker;
    const [gap, arm, line] = ['gap', 'arm', 'line'].map((key) => marker[key] + (full[key] - marker[key]) * this.full);
    const shown = Math.min(1, this.age / pop);
    const beat = this.fullFor > 0 ? full.kick * Math.exp(-this.fullFor * 9) + full.swell * Math.exp(-((this.fullFor % full.beat) / full.beat) * 7) : 0;
    const reach = target.radius + gap + beat + grow * (1 - shown) ** 2;
    ctx.save();
    ctx.translate(target.x, target.y);
    ctx.rotate(Math.sin(this.turn * TAU) * 0.06);
    ctx.globalAlpha *= opacity * shown;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const [stroke, width] of [[ink, line + 3], [color, line]]) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.beginPath();
      for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        ctx.moveTo(x * reach, y * (reach - arm));
        ctx.lineTo(x * reach, y * reach);
        ctx.lineTo(x * (reach - arm), y * reach);
      }
      ctx.stroke();
    }
    if (this.fullFor > 0) this.renderDrips(ctx, reach, full.drip);
    ctx.restore();
  }

  renderDrips(ctx, reach, { rate, long, size, ink, color }) {
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = ink;
    ctx.fillStyle = color;
    for (const [index, [x, y]] of [[-1, 1], [1, 1], [-1, -1], [1, -1]].entries()) {
      const share = (this.fullFor * rate + index * 0.31) % 1;
      const wide = size * Math.min(1, share * 5) * (1 - share * 0.35);
      ctx.globalAlpha = this.full * Math.min(1, (1 - share) * 2.5);
      ctx.beginPath();
      ctx.ellipse(x * reach, y * reach + 4 + share * share * long, wide * 0.8, wide * (1.1 + share), 0, 0, TAU);
      ctx.stroke();
      ctx.fill();
    }
  }
}
