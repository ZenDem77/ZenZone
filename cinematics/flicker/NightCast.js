import { FLICKER_SCENE } from '../../data/katana/flicker.js';
import { MOON } from '../../data/katana/moon.js';
import { MoonShape } from '../../render/MoonShape.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { Easing } from '../Easing.js';
import { InkWorld } from './InkWorld.js';

const TAU = Math.PI * 2;
const { art: ART, lines: LINES } = FLICKER_SCENE;

export class NightCast {
  constructor({ player, path, beats, size }) {
    Object.assign(this, { player, path, beats, size });
    const random = new SeededRandom(ART.seed);
    const { strands, threads, motes, bleed } = ART;
    this.strands = Array.from({ length: strands.count }, (_, index) => ({ depth: (index + random.next()) / strands.count, width: random.range(1.2, 5), from: random.range(0, 0.5), span: random.range(4, 5.9), late: random.range(0, 0.25), tone: ['core', 'mid', 'deep'][index % 3] }));
    this.threads = Array.from({ length: threads.count }, (_, index) => ({ side: ((index + random.range(0.1, 0.9)) / threads.count) * 2 - 1, from: random.range(0.5, 1) * threads.reach, high: random.range(0.6, 1.3) * threads.high, at: random.range(0, 0.34), width: random.range(0.8, 2.4) }));
    this.motes = Array.from({ length: motes.count }, () => {
      const near = random.next() < motes.near;
      return { turn: random.range(0, TAU), far: Math.sqrt(random.range(0.02, 1)) * motes.reach, near, size: random.range(...(near ? motes.nearSize : motes.size)), dx: random.range(...motes.drift), dy: random.range(...motes.drift), spin: random.range(-motes.spin, motes.spin), slim: random.range(0.25, 0.8), tone: random.next() < 0.5 ? 'silver' : 'mid', opacity: random.range(0.45, 1) };
    });
    this.blots = Array.from({ length: bleed.count }, (_, index) => ({ along: (index + random.range(0, 1)) / bleed.count, size: random.range(...bleed.size), jag: Array.from({ length: bleed.jag }, () => random.range(...bleed.rough)), turn: random.range(0, TAU), late: random.range(0, 0.35) }));
    this.spikes = Array.from({ length: bleed.spikes }, (_, index) => ({ along: (index + random.range(0, 1)) / bleed.spikes, long: random.range(...bleed.spike) * random.next() ** 0.7, wide: random.range(...bleed.wide), lean: random.range(-0.45, 0.45), late: random.range(0, 0.4) }));
    this.turn = random.range(0, TAU);
    this.flow = 0;
  }

  get colors() {
    return ART.colors;
  }

  cast(time) {
    return Easing.clamp01(time / this.beats.slow);
  }

  slow(time) {
    return Easing.clamp01((time - this.beats.slow) / (this.beats.cut - this.beats.slow));
  }

  advance(dt) {
    this.flow += dt;
  }

  static shade(ctx, view, color, opacity, operation = 'source-over') {
    if (opacity <= 0) return;
    ctx.save();
    ctx.globalCompositeOperation = operation;
    ctx.globalAlpha *= opacity;
    ctx.fillStyle = color;
    ctx.fillRect(view.left - 60, view.top - 60, view.right - view.left + 120, view.bottom - view.top + 120);
    ctx.restore();
  }

  atPlayer(ctx, draw) {
    ctx.save();
    ctx.translate(this.player.x, this.player.y);
    draw();
    ctx.restore();
  }

  renderUnder(ctx, time, view) {
    const { dim } = ART;
    const cast = this.cast(time);
    const slow = this.slow(time);
    NightCast.shade(ctx, view, '#808080', dim.gray * cast, 'saturation');
    NightCast.shade(ctx, view, this.colors.night, dim.cast * Easing.out(Math.min(1, cast * 1.6)) + (dim.slow - dim.cast) * slow);
    this.renderPool(ctx, cast, slow);
    this.atPlayer(ctx, () => {
      this.renderMoon(ctx, cast, slow, time);
      this.renderStrands(ctx, cast);
    });
    this.renderAim(ctx, cast, slow);
  }

  renderPool(ctx, cast, slow) {
    const { x, y } = this.player;
    const { radius, glow } = ART.moon;
    const reach = radius * glow * (1 + 0.12 * slow);
    const pool = ctx.createRadialGradient(x, y, 10, x, y, reach);
    pool.addColorStop(0, `${this.colors.mid}b0`);
    pool.addColorStop(0.45, `${this.colors.violet}55`);
    pool.addColorStop(1, `${this.colors.deep}00`);
    ctx.save();
    ctx.globalAlpha *= Easing.out(cast) * (1 - 0.35 * slow);
    ctx.fillStyle = pool;
    ctx.fillRect(x - reach, y - reach, reach * 2, reach * 2);
    ctx.restore();
  }

  renderMoon(ctx, cast, slow, time) {
    const { radius, from, shut, line, tilt, ripple, run } = ART.moon;
    const open = Easing.out(Easing.clamp01(cast * 2.4));
    const lit = 1 - Easing.inOut(Easing.clamp01((cast - from) / (shut - from)));
    const size = radius * (0.8 + 0.2 * open) * (1 + 0.05 * slow);
    ctx.save();
    ctx.globalAlpha *= open;
    MoonShape.render(ctx, size, lit, { colors: MOON.colors, tilt: this.path.angle + tilt, line, back: 0.72 });
    const shone = Easing.clamp01((cast - shut) / (1 - shut));
    if (shone > 0) {
      const lead = this.path.angle + Math.PI - 1.4 + (slow * 0.55 + shone * 0.12) * TAU * run;
      ctx.lineCap = 'round';
      [[this.colors.violet, 9, 0.35, 0.9], [this.colors.mid, 4.5, 0.7, 0.6], [this.colors.core, 2.2, 1, 0.34]].forEach(([color, width, opacity, span]) => {
        ctx.globalAlpha = opacity * shone;
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.arc(0, 0, size, lead - span, lead + span * 0.2);
        ctx.stroke();
      });
    }
    if (slow > 0) {
      ctx.globalAlpha = (1 - slow) ** 1.4;
      ctx.strokeStyle = this.colors.silver;
      ctx.lineWidth = ripple.width * (1 - slow * 0.6);
      ctx.beginPath();
      ctx.arc(0, 0, size + ripple.grow * Easing.out(slow) + 1, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
    this.shownAt = time;
  }

  renderStrands(ctx, cast) {
    const { radius, thick } = ART.strands;
    if (cast >= 1) return;
    ctx.save();
    ctx.lineCap = 'round';
    this.strands.forEach(({ depth, width, from, span, late, tone }) => {
      const drawn = Easing.out(Easing.clamp01((cast - late) / 0.55));
      const eaten = Easing.in(Easing.clamp01((cast - 0.5 - late * 0.4) / 0.42));
      if (drawn <= eaten) return;
      const start = this.turn + from + cast * 0.9;
      ctx.strokeStyle = this.colors[tone];
      ctx.lineWidth = width;
      ctx.globalAlpha = 0.85 * (1 - eaten);
      ctx.beginPath();
      ctx.arc(0, 0, (radius - depth * thick) * (1.25 - 0.4 * Easing.in(cast)), start + span * eaten, start + span * drawn);
      ctx.stroke();
    });
    ctx.restore();
  }

  renderAim(ctx, cast, slow) {
    const { width, from } = ART.aim;
    const drawn = Easing.out(Easing.clamp01((cast - from) / (1 - from)));
    if (drawn <= 0) return;
    const { from: start, along, distance } = this.path;
    const reach = distance * drawn;
    ctx.save();
    [[this.colors.violet, 4.5, 0.28], [this.colors.core, 1, 0.9]].forEach(([color, wide, opacity]) => {
      ctx.globalAlpha = opacity * (0.55 + 0.45 * slow);
      ctx.fillStyle = color;
      this.sliver(ctx, { x: start.x + along.x * reach * 0.5, y: start.y + along.y * reach * 0.5 }, along, reach * 0.5, width * wide * (0.6 + 0.8 * slow ** 3));
    });
    ctx.restore();
  }

  sliver(ctx, { x, y }, { x: dx, y: dy }, reach, width) {
    ctx.beginPath();
    ctx.moveTo(x - dx * reach, y - dy * reach);
    ctx.lineTo(x - dy * width, y + dx * width);
    ctx.lineTo(x + dx * reach, y + dy * reach);
    ctx.lineTo(x + dy * width, y - dx * width);
    ctx.closePath();
    ctx.fill();
  }

  renderOver(ctx, time, clock) {
    const cast = this.cast(time);
    const slow = this.slow(time);
    this.renderThreads(ctx, cast);
    this.renderMotes(ctx, cast, slow);
    this.renderGleam(ctx, slow, clock);
  }

  renderThreads(ctx, cast) {
    if (cast >= 1) return;
    const { along, angle } = this.path;
    const across = { x: -Math.sin(angle), y: Math.cos(angle) };
    this.atPlayer(ctx, () => {
      ctx.fillStyle = this.colors.core;
      this.threads.forEach(({ side, from, high, at, width }) => {
        const come = Easing.clamp01((cast - at) / 0.6);
        if (come <= 0 || come >= 1) return;
        const away = side * from * (1 - Easing.in(come));
        ctx.globalAlpha = 0.8 * (1 - come ** 3);
        this.sliver(ctx, { x: along.x * away, y: along.y * away }, across, high * Math.sin(Math.PI * Math.min(1, come * 0.86 + 0.14)), width);
      });
    });
  }

  renderMotes(ctx, cast, slow) {
    const { pull, shadow, nearOpacity } = ART.motes;
    const drawn = Easing.inOut(cast);
    const shown = Easing.clamp01(cast * 3);
    const { x, y } = this.player;
    ctx.save();
    [false, true].forEach((close) => this.motes.filter(({ near }) => near === close).forEach((mote) => {
      const far = Math.max(34, mote.far - pull * drawn * Math.min(1, mote.far / 160)) * (close ? 1 + 0.16 * slow : 1);
      const swirl = mote.turn + 0.5 * drawn;
      const at = { x: x + Math.cos(swirl) * far + mote.dx * this.flow, y: y + Math.sin(swirl) * far + mote.dy * this.flow };
      const spin = mote.turn + mote.spin * this.flow;
      if (close) {
        ctx.globalAlpha = nearOpacity * shown * (0.5 + 0.5 * slow);
        ctx.fillStyle = this.colors.mid;
        ctx.beginPath();
        ctx.arc(at.x, at.y, mote.size, 0, TAU);
        ctx.fill();
        return;
      }
      ctx.globalAlpha = 0.4 * shown * mote.opacity;
      ctx.fillStyle = this.colors.night;
      this.flake(ctx, at.x + shadow * 0.7, at.y + shadow, mote, spin);
      ctx.globalAlpha = shown * mote.opacity * (0.5 + 0.5 * Math.abs(Math.sin(spin * 1.3)));
      ctx.fillStyle = this.colors[mote.tone];
      this.flake(ctx, at.x, at.y, mote, spin);
    }));
    ctx.restore();
  }

  flake(ctx, x, y, { size, slim }, spin) {
    const [dx, dy] = [Math.cos(spin) * size, Math.sin(spin) * size];
    ctx.beginPath();
    ctx.moveTo(x - dx, y - dy);
    ctx.quadraticCurveTo(x - dy * slim, y + dx * slim, x + dx, y + dy);
    ctx.quadraticCurveTo(x + dy * slim, y - dx * slim, x - dx, y - dy);
    ctx.fill();
  }

  renderGleam(ctx, slow, clock) {
    if (slow <= 0) return;
    const { long, width, star, runs } = ART.gleam;
    const { body } = this.player;
    const pose = body.shown(clock);
    const out = pose.out * (1 - pose.free);
    if (out <= 0.04) return;
    const on = (share) => body.figure.along(this.player, pose, body.facing, Math.min(out, Math.max(0, share)));
    ctx.save();
    ctx.lineCap = 'round';
    const run = ((slow * runs) % 1) * (out + long * 2) - long;
    const lit = Math.sin(Math.PI * Math.min(1, slow * 1.04)) ** 0.5;
    const line = (from, to, color, wide, opacity) => {
      if (Math.min(out, to) <= Math.max(0, from)) return;
      const [a, b] = [on(from), on(to)];
      ctx.globalAlpha = opacity;
      ctx.strokeStyle = color;
      ctx.lineWidth = wide;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    };
    line(0, out, this.colors.mid, width * 2.6, 0.22 * lit);
    line(run - long, run + long, this.colors.mid, width * 2, 0.5 * lit);
    line(run - long * 0.7, run + long * 0.7, this.colors.core, width, lit);
    const mouth = on(out);
    ctx.fillStyle = this.colors.core;
    const flare = star * (0.55 + 0.45 * slow) * (0.86 + 0.14 * Math.sin(slow * 40));
    [0.35, 0.35 + Math.PI / 2].forEach((turn, index) => {
      ctx.globalAlpha = 0.95 * lit;
      this.sliver(ctx, mouth, { x: Math.cos(turn), y: Math.sin(turn) }, flare * (index ? 0.55 : 1), 1.5);
    });
    const glow = ctx.createRadialGradient(mouth.x, mouth.y, 0, mouth.x, mouth.y, flare * 0.9);
    glow.addColorStop(0, `${this.colors.silver}aa`);
    glow.addColorStop(1, `${this.colors.violet}00`);
    ctx.globalAlpha = lit * 0.8;
    ctx.fillStyle = glow;
    ctx.fillRect(mouth.x - flare, mouth.y - flare, flare * 2, flare * 2);
    ctx.restore();
  }

  renderBleed(ctx, time) {
    const { from } = ART.bleed;
    const slow = this.slow(time);
    const share = Easing.clamp01((slow - from) / (1 - from));
    if (share <= 0) return;
    const scale = this.size.width / 1280;
    ctx.save();
    ctx.fillStyle = this.colors.night;
    ctx.beginPath();
    this.blots.forEach(({ along, size, jag, turn, late }) => {
      const grown = Easing.out(Easing.clamp01((share - late) / (1 - late)));
      if (grown <= 0) return;
      const { x, y } = this.border(along);
      InkWorld.blot(ctx, x, y, size * scale * grown, jag, turn);
    });
    this.spikes.forEach(({ along, long, wide, lean, late }) => {
      const grown = Easing.inOut(Easing.clamp01((share - late) / (1 - late)));
      if (grown <= 0) return;
      const { x, y, inward } = this.border(along);
      const [dx, dy] = [Math.cos(inward + lean), Math.sin(inward + lean)];
      const [far, half] = [long * scale * (0.35 + grown), wide * scale * (0.6 + 0.4 * grown) * 2];
      ctx.moveTo(x - dy * half, y + dx * half);
      ctx.quadraticCurveTo(x + dx * far * 0.35, y + dy * far * 0.35, x + dx * far, y + dy * far);
      ctx.quadraticCurveTo(x + dx * far * 0.35 + dy * half * 0.3, y + dy * far * 0.35 - dx * half * 0.3, x + dy * half, y - dx * half);
    });
    ctx.fill();
    ctx.restore();
  }

  border(share) {
    const { width, height } = this.size;
    const walk = share * (width + height) * 2;
    if (walk < width) return { x: walk, y: 0, inward: Math.PI / 2 };
    if (walk < width + height) return { x: width, y: walk - width, inward: Math.PI };
    if (walk < width * 2 + height) return { x: width * 2 + height - walk, y: height, inward: -Math.PI / 2 };
    return { x: 0, y: (width + height) * 2 - walk, inward: 0 };
  }

  renderCuts(ctx, strokes, time, since) {
    const shimmer = Math.max(0, 1 - Easing.clamp01((this.beats.click - time) / Math.max(0.01, this.beats.click - since)));
    ctx.save();
    strokes.forEach(({ ends: [a, b], way, half }, index) => {
      const middle = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const along = { x: Math.cos(way), y: Math.sin(way) };
      const beat = 0.7 + 0.3 * Math.sin(time * LINES.shimmer + index * 2);
      ctx.fillStyle = this.colors.violet;
      ctx.globalAlpha = (0.2 + 0.35 * shimmer) * beat;
      this.sliver(ctx, middle, along, half, LINES.glow * 0.5);
      ctx.fillStyle = this.colors.core;
      ctx.globalAlpha = (0.62 + 0.38 * shimmer) * beat;
      this.sliver(ctx, middle, along, half, LINES.width * (0.6 + 0.9 * shimmer));
    });
    ctx.restore();
  }
}
