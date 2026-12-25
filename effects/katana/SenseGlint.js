import { GlowDisc } from '../GlowDisc.js';

const DEGREES = Math.PI / 180;
const TAU = Math.PI * 2;
const SILVER = '#ece8fd';
const INK = '#130e26';
const clamp = (value) => Math.min(1, Math.max(0, value));
const out = (share) => 1 - (1 - clamp(share)) ** 3;

export class SenseGlint {
  constructor(player, enemy, type, settings, world) {
    this.world = world;
    this.player = player;
    this.enemy = enemy;
    this.settings = settings;
    this.kind = settings.kinds[type];
    this.age = 0;
    this.way = enemy.x > player.x ? 1 : -1;
    this.shown = 1;
    this.dismissed = false;
  }

  get alive() {
    return this.age < this.settings.life && this.enemy.alive && this.shown > 0;
  }

  dismiss() {
    this.dismissed = true;
  }

  update(realDt) {
    this.age += realDt;
    if (this.dismissed) this.shown = Math.max(0, this.shown - realDt / 0.08);
  }

  static envelope(age, { open, hold = 0, close }) {
    if (age < 0) return 0;
    if (age < open) return out(age / open);
    return 1 - clamp((age - open - hold) / close) ** 1.6;
  }

  static ray(ctx, long, wide) {
    ctx.moveTo(-long, 0);
    ctx.quadraticCurveTo(-long * 0.12, -wide * 0.4, 0, -wide);
    ctx.quadraticCurveTo(long * 0.12, -wide * 0.4, long, 0);
    ctx.quadraticCurveTo(long * 0.12, wide * 0.4, 0, wide);
    ctx.quadraticCurveTo(-long * 0.12, wide * 0.4, -long, 0);
  }

  static star(ctx, rays, long, wide) {
    ctx.beginPath();
    for (const { turn, long: share } of rays) {
      ctx.save();
      ctx.rotate(turn * DEGREES);
      SenseGlint.ray(ctx, long * share, wide * Math.min(1, share));
      ctx.restore();
    }
  }

  face() {
    const { x, y, angle, radius } = this.enemy;
    return { x: x + Math.cos(angle) * radius * 0.16, y: y + Math.sin(angle) * radius * 0.16 };
  }

  render() {}

  renderOver(ctx) {
    ctx.save();
    ctx.globalAlpha *= this.shown;
    const mouth = this.player.body.sheathMouth();
    this.renderThread(ctx, mouth);
    this.renderMouth(ctx, mouth);
    this.renderSweep(ctx);
    this.renderStar(ctx);
    this.renderMotes(ctx);
    ctx.restore();
    this.renderLabels(ctx, mouth);
  }

  renderLabels(ctx, from) {
    const { enemy, settings, world } = this;
    const dx = enemy.x - from.x;
    const dy = enemy.y - from.y;
    const near = ({ x, y }) => {
      const share = clamp(((x - from.x) * dx + (y - from.y) * dy) / (dx * dx + dy * dy || 1));
      return Math.hypot(from.x + dx * share - x, from.y + dy * share - y) < settings.labelGap;
    };
    ctx.save();
    world.enemies.filter((other) => other.alive && !other.intangible && (other === enemy || near(other.labelSpot()))).forEach((other) => other.renderStatus(ctx));
    ctx.restore();
  }

  threadPoints(from, to, start, end) {
    const { sag, ring, calm, points } = this.settings.thread;
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const bend = sag * Math.exp(-calm * this.age) * Math.cos(this.age * ring * TAU) * this.way;
    return Array.from({ length: points + 1 }, (_, index) => {
      const share = start + ((end - start) * index) / points;
      const bow = Math.sin(share * Math.PI) * bend;
      return { x: from.x + dx * share - dy * bow, y: from.y + dy * share + dx * bow, share: index / points };
    });
  }

  renderThread(ctx, mouth) {
    const { head, tail, sweep, width, glow, opacity } = this.settings.thread;
    const end = out(this.age / head);
    const start = clamp((this.age - tail) / sweep) ** 1.7;
    if (end - start < 0.01) return;
    const goal = this.face();
    const length = Math.hypot(goal.x - mouth.x, goal.y - mouth.y) || 1;
    const reach = Math.max(0, 1 - (this.enemy.radius * 0.55) / length);
    const points = this.threadPoints(mouth, goal, start * reach, end * reach);
    const paint = ctx.createLinearGradient(mouth.x, mouth.y, goal.x, goal.y);
    paint.addColorStop(0, `${SILVER}30`);
    paint.addColorStop(0.45, SILVER);
    paint.addColorStop(1, this.kind.color);
    const thin = 1 - start * 0.55;
    ctx.save();
    ctx.fillStyle = INK;
    ctx.globalAlpha *= 0.34;
    SenseGlint.ribbon(ctx, points, width * thin + 2.4);
    ctx.restore();
    ctx.save();
    ctx.fillStyle = paint;
    ctx.globalAlpha *= opacity;
    SenseGlint.ribbon(ctx, points, glow * thin);
    ctx.restore();
    ctx.fillStyle = paint;
    SenseGlint.ribbon(ctx, points, width * thin);
    const tip = points.at(-1);
    if (this.age < head * 1.5) GlowDisc.render(ctx, tip.x, tip.y, 17, '#ffffff', 0.85 * (1 - this.age / (head * 1.5)));
  }

  static ribbon(ctx, points, width) {
    const side = (point, index, way) => {
      const next = points[Math.min(points.length - 1, index + 1)];
      const last = points[Math.max(0, index - 1)];
      const long = Math.hypot(next.x - last.x, next.y - last.y) || 1;
      const half = (width / 2) * Math.sin(Math.min(1, point.share * 1.18) * Math.PI * 0.5) * (point.share > 0.94 ? (1 - point.share) / 0.06 : 1) * way;
      return [point.x - ((next.y - last.y) / long) * half, point.y + ((next.x - last.x) / long) * half];
    };
    ctx.beginPath();
    points.forEach((point, index) => ctx.lineTo(...side(point, index, 1)));
    for (let index = points.length - 1; index >= 0; index--) ctx.lineTo(...side(points[index], index, -1));
    ctx.closePath();
    ctx.fill();
  }

  renderMouth(ctx, { x, y }) {
    const { size, open, close } = this.settings.mouth;
    const share = SenseGlint.envelope(this.age, { open, close });
    if (share <= 0) return;
    GlowDisc.render(ctx, x, y, size * 1.3 * share, '#b9a8ff', 0.6 * share);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(this.player.body.facing + 0.5 + this.age * 1.2);
    ctx.fillStyle = '#ffffff';
    SenseGlint.star(ctx, this.settings.kinds.gold.rays, size * share, size * 0.13 * share);
    ctx.fill();
    ctx.restore();
  }

  renderSweep(ctx) {
    const { at, time, width, tilt, opacity } = this.settings.sweep;
    const share = (this.age - at) / time;
    if (share <= 0 || share >= 1) return;
    const { x, y, radius } = this.enemy;
    const { color, core, glow } = this.kind;
    const middle = (share * 2.6 - 1.3) * radius * this.way;
    const half = radius * width * (0.5 + 0.5 * Math.sin(share * Math.PI));
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, radius - 1, 0, TAU);
    ctx.clip();
    ctx.translate(x, y);
    ctx.rotate(tilt * this.way);
    const light = ctx.createLinearGradient(middle - half, 0, middle + half, 0);
    light.addColorStop(0, `${color}00`);
    light.addColorStop(0.42, `${color}cc`);
    light.addColorStop(0.5, core);
    light.addColorStop(0.58, `${color}cc`);
    light.addColorStop(1, `${color}00`);
    ctx.globalAlpha *= opacity * Math.sin(share * Math.PI) ** 0.6 * (glow > 0.3 ? 1 : 0.6);
    ctx.fillStyle = light;
    ctx.fillRect(middle - half, -radius * 1.5, half * 2, radius * 3);
    ctx.restore();
  }

  renderStar(ctx) {
    const { at, reach, share: ofBody, width, turn, drift, over, outline } = this.settings.star;
    const age = this.age - at;
    const shown = SenseGlint.envelope(age, this.settings.star);
    if (shown <= 0) return;
    const { color, core, rays, size, glow } = this.kind;
    const { x, y } = this.face();
    const pop = 1 + (over - 1) * Math.exp(-age * 16) * (age > this.settings.star.open * 0.6 ? 1 : 0);
    const long = (reach + this.enemy.radius * ofBody) * size * shown * pop;
    const wide = long * width * (0.4 + 0.6 * shown);
    GlowDisc.render(ctx, x, y, long * 1.05, color, glow * shown);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((turn * this.way + drift * age * this.way * 2) * DEGREES);
    ctx.lineJoin = 'round';
    SenseGlint.star(ctx, rays, long, wide);
    ctx.save();
    ctx.globalAlpha *= 0.6 * shown;
    ctx.strokeStyle = INK;
    ctx.lineWidth = outline;
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = color;
    ctx.fill();
    SenseGlint.star(ctx, rays, long * 0.74, wide * 0.52);
    ctx.fillStyle = core;
    ctx.fill();
    ctx.restore();
  }

  renderMotes(ctx) {
    const { speed, rise, drag, life, size } = this.settings.mote;
    const age = this.age - this.settings.star.at - 0.03;
    const { motes, color, core } = this.kind;
    if (age <= 0 || age >= life) return;
    const { x, y } = this.face();
    const { radius } = this.enemy;
    const blown = (1 - Math.exp(-drag * age)) / drag;
    const left = 1 - age / life;
    ctx.save();
    ctx.globalAlpha *= left ** 0.7;
    for (let index = 0; index < motes; index++) {
      const angle = (index / motes) * TAU + 0.7 * this.way + (index % 2) * 0.4;
      const pace = speed * (0.7 + ((index * 5) % 4) * 0.22);
      const away = radius * 0.45 + pace * blown;
      ctx.save();
      ctx.translate(x + Math.cos(angle) * away, y + Math.sin(angle) * away - rise * age * age * 2);
      ctx.rotate(angle);
      ctx.fillStyle = index % 3 === 0 ? core : color;
      ctx.beginPath();
      SenseGlint.ray(ctx, size * (1 + left * 1.6), size * 0.55 * left);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
}
