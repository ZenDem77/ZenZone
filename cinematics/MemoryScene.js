import { CONFIG } from '../data/config.js';
import { MEMORY } from '../data/storyScenes.js';
import { GlowDisc } from '../effects/GlowDisc.js';
import { CompanionRenderer } from '../render/CompanionRenderer.js';
import { SeededRandom } from '../render/SeededRandom.js';
import { Song } from '../systems/Song.js';
import { CinematicOverlay } from './CinematicOverlay.js';
import { Easing } from './Easing.js';
import { StoryScene } from './StoryScene.js';
import { ScreenFit } from '../systems/ScreenFit.js';

const FRIENDS = ['matt', 'qyrie', 'terence', 'frank', 'zen'];

export class MemoryScene extends StoryScene {
  constructor(world, index) {
    super(world, MEMORY.duration);
    this.index = index;
    this.cues = [[0.3, () => world.sound(MEMORY.sounds[index].sound)]];
    const random = new SeededRandom(MEMORY.seed + index);
    this.dust = Array.from({ length: MEMORY.dust }, () => ({ x: random.range(0, CONFIG.canvas.width), y: random.range(0, CONFIG.canvas.height * MEMORY.horizon), size: random.range(0.6, 2), speed: random.range(4, 14), phase: random.range(0, 6) }));
  }

  start() {
    this.world.game.run.story.memories = this.index + 1;
  }

  get score() {
    const notes = this.world.game.run.keepsakes.filter((id) => id !== 'zen').slice(0, this.index + 1);
    return this.time < this.duration - MEMORY.fade ? Song.score('memory', notes) : null;
  }

  finish() {
    this.world.game.saveRun();
  }

  get opacity() {
    return Math.min(this.span(0, MEMORY.fade), 1 - this.span(this.duration - MEMORY.fade, MEMORY.fade));
  }

  get floor() {
    return CONFIG.canvas.height * MEMORY.horizon;
  }

  hudAlpha() {
    return 1 - this.opacity;
  }

  renderScreen(ctx) {
    const { width, height } = CONFIG.canvas;
    const { back, haze, ground, watcher } = MEMORY;
    ctx.save();
    ctx.globalAlpha = this.opacity;
    const sky = ctx.createLinearGradient(0, 0, 0, this.floor);
    sky.addColorStop(0, back);
    sky.addColorStop(1, haze);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = ground;
    ctx.fillRect(0, this.floor, width, height - this.floor);
    this.renderDust(ctx);
    this.scenes[this.index](ctx);
    CompanionRenderer.render(ctx, { x: ScreenFit.side + watcher.x, y: watcher.y + Math.sin(this.time * 2) * 4, time: this.time, scale: watcher.scale, face: 'sad', look: { x: 0, y: -1 }, form: { worn: this.world.game.run.companion.worn } });
    CinematicOverlay.renderSkipHint(ctx, CONFIG.bossIntro.skip, 50);
    ctx.restore();
  }

  renderDust(ctx) {
    ctx.save();
    ctx.fillStyle = '#c8d6f2';
    this.dust.forEach(({ x, y, size, speed, phase }) => {
      ctx.globalAlpha = this.opacity * (0.25 + 0.2 * Math.sin(this.time * 1.4 + phase));
      ctx.beginPath();
      ctx.arc(x + Math.sin(this.time + phase) * speed, (y + this.time * speed) % this.floor, size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  renderGate(ctx, x, scale = 1, glow = 1) {
    const { width, height, color, stone } = MEMORY.gate;
    const [w, h] = [width * scale, height * scale];
    GlowDisc.render(ctx, x, this.floor - h * 0.5, h * 1.2, color, 0.35 * glow);
    const arch = (grow) => {
      ctx.beginPath();
      ctx.moveTo(x - w / 2 - grow, this.floor);
      ctx.lineTo(x - w / 2 - grow, this.floor - h + w / 2);
      ctx.arc(x, this.floor - h + w / 2, w / 2 + grow, Math.PI, 0);
      ctx.lineTo(x + w / 2 + grow, this.floor);
      ctx.closePath();
    };
    ctx.fillStyle = stone;
    arch(16 * scale);
    ctx.fill();
    ctx.save();
    ctx.globalAlpha *= 0.35 + 0.65 * glow;
    ctx.fillStyle = color;
    arch(0);
    ctx.fill();
    ctx.restore();
  }

  renderLight(ctx, id, x, lift, { size = 1, dark = 0, opacity = 1 } = {}) {
    const { radius, glow } = MEMORY.light;
    if (opacity <= 0) return;
    const y = this.floor - 18 * size - lift;
    ctx.save();
    ctx.globalAlpha *= opacity;
    GlowDisc.render(ctx, x, y, glow * size, MEMORY.colors[id], 0.75 * (1 - dark));
    ctx.fillStyle = dark > 0.6 ? MEMORY.dimmed : MEMORY.colors[id];
    ctx.beginPath();
    ctx.arc(x, y, radius * size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  bounce(index, amount = 1) {
    return Math.abs(Math.sin(this.time * 5 + index * 1.1)) * MEMORY.light.bounce * amount;
  }

  scenes = [
    (ctx) => {
      const x = ScreenFit.side + MEMORY.gate.x;
      this.renderGate(ctx, x);
      FRIENDS.forEach((id, index) => {
        const at = 250 + index * 62 + this.time * 132;
        this.renderLight(ctx, id, Math.min(at, x), this.bounce(index), { opacity: 1 - Easing.clamp01((at - x + 30) / 60) });
      });
    },
    (ctx) => {
      const dark = this.span(0.8, 0.9);
      const gather = Easing.inOut(this.span(1.6, 1.3));
      const lift = Easing.inOut(this.span(3.2, 1.6)) * 74;
      const middle = CONFIG.canvas.width / 2;
      this.renderLight(ctx, 'zen', middle, lift, { dark });
      FRIENDS.slice(0, 4).forEach((id, index) => {
        const side = index < 2 ? -1 : 1;
        const near = index % 2 ? 30 : 58;
        const far = near + 130 + (index % 2) * 50;
        this.renderLight(ctx, id, middle + side * (far + (near - far) * gather), this.bounce(index, (1 - gather) * 0.4) + lift * 0.75);
      });
    },
    (ctx) => {
      const x = 420;
      this.renderGate(ctx, x, 1, 1 - this.span(2.4, 2.6) * 0.7);
      const at = x + Easing.clamp01((this.time - 1) / 5) * 420;
      this.renderLight(ctx, 'zen', at, 0, { opacity: this.span(0.9, 0.6), dark: 0.35 });
    },
    (ctx) => {
      const x = 380;
      this.renderGate(ctx, x, 1.9, 0.4);
      const at = x + 90 + this.time * 84;
      this.renderLight(ctx, 'zen', at, 0, { size: 2.1, dark: 0.3 + this.span(1.6, 0.8) * 0.3 });
      const fall = this.span(1.6, 1.5);
      if (fall <= 0) return;
      const from = x + 90 + 1.6 * 84;
      const y = this.floor - 48 + 40 * Easing.in(fall);
      GlowDisc.render(ctx, from - 34 * fall, y, 34 + Math.sin(this.time * 4) * 5, '#dcfbec', 0.9);
      ctx.fillStyle = '#fffaf0';
      ctx.beginPath();
      ctx.arc(from - 34 * fall, y, 5, 0, Math.PI * 2);
      ctx.fill();
    },
  ];
}
