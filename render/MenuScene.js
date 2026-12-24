import { CONFIG } from '../data/config.js';
import { COMPANION_VIEW } from '../data/companion.js';
import { MENU_SCENE } from '../data/menuScene.js';
import { CompanionLog } from '../world/CompanionLog.js';
import { CompanionRenderer } from './CompanionRenderer.js';
import { LandPainter } from './menu/LandPainter.js';
import { PortalPainter } from './menu/PortalPainter.js';
import { SkyPainter } from './menu/SkyPainter.js';
import { SeededRandom } from './SeededRandom.js';

const TAU = Math.PI * 2;

export class MenuScene {
  constructor() {
    this.time = 0;
    this.shift = { x: 0, y: 0 };
    this.gaze = { x: 0, y: 0 };
    this.hero = null;
    this.sky = new SkyPainter();
    this.land = new LandPainter();
    this.portal = new PortalPainter();
    const { motes, seed } = MENU_SCENE;
    const random = new SeededRandom(seed + 2);
    this.motes = Array.from({ length: motes.count }, () => ({ x: random.next() * CONFIG.canvas.width, y: random.next() * CONFIG.canvas.height, size: random.range(motes.minSize, motes.maxSize), phase: random.next() * TAU }));
  }

  setHero(classDef, path, run = null) {
    this.companion = run?.companion?.found ? CompanionRenderer.form({ companion: new CompanionLog(run.companion) }) : null;
    this.hero = new classDef.entity(classDef, 0, 0);
    this.hero.setLook(path.at(-1) ?? null);
    this.hero.aimAngle = -Math.PI / 2;
  }

  update(realDt, mouse) {
    const { width, height } = CONFIG.canvas;
    const { parallax, ease } = MENU_SCENE;
    this.time += realDt;
    const pull = Math.min(1, realDt * ease);
    const lean = (value, size) => Math.max(-1, Math.min(1, (value / size) * 2 - 1));
    this.gaze.x += (lean(mouse.x, width) - this.gaze.x) * pull;
    this.gaze.y += (lean(mouse.y, height) - this.gaze.y) * pull;
    this.shift = { x: -this.gaze.x * parallax, y: -this.gaze.y * parallax * 0.5 };
    this.sky.update(this.time);
  }

  render(ctx, name) {
    const theme = MENU_SCENE.themes[name] ?? MENU_SCENE.themes.menu;
    const { time, shift } = this;
    ctx.save();
    this.sky.render(ctx, theme, time, shift);
    this.land.renderIslands(ctx, theme, time, shift);
    this.land.renderRidges(ctx, theme, shift);
    if (theme.portal) this.portal.render(ctx, time, shift, this.gaze);
    this.land.renderGround(ctx, theme, time, shift);
    if (MENU_SCENE.heroOn.includes(name)) this.renderHero(ctx, theme);
    this.renderMotes(ctx, theme);
    this.renderShade(ctx, MENU_SCENE.shade[name] ?? MENU_SCENE.shade.page);
    ctx.restore();
  }

  renderHero(ctx, theme) {
    if (!this.hero) return;
    const { x, y, scale, depth, shadow, light } = MENU_SCENE.hero;
    const { radius } = this.hero;
    ctx.save();
    ctx.translate(x + this.shift.x * depth, y + this.shift.y * depth * 0.4);
    ctx.scale(scale, scale);
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 3.4);
    glow.addColorStop(0, theme.halo);
    glow.addColorStop(1, `${theme.halo}00`);
    ctx.save();
    ctx.globalAlpha = light;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 3.4, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = shadow;
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.ellipse(0, radius * 1.5, radius * 1.1, radius * 0.4, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
    this.hero.render(ctx, this.time);
    if (this.companion) this.renderCompanion(ctx);
    ctx.restore();
  }

  renderCompanion(ctx) {
    const { x, y, scale } = COMPANION_VIEW.menu;
    CompanionRenderer.render(ctx, { x: x + Math.sin(this.time * 0.7) * 7, y: y + Math.sin(this.time * 1.6) * 6, time: this.time, scale, look: this.gaze, form: this.companion });
  }

  renderMotes(ctx, theme) {
    const { rise, sway, depth } = MENU_SCENE.motes;
    const { height } = CONFIG.canvas;
    ctx.save();
    ctx.fillStyle = theme.mote;
    for (const { x, y, size, phase } of this.motes) {
      const lifted = (y - this.time * rise * (0.5 + size / 3) + height * 1000) % height;
      ctx.globalAlpha = 0.7 * Math.sin(this.time * 1.3 + phase) ** 2 * (0.3 + (0.7 * lifted) / height);
      ctx.beginPath();
      ctx.arc(x + Math.sin(this.time * 0.6 + phase) * sway + this.shift.x * depth, lifted, size, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  renderShade(ctx, dim) {
    const { width, height } = CONFIG.canvas;
    const outer = Math.hypot(width, height) / 2;
    const edge = ctx.createRadialGradient(width / 2, height / 2, outer * 0.45, width / 2, height / 2, outer);
    edge.addColorStop(0, 'rgba(4, 2, 14, 0)');
    edge.addColorStop(1, `rgba(4, 2, 14, ${MENU_SCENE.vignette})`);
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, width, height);
    if (dim <= 0) return;
    ctx.fillStyle = `rgba(8, 4, 24, ${dim})`;
    ctx.fillRect(0, 0, width, height);
  }
}
