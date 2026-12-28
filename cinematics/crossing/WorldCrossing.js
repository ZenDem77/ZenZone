import { areaFor } from '../../data/areas.js';
import { CONFIG } from '../../data/config.js';
import { CROSSING, TRIP_SOUNDS, VISTAS } from '../../data/crossing.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { WorldVista } from '../../render/WorldVista.js';
import { Comfort } from '../../systems/Comfort.js';
import { UiSounds } from '../../ui/UiSounds.js';
import { WorldName } from '../../ui/WorldName.js';
import { CinematicOverlay } from '../CinematicOverlay.js';
import { Easing } from '../Easing.js';
import { CrossingTitle } from './CrossingTitle.js';

const TAU = Math.PI * 2;

export class WorldCrossing {
  constructor({ player, from, to, simple }) {
    this.player = player;
    this.time = 0;
    this.old = new WorldVista(areaFor(from).id);
    this.next = new WorldVista(areaFor(to).id);
    this.colors = [VISTAS[areaFor(from).id].glow, VISTAS[areaFor(to).id].glow];
    this.title = new CrossingTitle({ from, to, name: areaFor(to).name, step: WorldName.line(to, simple) });
    this.events = this.timeline(TRIP_SOUNDS[areaFor(to).id]);
    this.stars = this.scatter(CROSSING.stars, (random, { least, most, speed }) => ({ size: random.range(least, most), depth: random.next(), speed }));
    this.streaks = this.scatter(CROSSING.streaks, (random, { speed, length, width }) => ({ speed: random.range(...speed), length: random.range(...length), width: random.range(...width), side: random.next() < 0.5 ? 0 : 1 }));
    this.dust = this.scatter(CROSSING.land.dust, (random, { reach, rise, size }) => ({ reach: random.range(-reach, reach), rise: random.range(0.2, 1) * rise, size: random.range(...size) }));
    player.aimAngle = CROSSING.fall.aim;
  }

  get finished() {
    return this.time >= CROSSING.duration;
  }

  get center() {
    return CONFIG.canvas.width / 2;
  }

  get reach() {
    return Math.hypot(CONFIG.canvas.width, CONFIG.canvas.height) / 2 + 20;
  }

  scatter(settings, more) {
    const random = new SeededRandom(settings.seed);
    return Array.from({ length: settings.count }, () => ({ x: random.next() * CONFIG.canvas.width, y: random.next(), ...more(random, settings) }));
  }

  timeline({ land, theme }) {
    const { leave, hoops, title, chain } = CROSSING;
    return [
      [leave.start, 'tripLeave'],
      [leave.start + 1, 'tripVoid'],
      ...hoops.times.map((at) => [at + hoops.duration * 0.35, 'tripHoop']),
      [CROSSING.land.at, land],
      [title.start, theme],
      [chain.start + chain.travel, 'tripStep'],
    ].map(([at, sound]) => ({ at, sound }));
  }

  ramp(start, duration) {
    return Easing.clamp01((this.time - start) / duration);
  }

  update(realDt) {
    const before = this.time;
    this.time += realDt;
    this.events.filter(({ at }) => at >= before && at < this.time).forEach(({ sound }) => UiSounds.emit(sound));
  }

  shaken() {
    const amount = CROSSING.shake.reduce((sum, { at, magnitude, duration }) => sum + (this.time >= at ? magnitude * (1 - this.ramp(at, duration)) : 0), 0) * Comfort.shake;
    return { x: Math.sin(this.time * 91) * amount, y: Math.cos(this.time * 113) * amount };
  }

  render(ctx) {
    const { x, y } = this.shaken();
    ctx.save();
    ctx.translate(x, y);
    this.renderVoid(ctx);
    this.renderOld(ctx);
    this.renderStreaks(ctx);
    this.renderNext(ctx);
    this.renderHoops(ctx, false);
    this.renderDust(ctx);
    this.renderPlayer(ctx);
    this.renderHoops(ctx, true);
    ctx.restore();
    const { flash, at } = CROSSING.land;
    if (this.time >= at) CinematicOverlay.renderFill(ctx, '#ffffff', Comfort.flash(flash.opacity) * (1 - this.ramp(at, flash.duration)));
    this.title.render(ctx, this.time);
    const { fadeIn, fadeOut, fill } = CROSSING;
    CinematicOverlay.renderFill(ctx, fill, Math.max(1 - this.ramp(0, fadeIn), this.ramp(fadeOut.start, fadeOut.duration)));
  }

  renderVoid(ctx) {
    const { width, height } = CONFIG.canvas;
    const { voidShade, stars } = CROSSING;
    const shade = ctx.createLinearGradient(0, 0, 0, height);
    [voidShade.top, voidShade.middle, voidShade.bottom].forEach((color, index) => shade.addColorStop(index / 2, color));
    ctx.fillStyle = shade;
    ctx.fillRect(-30, -30, width + 60, height + 60);
    const share = this.ramp(CROSSING.arrive.start - 1.4, 1.6);
    GlowDisc.render(ctx, this.center, height * 0.5, height * 0.8, this.colors[0], 0.35 * (1 - share));
    GlowDisc.render(ctx, this.center, height * 0.7, height * 0.9, this.colors[1], 0.4 * share);
    ctx.save();
    ctx.fillStyle = stars.color;
    this.stars.forEach(({ x, y, size, depth, speed }) => {
      const pace = speed[0] + (speed[1] - speed[0]) * depth ** 3;
      const top = ((y * height - this.time * pace) % height + height) % height;
      ctx.globalAlpha = 0.35 + 0.6 * depth;
      ctx.fillRect(x, top, size, size + pace * 0.022);
    });
    ctx.restore();
  }

  renderWorld(ctx, vista, { x, y, radius, color }) {
    const scale = Math.min(1, radius / this.reach + 0.04);
    ctx.save();
    ctx.beginPath();
    this.traceEdge(ctx, x, y, radius);
    ctx.clip();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.translate(-vista.width / 2, -vista.height / 2);
    vista.render(ctx, this.time);
    ctx.restore();
    if (radius >= this.reach) return;
    const { width, blur } = CROSSING.rim;
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = blur;
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(2, width * Math.min(1, radius / 160));
    ctx.beginPath();
    this.traceEdge(ctx, x, y, radius);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth *= 0.35;
    ctx.stroke();
    ctx.restore();
  }

  traceEdge(ctx, x, y, radius) {
    const { points, amount, rate } = CROSSING.rim;
    for (let index = 0; index < points; index++) {
      const angle = (index / points) * TAU;
      const wave = 1 + amount * (Math.sin(angle * 5 + this.time * rate) + Math.sin(angle * 3 - this.time * rate * 0.7));
      ctx.lineTo(x + Math.cos(angle) * radius * wave, y + Math.sin(angle) * radius * wave);
    }
    ctx.closePath();
  }

  renderOld(ctx) {
    const { start, duration, rise, least, fade } = CROSSING.leave;
    const share = this.ramp(start, duration);
    const alpha = 1 - this.ramp(start + duration, fade);
    if (alpha <= 0) return;
    const pull = Easing.out(share);
    ctx.save();
    ctx.globalAlpha = alpha;
    this.renderWorld(ctx, this.old, {
      x: this.center,
      y: CONFIG.canvas.height / 2 + rise * Easing.inOut(share),
      radius: share === 0 ? this.reach : least + (this.reach * 0.98 - least) * (1 - pull),
      color: this.colors[0],
    });
    ctx.restore();
  }

  renderNext(ctx) {
    const { start, duration, from, least } = CROSSING.arrive;
    if (this.time < start) return;
    const share = this.ramp(start, duration);
    this.renderWorld(ctx, this.next, {
      x: this.center,
      y: from + (CONFIG.canvas.height / 2 - from) * Easing.inOut(share),
      radius: share === 1 ? this.reach * 1.05 : least + (this.reach - least) * Easing.in(share),
      color: this.colors[1],
    });
  }

  renderStreaks(ctx) {
    const { from, full, until } = CROSSING.streaks;
    const alpha = this.ramp(from, full - from) * (1 - this.ramp(until - 0.6, 0.6));
    if (alpha <= 0) return;
    const { height } = CONFIG.canvas;
    ctx.save();
    ctx.lineCap = 'round';
    this.streaks.forEach(({ x, y, speed, length, width, side }) => {
      const span = height + length * 2;
      const top = ((y * span - this.time * speed) % span + span) % span - length;
      ctx.globalAlpha = alpha * 0.55;
      ctx.strokeStyle = this.colors[side];
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(x, top);
      ctx.lineTo(x, top + length);
      ctx.stroke();
    });
    ctx.restore();
  }

  renderHoops(ctx, front) {
    const { times, duration, width, height, line, runes, rune } = CROSSING.hoops;
    times.forEach((at, index) => {
      const share = this.ramp(at, duration);
      if (share <= 0 || share >= 1) return;
      const y = CONFIG.canvas.height + 120 - (CONFIG.canvas.height + 300) * share;
      const tilt = (CONFIG.canvas.height / 2 - y) / CONFIG.canvas.height;
      const tall = height * (0.35 + Math.abs(tilt) * 1.5);
      const color = this.colors[index < times.length / 2 ? 0 : 1];
      ctx.save();
      ctx.globalAlpha = Math.sin(share * Math.PI) ** 0.6;
      ctx.translate(this.center, y);
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 18;
      ctx.lineWidth = front ? line : line * 0.6;
      const [start, end] = (tilt < 0) === front ? [Math.PI, TAU] : [0, Math.PI];
      ctx.beginPath();
      ctx.ellipse(0, 0, width, tall, 0, start, end);
      ctx.stroke();
      ctx.shadowBlur = 0;
      for (let mark = 0; mark < runes; mark++) {
        const angle = ((mark / runes) * TAU + this.time * 0.8) % TAU;
        if (angle < start || angle >= end) continue;
        const size = front ? rune : rune * 0.65;
        const px = Math.cos(angle) * width * 1.08;
        const py = Math.sin(angle) * tall * 1.08;
        ctx.beginPath();
        ctx.moveTo(px, py - size * 1.5);
        ctx.lineTo(px + size, py);
        ctx.lineTo(px, py + size * 1.5);
        ctx.lineTo(px - size, py);
        ctx.fill();
      }
      ctx.restore();
    });
  }

  pose() {
    const { fall, land } = CROSSING;
    const dropping = Easing.in(this.ramp(land.at - land.drop, land.drop));
    const calm = 1 - this.ramp(land.at - land.drop * 2, land.drop * 2);
    const radius = this.player.radius * fall.landScale;
    const age = this.time - land.at;
    const press = age < 0 ? 0 : land.squash * Math.cos(this.ramp(land.at, land.settle) * Math.PI * 1.5) * (1 - this.ramp(land.at, land.settle));
    return {
      x: this.center + Math.sin(this.time * fall.swayRate) * fall.sway * calm,
      y: fall.y + Math.sin(this.time * fall.swayRate * 1.6) * fall.sway * 0.5 * calm + (land.ground - radius - fall.y) * dropping + radius * press,
      turn: Math.sin(this.time * fall.turnRate) * fall.turn * calm,
      wide: (fall.scale + (fall.landScale - fall.scale) * dropping) * (1 + press),
      tall: (fall.scale + (fall.landScale - fall.scale) * dropping) * (1 - press),
      calm,
    };
  }

  renderPlayer(ctx) {
    const { x, y, turn, wide, tall, calm } = this.pose();
    const { player } = this;
    const { fall, land } = CROSSING;
    if (this.time >= land.at) {
      ctx.save();
      ctx.globalAlpha = 0.3;
      ctx.fillStyle = '#0a0616';
      ctx.beginPath();
      ctx.ellipse(x, land.ground + 4, player.radius * fall.landScale * 1.1, 13, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    GlowDisc.render(ctx, x, y, player.radius * fall.scale * 3, this.colors[this.time < CROSSING.arrive.start - 0.6 ? 0 : 1], 0.55 * calm);
    for (let ghost = fall.trail; ghost > 0; ghost--) {
      if (calm <= 0) break;
      ctx.save();
      ctx.globalAlpha = 0.16 * calm * (1 - ghost / (fall.trail + 1));
      ctx.fillStyle = player.color;
      ctx.beginPath();
      ctx.arc(x + Math.sin(this.time * 3 - ghost) * 5, y - ghost * fall.trailGap, player.radius * fall.scale * (1 - ghost * 0.12), 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    ctx.scale(wide, tall);
    ctx.translate(-player.x, -player.y);
    player.renderSilhouette(ctx, this.time);
    player.renderFigure(ctx, this.time, false);
    ctx.restore();
  }

  renderDust(ctx) {
    const { at, ground, ring, dust } = CROSSING.land;
    if (this.time < at) return;
    const spread = Easing.out(this.ramp(at, ring.duration));
    const { settings } = this.next;
    ctx.save();
    if (spread < 1) {
      ctx.globalAlpha = 1 - spread;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = ring.width * (1 - spread) + 1;
      ctx.beginPath();
      ctx.ellipse(this.center, ground, ring.reach * spread, ring.reach * ring.height * spread, 0, 0, TAU);
      ctx.stroke();
    }
    const share = this.ramp(at, dust.duration);
    if (share < 1) {
      ctx.fillStyle = settings.ground.edge;
      this.dust.forEach(({ reach, rise, size }) => {
        ctx.globalAlpha = 0.8 * (1 - share);
        ctx.beginPath();
        ctx.arc(this.center + reach * Easing.out(share), ground - rise * Math.sin(share * Math.PI * 0.8), size * (0.6 + share * 0.8), 0, TAU);
        ctx.fill();
      });
    }
    ctx.restore();
  }
}
