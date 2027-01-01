import { ARENA_FLOOR } from '../../data/arena.js';
import { OLD_STAR } from '../../data/yori/oldStar.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { PhoneSizes } from '../../systems/PhoneSizes.js';
import { Smoothness } from '../../systems/Smoothness.js';
import { MapRenderer } from '../MapRenderer.js';
import { MirrorFloor } from '../MirrorFloor.js';
import { PictureShelf } from '../PictureShelf.js';
import { SandWind } from './SandWind.js';
import { StarGroove } from './StarGroove.js';
import { StarIron } from './StarIron.js';

const TAU = Math.PI * 2;

export class OldStar extends MirrorFloor {
  constructor(map) {
    super(map);
    this.wind = new SandWind();
    this.shelf = new PictureShelf(1);
    this.farShelf = new PictureShelf(1);
    this.settle();
  }

  settle() {
    this.storm = 0;
    this.roused = false;
    this.grooves = [];
    this.rings = [];
  }

  rouse(boss, world) {
    if (this.roused || boss.phase < 2) return;
    this.roused = true;
    world.sound('oldStarStorm');
    world.camera.shake(OLD_STAR.storm.shake);
  }

  carve(from, angle) {
    const { center, floor } = this.map;
    this.grooves.push(new StarGroove({ x: from.x - center.x, y: from.y - center.y }, angle, this.map.edgeDistance(from, angle), OLD_STAR.seed + this.grooves.length + floor));
  }

  step(player, world) {
    this.rings.push({ x: player.x, y: player.y + player.radius * 0.7, age: 0 });
    world.sound('oldStarStep');
    return true;
  }

  update(dt) {
    super.update(dt);
    this.grooves.forEach((groove) => groove.update(dt));
    if (this.roused) this.storm = Math.min(1, this.storm + dt / OLD_STAR.storm.time);
  }

  get picture() {
    const { half, scale } = OLD_STAR;
    return OldStar.take(this.shelf, half, scale);
  }

  get farPicture() {
    const { far } = OLD_STAR;
    return OldStar.take(this.farShelf, far.half, far);
  }

  warm() {
    return this.farPicture;
  }

  static take(shelf, half, { high, low }) {
    const scale = PhoneSizes.on ? low : high;
    return shelf.take(scale, () => {
      const canvas = MapRenderer.createCanvas(half * 2 * scale, half * 2 * scale);
      const ctx = canvas.getContext('2d');
      ctx.scale(scale, scale);
      ctx.translate(half, half);
      StarIron.paint(ctx, half);
      return canvas;
    });
  }

  renderAround(ctx, eye, view) {
    const { half, far, horizon, colors } = OLD_STAR;
    const wide = Math.max(-view.left, view.right, view.bottom) > half;
    if (view.top < horizon + 20) this.renderSky(ctx, eye, view);
    if (Math.max(-view.left, view.right, view.bottom) > far.half) {
      ctx.fillStyle = colors.sand;
      ctx.fillRect(view.left, horizon, view.right - view.left, Math.max(0, view.bottom - horizon));
    }
    if (wide) OldStar.renderPicture(ctx, view, this.farPicture, far.half);
    else OldStar.renderPicture(ctx, view, this.picture, half);
    if (!OldStar.covered(view)) this.wind.render(ctx, this.time, this.storm);
  }

  static covered({ left, top, right, bottom }) {
    return Math.hypot(Math.max(Math.abs(left), Math.abs(right)), Math.max(Math.abs(top), Math.abs(bottom))) <= OLD_STAR.solid;
  }

  renderSky(ctx, eye, view) {
    const { colors, horizon, sky: { moon, glow } } = OLD_STAR;
    const light = ctx.createLinearGradient(0, horizon - 420, 0, horizon + 20);
    light.addColorStop(0, colors.skyTop);
    light.addColorStop(0.55, colors.skyMid);
    light.addColorStop(1, colors.skyLow);
    ctx.fillStyle = light;
    ctx.fillRect(view.left, view.top, view.right - view.left, horizon + 20 - view.top);
    const x = moon.x + eye.x * moon.depth;
    GlowDisc.render(ctx, x, moon.y, glow, colors.skyLow, 0.5);
    ctx.fillStyle = colors.moon;
    ctx.beginPath();
    ctx.arc(x, moon.y, moon.radius, 0, TAU);
    ctx.fill();
    ctx.fillStyle = colors.moonShade;
    [[-70, 30, 34], [44, -46, 46], [84, 40, 22], [-26, -84, 24]].forEach(([dx, dy, size]) => {
      ctx.beginPath();
      ctx.arc(x + dx, moon.y + dy, size, 0, TAU);
      ctx.fill();
    });
  }

  static renderPicture(ctx, view, picture, half) {
    const scale = picture.width / (half * 2);
    const [left, top] = [view.left, view.top].map((edge) => Math.max(0, Math.floor((edge + half) * scale)));
    const [right, bottom] = [view.right, view.bottom].map((edge) => Math.min(picture.width, Math.ceil((edge + half) * scale)));
    if (right <= left || bottom <= top) return;
    ctx.drawImage(picture, left, top, right - left, bottom - top, left / scale - half, top / scale - half, (right - left) / scale, (bottom - top) / scale);
  }

  renderDepth(ctx, eye) {
    const { floor } = this.map;
    const { colors, reflection } = OLD_STAR;
    const { moon } = ARENA_FLOOR;
    const at = { x: eye.x * moon.depth, y: eye.y * moon.depth };
    this.grooves.forEach((groove) => groove.render(ctx));
    GlowDisc.render(ctx, at.x, at.y, moon.radius * 2, colors.skyLow, reflection.glow + this.calm * 0.1);
    if (Smoothness.look.glitter) {
      ctx.save();
      ctx.globalAlpha = reflection.moon * (1 + this.calm);
      ctx.translate(at.x, at.y);
      this.renderMoon(ctx);
      ctx.restore();
    }
    if (this.calm <= 0) return;
    ctx.save();
    ctx.globalAlpha = this.calm * reflection.calm;
    ctx.fillStyle = reflection.warm;
    ctx.fillRect(-floor, -floor, floor * 2, floor * 2);
    ctx.restore();
  }

  renderRings(ctx) {
    const { center } = this.map;
    const { colors, puffs: { time, size: [from, to], opacity } } = OLD_STAR;
    ctx.save();
    ctx.fillStyle = colors.shine;
    this.rings.filter(({ age }) => age < time).forEach(({ x, y, age }) => {
      const share = age / time;
      const reach = from + (to - from) * (1 - (1 - share) ** 2);
      ctx.globalAlpha = opacity * (1 - share);
      [-1, 1].forEach((side) => {
        ctx.beginPath();
        ctx.ellipse(x - center.x + side * reach * 0.8, y - center.y - share * 4, reach * 0.6, reach * 0.34, 0, 0, TAU);
        ctx.fill();
      });
    });
    ctx.restore();
  }

  renderRim(ctx) {
    const { floor } = this.map;
    const { width, glow, opacity } = OLD_STAR.rim;
    const shine = ctx.createRadialGradient(0, 0, floor - glow, 0, 0, floor);
    shine.addColorStop(0, `${this.look.mist}00`);
    shine.addColorStop(1, this.look.mist);
    ctx.save();
    ctx.globalAlpha = opacity + 0.04 * Math.sin(this.time);
    ctx.fillStyle = shine;
    ctx.beginPath();
    ctx.arc(0, 0, floor, 0, TAU);
    ctx.arc(0, 0, floor - glow, 0, TAU, true);
    ctx.fill();
    ctx.globalAlpha = 0.75;
    ctx.strokeStyle = this.look.mist;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(0, 0, floor, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }
}
