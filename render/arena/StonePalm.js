import { ARENA_FLOOR, MOONGLASS_VIEW } from '../../data/arena.js';
import { STONE_PALM } from '../../data/pash/palm.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { PhoneSizes } from '../../systems/PhoneSizes.js';
import { Smoothness } from '../../systems/Smoothness.js';
import { MapRenderer } from '../MapRenderer.js';
import { MirrorFloor } from '../MirrorFloor.js';
import { PictureShelf } from '../PictureShelf.js';
import { CloudSea } from './CloudSea.js';
import { PalmFingers } from './PalmFingers.js';
import { PalmStone } from './PalmStone.js';

const TAU = Math.PI * 2;

export class StonePalm extends MirrorFloor {
  constructor(map) {
    super(map);
    this.sea = new CloudSea();
    this.fingers = new PalmFingers();
    this.shelf = new PictureShelf(1);
    this.settle();
  }

  settle() {
    this.curl = 0;
    this.roused = false;
    this.dust = 0;
  }

  rouse(boss, world) {
    if (this.roused || boss.phase < 2) return;
    this.roused = true;
    this.dust = STONE_PALM.curl.dust;
    world.sound('palmCurl');
    world.camera.shake(STONE_PALM.curl.shake);
  }

  update(dt) {
    super.update(dt);
    this.sea.update(dt, this.curl);
    this.dust = Math.max(0, this.dust - dt);
    if (this.roused) this.curl = Math.min(1, this.curl + dt / STONE_PALM.curl.time);
  }

  get bent() {
    return this.curl * this.curl * (3 - 2 * this.curl);
  }

  get stone() {
    const { half, scale: { high, low } } = STONE_PALM;
    const scale = PhoneSizes.on ? low : high;
    return this.shelf.take(scale, () => {
      const canvas = MapRenderer.createCanvas(half * 2 * scale, half * 2 * scale);
      const ctx = canvas.getContext('2d');
      ctx.scale(scale, scale);
      ctx.translate(half, half);
      PalmStone.paint(ctx);
      return canvas;
    });
  }

  renderAround(ctx, eye, view) {
    const { lantern, colors, curl: { dust } } = STONE_PALM;
    if (!CloudSea.covered(view)) this.sea.render(ctx, eye, view);
    this.renderStone(ctx, view);
    if (lantern.x - lantern.glow < view.right && lantern.y - lantern.glow < view.bottom) GlowDisc.render(ctx, lantern.x, lantern.y - 44, lantern.glow, colors.lantern, 0.34 + 0.05 * Math.sin(this.time * 7) * Math.sin(this.time * 2.3));
    this.fingers.render(ctx, { curl: this.bent, time: this.time, eye, dust: this.dust / dust });
  }


  renderStone(ctx, view) {
    const { half } = STONE_PALM;
    const { stone } = this;
    const scale = stone.width / (half * 2);
    const [left, top] = [view.left, view.top].map((edge) => Math.max(0, Math.floor((edge + half) * scale)));
    const [right, bottom] = [view.right, view.bottom].map((edge) => Math.min(stone.width, Math.ceil((edge + half) * scale)));
    if (right <= left || bottom <= top) return;
    ctx.drawImage(stone, left, top, right - left, bottom - top, left / scale - half, top / scale - half, (right - left) / scale, (bottom - top) / scale);
  }

  shore(ctx, reach) {
    const { points, wave } = STONE_PALM.shore;
    ctx.beginPath();
    for (let index = 0; index < points; index++) {
      const angle = (index / points) * TAU;
      const away = reach + (Math.sin(angle * 9 + this.time * 0.6) + Math.sin(angle * 5 - this.time * 0.4)) * wave * 0.5;
      ctx.lineTo(Math.cos(angle) * away, Math.sin(angle) * away);
    }
    ctx.closePath();
  }

  renderDepth(ctx, eye) {
    const { floor } = this.map;
    const { colors, water } = STONE_PALM;
    ctx.save();
    ctx.globalAlpha = water.opacity;
    ctx.fillStyle = colors.water;
    this.shore(ctx, floor);
    ctx.fill();
    ctx.fillStyle = MOONGLASS_VIEW.colors.star;
    this.stars.slice(0, Math.ceil(water.stars * Smoothness.look.sparks)).forEach(({ x, y, size, phase }) => {
      ctx.globalAlpha = 0.3 + 0.25 * Math.sin(this.time * 0.8 + phase);
      ctx.fillRect(x + eye.x * ARENA_FLOOR.stars.depth, y + eye.y * ARENA_FLOOR.stars.depth, size, size);
    });
    if (Smoothness.look.glitter) this.renderGlints(ctx);
    ctx.globalAlpha = this.calm * water.calm;
    ctx.fillStyle = water.warm;
    ctx.fillRect(-floor, -floor, floor * 2, floor * 2);
    ctx.restore();
  }

  renderGlints(ctx) {
    ctx.strokeStyle = this.look.mist;
    ctx.lineCap = 'round';
    ctx.lineWidth = 2.5;
    this.stars.slice(-STONE_PALM.water.glints).forEach(({ x, y, size, phase }) => {
      const long = 16 + size * 12;
      const drift = Math.sin(this.time * 0.5 + phase) * 14;
      ctx.globalAlpha = Math.max(0, 0.22 * Math.sin(this.time * 0.9 + phase * 3));
      ctx.beginPath();
      ctx.moveTo(x - long + drift, y);
      ctx.quadraticCurveTo(x + drift, y - 5, x + long + drift, y);
      ctx.stroke();
    });
  }

  renderRim(ctx) {
    const { floor } = this.map;
    const { foam, glow } = STONE_PALM.shore;
    const shine = ctx.createRadialGradient(0, 0, floor - glow, 0, 0, floor);
    shine.addColorStop(0, `${this.look.mist}00`);
    shine.addColorStop(1, this.look.mist);
    ctx.save();
    ctx.globalAlpha = 0.2 + 0.05 * Math.sin(this.time);
    ctx.fillStyle = shine;
    this.shore(ctx, floor);
    ctx.arc(0, 0, floor - glow, 0, TAU, true);
    ctx.fill();
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = this.look.mist;
    ctx.lineWidth = foam;
    this.shore(ctx, floor);
    ctx.stroke();
    ctx.restore();
  }
}
