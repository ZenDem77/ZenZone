import { CONFIG } from '../data/config.js';
import { TOTEM } from '../data/items.js';
import { TOTEM_SCENE } from '../data/totemScene.js';
import { GlowDisc } from '../effects/GlowDisc.js';
import { TotemArt } from '../render/TotemArt.js';
import { Comfort } from '../systems/Comfort.js';
import { Easing } from './Easing.js';
import { RescueScene } from './RescueScene.js';
import { Track } from './worldEnd/Track.js';

const TAU = Math.PI * 2;
const { colors: COLORS, rise: RISE, float: FLOAT, eyes: EYES, crack: CRACK, burst: BURST, rays: RAYS, shards: SHARDS, motes: MOTES } = TOTEM_SCENE;

export class TotemScene extends RescueScene {
  constructor(world, guard) {
    super(world, guard, TOTEM_SCENE);
    this.shards = this.sow(SHARDS, (random, index) => ({ angle: ((index + random.next()) / SHARDS.count) * TAU, speed: random.range(...SHARDS.speed), size: random.range(...SHARDS.size), spin: random.range(-SHARDS.spin, SHARDS.spin), gold: random.next() < 0.3, points: Array.from({ length: 4 }, (_, corner) => [((corner + random.range(-0.3, 0.3)) / 4) * TAU, random.range(0.55, 1)]) }));
    this.motes = this.sow(MOTES, (random, index) => ({ angle: ((index + random.next()) / MOTES.count) * TAU, far: random.range(...MOTES.far), late: random.next(), size: random.range(...MOTES.size), gold: random.next() < 0.45 }));
    this.cues = [
      [0, () => world.sound('heartbeat')],
      [0, () => world.sound('totemWake')],
      [RISE.at, () => world.sound('totemRise')],
      [CRACK.at, () => world.sound('totemCrack')],
      [BURST.at, () => world.sound('totemBurst')],
      [BURST.at, () => this.burst()],
      [BURST.at + MOTES.gather[0], () => world.sound('totemReturn')],
    ];
  }

  grownAt(time) {
    return Track.ease('rest', Track.ramp(time, RISE.at, RISE.at + RISE.time));
  }

  get radius() {
    const swell = 1 + TOTEM_SCENE.swell * Track.smooth(this.time, CRACK.at, BURST.at);
    return (RISE.from + (RISE.radius - RISE.from) * this.grownAt(this.time) ** 1.6) * swell;
  }

  spotAt(time) {
    const { hold } = this;
    const from = this.body;
    const share = this.grownAt(time);
    return {
      x: from.x + (hold.x - from.x) * share,
      y: from.y + (hold.y - from.y) * share - Math.sin(share * Math.PI) * RISE.arc,
    };
  }

  get spot() {
    const { x, y } = this.spotAt(this.time);
    const strain = Track.smooth(this.time, CRACK.at, BURST.at);
    const calm = Track.smooth(this.time, RISE.at + RISE.time * 0.7, EYES.at);
    return { x: x + Math.sin(this.time * FLOAT.shiverRate) * FLOAT.shiver * strain * Math.max(0.3, Comfort.shake), y: y + Math.sin(this.time * FLOAT.rate) * FLOAT.height * calm };
  }

  get cracked() {
    return CRACK.steps.reduce((share, at, index) => (this.time >= at ? CRACK.share[index] : share), 0);
  }

  get hold() {
    return { x: this.middle, y: TOTEM_SCENE.hold.y };
  }

  renderPicture(ctx) {
    this.renderShade(ctx);
    if (this.broken < 0) this.renderTotem(ctx);
    else this.renderBurst(ctx);
  }

  renderShade(ctx) {
    const { color, middle, edge, inner } = TOTEM_SCENE.shade;
    const { width, height } = CONFIG.canvas;
    const { x, y } = this.body;
    const open = this.broken < 0 ? 0 : Track.smooth(this.broken, 0, 0.3);
    const depth = Math.round(255 * middle * (1 - open)).toString(16).padStart(2, '0');
    const gradient = ctx.createRadialGradient(x, y, height * inner, x, y, width * 0.6);
    gradient.addColorStop(0, `${color}${depth}`);
    gradient.addColorStop(1, color);
    ctx.save();
    ctx.globalAlpha = edge * Easing.inOut(this.presence);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  renderTotem(ctx) {
    const { time, radius } = this;
    if (time < RISE.at) {
      const { x, y } = this.body;
      GlowDisc.render(ctx, x, y, 90 * this.span(0, RISE.at), TOTEM.color, 0.8);
      return;
    }
    this.renderTrail(ctx);
    const { x, y } = this.spot;
    const strain = Track.smooth(time, CRACK.at, BURST.at);
    ctx.save();
    ctx.translate(x, y);
    GlowDisc.render(ctx, 0, 0, radius * (2.1 + strain), TOTEM.color, 0.5 + 0.3 * strain);
    this.renderRays(ctx, strain);
    TotemArt.draw(ctx, radius, { turn: RISE.turns * TAU * (1 - this.grownAt(time)), eyes: this.span(EYES.at, EYES.time) });
    TotemArt.split(ctx, radius, this.cracked);
    ctx.restore();
  }

  renderTrail(ctx) {
    ctx.save();
    for (let index = RISE.trail; index > 0; index--) {
      const at = this.time - index * RISE.trailGap;
      if (at < RISE.at || at > RISE.at + RISE.time) continue;
      const { x, y } = this.spotAt(at);
      GlowDisc.render(ctx, x, y, 14 + 60 * this.grownAt(at), index % 3 ? TOTEM.color : COLORS.gold, 0.32 * (1 - index / (RISE.trail + 1)));
    }
    ctx.restore();
  }

  renderRays(ctx, strain) {
    if (this.cracked === 0) return;
    const { count, long, wide, turn, opacity } = RAYS;
    ctx.save();
    ctx.rotate(this.time * turn);
    ctx.globalAlpha *= opacity * this.cracked;
    ctx.globalCompositeOperation = 'lighter';
    const reach = long[0] + (long[1] - long[0]) * strain;
    const paint = ctx.createRadialGradient(0, 0, 0, 0, 0, reach);
    paint.addColorStop(0, COLORS.light);
    paint.addColorStop(1, `${TOTEM.color}00`);
    ctx.fillStyle = paint;
    ctx.beginPath();
    for (let index = 0; index < count * this.cracked; index++) {
      const angle = ((index * 5) % count) * (TAU / count);
      const broad = wide * (index % 2 ? 1 : 0.55);
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(angle - broad) * reach, Math.sin(angle - broad) * reach);
      ctx.lineTo(Math.cos(angle + broad) * reach, Math.sin(angle + broad) * reach);
      ctx.closePath();
    }
    ctx.fill();
    ctx.restore();
  }

  renderBurst(ctx) {
    const { hold } = this;
    this.renderGlow(ctx);
    this.renderMotes(ctx);
    ctx.save();
    ctx.translate(hold.x, hold.y);
    this.renderRing(ctx);
    [-1, 1].forEach((side) => this.renderHalf(ctx, side));
    this.renderShards(ctx);
    ctx.restore();
  }

  renderGlow(ctx) {
    const { radius, opacity, time } = TOTEM_SCENE.glow;
    const { x, y } = this.body;
    const filled = Track.smooth(this.broken, MOTES.gather[0], MOTES.gather[0] + time);
    GlowDisc.render(ctx, x, y, radius * (0.4 + 0.6 * filled), TOTEM.color, opacity * filled * this.presence);
    GlowDisc.render(ctx, x, y, radius * 0.45 * filled, COLORS.gold, 0.5 * filled * this.presence);
  }

  renderRing(ctx) {
    const { reach, time, width } = TOTEM_SCENE.ring;
    const share = Easing.clamp01(this.broken / time);
    if (share >= 1) return;
    ctx.save();
    ctx.globalAlpha *= 1 - share;
    ctx.strokeStyle = COLORS.light;
    ctx.lineWidth = width * (1 - share) + 1;
    ctx.beginPath();
    ctx.arc(0, 0, 60 + reach * Easing.out(share), 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  renderHalf(ctx, side) {
    const { spread, lift, fall, spin, fade } = BURST;
    const { broken } = this;
    const share = Easing.clamp01(broken / fade);
    if (share >= 1) return;
    ctx.save();
    ctx.globalAlpha *= 1 - share ** 2;
    ctx.translate(side * spread * Easing.out(share), -lift * share + 0.5 * fall * broken ** 2);
    ctx.rotate(side * spin * share);
    TotemArt.half(ctx, RISE.radius * (1 + TOTEM_SCENE.swell), side);
    ctx.restore();
  }

  renderShards(ctx) {
    const { broken } = this;
    const share = Easing.clamp01(broken / SHARDS.time);
    if (share >= 1) return;
    const gone = SHARDS.time * Easing.out(share) * 0.55;
    for (const { angle, speed, size, spin, gold, points } of this.shards) {
      ctx.save();
      ctx.globalAlpha *= 1 - share ** 3;
      ctx.translate(Math.cos(angle) * speed * gone, Math.sin(angle) * speed * gone + 0.5 * SHARDS.fall * broken ** 2);
      ctx.rotate(angle + spin * broken);
      ctx.fillStyle = gold ? COLORS.gold : COLORS.body;
      ctx.strokeStyle = COLORS.line;
      ctx.lineWidth = 2;
      ctx.beginPath();
      points.forEach(([turn, reach]) => ctx.lineTo(Math.cos(turn) * reach * size, Math.sin(turn) * reach * size));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  renderMotes(ctx) {
    const { from, gather: [starts, ends], swirl } = MOTES;
    const { x, y } = this.body;
    const { hold } = this;
    const out = Easing.out(Track.ramp(this.broken, from, starts + 0.1));
    ctx.save();
    for (const { angle, far, late, size, gold } of this.motes) {
      const start = starts + late * 0.14;
      const pulled = Track.ramp(this.broken, start, ends + late * 0.08) ** 2;
      if (pulled >= 1) continue;
      const turn = angle + swirl * pulled;
      const reach = far * out * (1 - pulled);
      const middle = { x: hold.x + (x - hold.x) * pulled, y: hold.y + (y - hold.y) * pulled };
      const at = { x: middle.x + Math.cos(turn) * reach, y: middle.y + Math.sin(turn) * reach };
      const tail = 0.12 + 0.2 * pulled;
      ctx.globalAlpha = Math.min(1, out * 1.4);
      ctx.strokeStyle = gold ? COLORS.gold : COLORS.light;
      ctx.lineCap = 'round';
      ctx.lineWidth = size * (1 - 0.5 * pulled);
      ctx.beginPath();
      ctx.moveTo(at.x, at.y);
      ctx.lineTo(middle.x + Math.cos(turn - tail) * reach * (1 + tail), middle.y + Math.sin(turn - tail) * reach * (1 + tail));
      ctx.stroke();
    }
    ctx.restore();
  }
}
