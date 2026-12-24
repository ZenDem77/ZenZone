import { CONFIG } from '../../data/config.js';
import { FLAT_MORNING } from '../../data/morning/flat.js';
import { MORNING } from '../../data/morning/script.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { Eye } from '../worldEnd/solid/gl/Eye.js';
import { Vec } from '../worldEnd/solid/gl/Vec.js';
import { Track } from '../worldEnd/Track.js';
import { Tint } from '../worldEnd/Tint.js';
import { Highlands } from './Highlands.js';
import { MorningPlay } from './MorningPlay.js';

const TAU = Math.PI * 2;
const mix = (from, to, share) => Tint.css(Vec.mix(Tint.linear(from), Tint.linear(to), share));

export class MorningFlat {
  constructor(cast, hero) {
    this.cast = cast;
    this.hero = hero;
    const { count, seed, size } = FLAT_MORNING.stars;
    const random = new SeededRandom(seed);
    this.stars = Array.from({ length: count }, () => ({ turn: random.range(0, TAU), high: random.range(0.02, 0.9), size: random.range(...size), phase: random.range(0, TAU) }));
  }

  render(ctx, time) {
    const { width, height } = CONFIG.canvas;
    this.eye = new Eye(MorningPlay.view(time), { width, height });
    this.day = MorningPlay.sun(time).light;
    this.time = time;
    ctx.save();
    this.sky(ctx);
    this.actors = this.list();
    FLAT_MORNING.rings.forEach((ring, index) => {
      this.ring(ctx, ring);
      const next = FLAT_MORNING.rings[index + 1] ?? 0;
      this.actors.filter(({ away }) => away > FLAT_MORNING.front && away <= ring && away > next).forEach(({ draw }) => draw(ctx));
    });
    const front = this.actors.filter(({ away }) => away <= FLAT_MORNING.front);
    [true, false].forEach((ground) => front.filter((actor) => actor.ground === ground).forEach(({ draw }) => draw(ctx)));
    ctx.restore();
  }

  sky(ctx) {
    const { width, height } = CONFIG.canvas;
    const { night, day, sun } = FLAT_MORNING;
    const { toward } = MorningPlay.sun(this.time);
    const level = this.eye.project(Vec.add(this.eye.at, Vec.scale([this.eye.forward[0], 0, this.eye.forward[2]], 900))).y;
    const horizon = Math.min(height, Math.max(60, level));
    const back = ctx.createLinearGradient(0, horizon - 620, 0, horizon);
    back.addColorStop(0, mix(night.high, day.high, this.day));
    back.addColorStop(1, mix(night.low, day.low, this.day));
    ctx.fillStyle = back;
    ctx.fillRect(0, 0, width, height);
    this.stars.forEach(({ turn, high, size, phase }) => {
      const spot = this.eye.project(Vec.add(this.eye.at, [Math.cos(turn) * 800, high * 700, Math.sin(turn) * 800]));
      if (spot.depth <= 0) return;
      ctx.globalAlpha = (1 - this.day) * (0.5 + 0.4 * Math.sin(this.time * 1.4 + phase));
      ctx.fillStyle = '#e9ecff';
      ctx.beginPath();
      ctx.arc(spot.x, spot.y, size, 0, TAU);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    const spot = this.eye.project(Vec.add(this.eye.at, Vec.scale(toward, 1000)));
    if (spot.depth <= 0 || this.day <= 0) return;
    GlowDisc.render(ctx, spot.x, spot.y, sun.glow, day.glow, this.day * 0.85);
    ctx.globalAlpha = Math.min(1, this.day * 2);
    ctx.fillStyle = sun.color;
    ctx.beginPath();
    ctx.arc(spot.x, spot.y, sun.radius, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  tone(x, z, away) {
    const { land } = FLAT_MORNING;
    const { snow, sand } = Highlands.kind(x, z);
    const pick = (colors) => Vec.mix(Vec.mix(Tint.linear(colors.grass), Tint.linear(colors.sand), sand), Tint.linear(colors.snow), snow);
    const color = Vec.mix(pick(land.night), pick(land.day), this.day);
    const haze = Vec.mix(Tint.linear(land.haze.night), Tint.linear(land.haze.day), this.day);
    return Tint.css(Vec.mix(color, haze, Math.sqrt(Track.ramp(away, land.haze.from * 0.3, land.haze.to)) * 0.86));
  }

  ring(ctx, ring) {
    const { width, height } = CONFIG.canvas;
    const { steps } = FLAT_MORNING;
    const { at, forward } = this.eye;
    const facing = Math.atan2(forward[0], -forward[2]);
    const spots = Array.from({ length: steps + 1 }, (_, index) => {
      const turn = facing + (index / steps - 0.5) * 1.9;
      const [x, z] = [at[0] + Math.sin(turn) * ring, at[2] - Math.cos(turn) * ring];
      return { x, z, ...this.shown(this.eye.project(Highlands.ground(x, z)), index / steps) };
    });
    const paint = ctx.createLinearGradient(0, 0, width, 0);
    [0, 0.25, 0.5, 0.75, 1].forEach((share) => {
      const spot = spots[Math.round((0.16 + share * 0.68) * steps)];
      paint.addColorStop(share, this.tone(spot.x, spot.z, ring));
    });
    ctx.fillStyle = paint;
    ctx.beginPath();
    ctx.moveTo(-200, height + 40);
    spots.forEach(({ left, top }) => ctx.lineTo(left, top));
    ctx.lineTo(width + 200, height + 40);
    ctx.closePath();
    ctx.fill();
  }

  shown({ x, y, depth }, share) {
    const { width, height } = CONFIG.canvas;
    if (depth <= 0.2) return { left: share < 0.5 ? -200 : width + 200, top: height + 40 };
    return { left: Math.min(width + 400, Math.max(-400, x)), top: Math.min(height + 40, y) };
  }

  place(at, draw, nearer = 0, ground = false) {
    const spot = this.eye.project(at);
    const away = Math.hypot(at[0] - this.eye.at[0], at[2] - this.eye.at[2]) - nearer;
    return spot.depth > 0.4 ? [{ away, ground, draw: (ctx) => draw(ctx, spot) }] : [];
  }

  list() {
    const { time } = this;
    const hero = MorningPlay.hero(time);
    const snow = MorningPlay.companion(time);
    const zen = MorningPlay.zen(time);
    const { first, second } = MorningPlay.prints(time);
    const { step, second: other } = MORNING.prints;
    const [x, z] = MORNING.fire.at;
    const { cast } = this;
    return [
      ...this.homes(),
      ...[...MorningPlay.feet(first, step), ...MorningPlay.feet(second, other.step, other.aside)].flatMap((at) => this.place(at, (ctx, spot) => this.foot(ctx, spot), 0.6, true)),
      ...this.place([0, MORNING.door.center[1], 0], (ctx, spot) => this.door(ctx, spot, zen)),
      ...(this.day > 0 ? this.place(Highlands.ground(x, z), (ctx, spot) => this.fire(ctx, spot)) : []),
      ...(this.day > 0 ? MorningPlay.folk(cast.folk.length, time) : []).flatMap(({ index, at, size, sway, waving }) => this.place(at, (ctx, spot) => this.person(ctx, spot, { index, size, sway, waving }))),
      ...(hero.shown ? this.place(Vec.add(hero.at, [0, 0.9, 0]), (ctx, spot) => this.traveler(ctx, spot, hero)) : []),
      ...(snow.shown ? this.place(snow.at, (ctx, spot) => this.companion(ctx, spot, snow), 0.3) : []),
    ].sort((a, b) => b.away - a.away);
  }

  homes() {
    this.houses ??= Highlands.towns();
    return this.houses.flatMap(({ at, size, roof }) => this.place(at, (ctx, { x, y, scale }) => {
      const wide = size * scale * 0.55;
      ctx.fillStyle = mix('#23264d', '#cbb09a', this.day);
      ctx.fillRect(x - wide, y - wide * 1.2, wide * 2, wide * 1.4);
      ctx.fillStyle = mix('#14173a', roof, this.day);
      ctx.beginPath();
      ctx.moveTo(x - wide * 1.25, y - wide * 1.1);
      ctx.lineTo(x, y - wide * 2.3);
      ctx.lineTo(x + wide * 1.25, y - wide * 1.1);
      ctx.fill();
    }));
  }

  foot(ctx, { x, y, scale }) {
    const { width, length } = MORNING.prints;
    const { prints } = FLAT_MORNING;
    const steep = Math.max(0.25, -this.eye.forward[1] + 0.15);
    ctx.fillStyle = mix(prints.night, prints.day, this.day);
    ctx.beginPath();
    ctx.ellipse(x, y, width * scale, length * scale * steep, 0, 0, TAU);
    ctx.fill();
  }

  shadow(ctx, x, y, radius) {
    const { color, opacity } = FLAT_MORNING.shade;
    ctx.save();
    ctx.globalAlpha *= opacity;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, radius, radius * 0.32, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  door(ctx, { x, y, scale }, zen) {
    const open = MorningPlay.door(this.time);
    if (open <= 0) return;
    const { rim, deep, glow, spill } = FLAT_MORNING.door;
    const [wide, tall] = MORNING.door.reach.map((reach) => reach * scale);
    const reach = Math.max(1.5, wide * open);
    const strength = Math.min(1, open * 3 + 0.4);
    GlowDisc.render(ctx, x, y, tall * 2.6, glow, 0.6 * strength);
    ctx.save();
    ctx.translate(x, y + tall * 0.95);
    ctx.scale(1, 0.2);
    GlowDisc.render(ctx, 0, 0, tall * 2.4, glow, spill * strength);
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(x, y, reach, tall, 0, 0, TAU);
    ctx.fillStyle = mix(rim, deep, Math.min(1, open * 1.6));
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = glow;
    ctx.lineWidth = Math.max(1, scale * 0.12);
    for (let ring = 1; ring < 6; ring++) {
      ctx.beginPath();
      ctx.ellipse(x, y, (reach * ring) / 6, (tall * ring) / 6, 0, this.time * 0.7 + ring, this.time * 0.7 + ring + 3.6);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (zen.shown) {
      const spot = this.eye.project(zen.at);
      ctx.translate(spot.x, spot.y);
      this.cast.drawZen(ctx, zen.size * spot.scale, zen.dip);
    }
    ctx.restore();
    ctx.strokeStyle = rim;
    ctx.lineWidth = Math.max(2, scale * 0.14);
    ctx.stroke();
    ctx.restore();
  }

  traveler(ctx, { x, y, scale }, { yaw, swing }) {
    const size = scale * 0.0375;
    const lit = Math.max(this.day, this.time < 18 ? 0.35 : 0.2);
    this.shadow(ctx, x, y + scale * 0.85, scale);
    ctx.save();
    ctx.filter = `brightness(${(0.35 + lit * 0.65).toFixed(2)})`;
    this.hero.aimAngle = -Math.PI / 2 + (Math.cos(yaw) < 0 && this.eye.forward[2] < 0 ? Math.PI : 0);
    ctx.translate(x, y);
    ctx.rotate(swing * 0.05);
    ctx.scale(size, size);
    this.hero.render(ctx, this.time);
    ctx.restore();
  }

  companion(ctx, { x, y, scale }, pose) {
    ctx.save();
    ctx.translate(x, y);
    this.cast.drawCompanion(ctx, MORNING.snow.size * scale * 0.6, pose);
    ctx.restore();
  }

  person(ctx, { x, y, scale }, { index, size, sway, waving }) {
    const radius = size * scale;
    this.shadow(ctx, x, y + radius * 0.95, radius);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(sway * 0.12);
    this.cast.drawFolk(ctx, index, radius * 0.85);
    if (waving > 0) {
      ctx.fillStyle = '#f0c8a0';
      ctx.beginPath();
      ctx.arc(radius * (1 + sway * 0.25), -radius * 0.9 * waving, radius * 0.24, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  fire(ctx, { x, y, scale }) {
    const { core, flame, glow } = FLAT_MORNING.fire;
    GlowDisc.render(ctx, x, y - scale * 0.5, scale * 5, glow, 0.5);
    [[flame, 1], [core, 0.55]].forEach(([color, size], index) => {
      const tall = scale * size * (1.25 + 0.2 * Math.sin(this.time * 9 + index * 2));
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x - scale * 0.45 * size, y);
      ctx.quadraticCurveTo(x - scale * 0.3 * size, y - tall * 0.6, x, y - tall);
      ctx.quadraticCurveTo(x + scale * 0.3 * size, y - tall * 0.6, x + scale * 0.45 * size, y);
      ctx.fill();
    });
  }
}
