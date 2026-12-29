import { MOONGLASS_SIGHT, MOONGLASS_VIEW } from '../data/arena.js';
import { ARENA_TEXT } from '../data/arenaText.js';
import { CONFIG } from '../data/config.js';
import { STORY_SCENE } from '../data/storyScenes.js';
import { GlowDisc } from '../effects/GlowDisc.js';
import { GiantShade } from '../render/GiantShade.js';
import { MoonglassRenderer } from '../render/MoonglassRenderer.js';
import { CinematicOverlay } from './CinematicOverlay.js';
import { Easing } from './Easing.js';
import { StoryScene } from './StoryScene.js';
import { Track } from './worldEnd/Track.js';

const TAU = Math.PI * 2;

export class MoonglassSight extends StoryScene {
  constructor(world, moonglass) {
    super(world, MOONGLASS_SIGHT.duration);
    this.moonglass = moonglass;
    this.place = moonglass.place;
    const { drop, reveal, self, name, back } = MOONGLASS_SIGHT;
    this.cues = [
      [0, () => world.sound('glassHush')],
      [2, () => world.sound('glassStill')],
      [drop.at, () => world.sound('glassDrop')],
      [reveal.open[0] + 0.5, () => world.sound('glassShapes')],
      [self.from, () => world.sound('glassSelf')],
      [name.at, () => world.sound('glassName')],
      [back, () => world.sound('glassReturn')],
    ];
  }

  get hushed() {
    return true;
  }

  start() {
    this.moonglass.glimpse = null;
    this.moonglass.sight = this;
  }

  skip() {}

  finish() {
    this.moonglass.sight = null;
    this.moonglass.log.seen = true;
    this.world.game.saveRun();
  }

  get presence() {
    const { glide, back } = MOONGLASS_SIGHT;
    return Math.min(this.span(0, glide), 1 - this.span(back, this.duration - back));
  }

  get dimming() {
    return Easing.inOut(this.presence);
  }

  play() {
    const { margin, zoom } = MOONGLASS_SIGHT;
    const { camera } = this.world;
    const wide = camera.viewHeight / (2 * (this.place.pool + margin));
    this.frame(this.place, wide * (1 + (zoom - 1) * Easing.inOut(this.span(2, 5))));
  }

  get reveal() {
    const { open, close } = MOONGLASS_SIGHT.reveal;
    return Easing.out(Track.ramp(this.time, ...open)) * (1 - Easing.inOut(Track.ramp(this.time, ...close)));
  }

  renderMirror(ctx, pool) {
    const { reveal, self } = MOONGLASS_SIGHT;
    const reach = this.reveal * pool * 1.15;
    if (reach > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, reach, 0, TAU);
      ctx.clip();
      this.renderGiants(ctx, pool);
      ctx.restore();
      ctx.save();
      ctx.strokeStyle = MOONGLASS_VIEW.colors.star;
      ctx.lineWidth = reveal.width;
      ctx.globalAlpha = 0.8 * (1 - this.reveal * 0.7);
      ctx.beginPath();
      ctx.arc(0, 0, reach, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
    if (this.time >= self.from) this.renderSelf(ctx);
    this.renderDrop(ctx);
  }

  renderGiants(ctx, pool) {
    const { angles, heights, color, edge, eye, eyesAt } = MOONGLASS_SIGHT.giants;
    const gaze = Track.smooth(this.time, eyesAt, eyesAt + 0.5);
    angles.forEach((angle, index) => {
      const tall = heights[index];
      ctx.save();
      ctx.translate(Math.cos(angle) * (pool + 8), Math.sin(angle) * (pool + 8));
      ctx.rotate(angle - Math.PI / 2);
      GiantShade.draw(ctx, tall, { color, edge, eye, gaze });
      ctx.restore();
    });
  }

  renderSelf(ctx) {
    const { from, to, start, end, eyesAt, eye } = MOONGLASS_SIGHT.self;
    const { player, game } = this.world;
    const share = Track.smooth(this.time, from, to);
    const y = start + (end - start) * share;
    const shown = Math.min(1, share * 3) * (1 - Track.smooth(this.time, 7.2, 7.6));
    if (shown <= 0) return;
    MoonglassRenderer.mirrored(ctx, player, game.clock, { x: 0, y }, 0.85 * shown);
    const open = Track.smooth(this.time, eyesAt, eyesAt + 0.25) * shown;
    if (open <= 0) return;
    GlowDisc.render(ctx, 0, y, player.radius * 1.5, eye, 0.35 * open);
    ctx.save();
    ctx.fillStyle = eye;
    ctx.globalAlpha = open;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(side * player.radius * 0.34, y, 2.6, 4.6 * open, 0, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  renderDrop(ctx) {
    const { at, fall, height } = MOONGLASS_SIGHT.drop;
    const share = Track.ramp(this.time, at - fall, at);
    if (share <= 0 || share >= 1) return;
    ctx.save();
    ctx.fillStyle = MOONGLASS_VIEW.colors.moon;
    ctx.beginPath();
    ctx.ellipse(0, -height * (1 - share * share), 3, 9, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  renderScreen(ctx) {
    const share = this.dimming;
    const { width, height } = CONFIG.canvas;
    const shade = ctx.createRadialGradient(width / 2, height / 2, height * 0.34, width / 2, height / 2, width * 0.6);
    shade.addColorStop(0, `${MOONGLASS_VIEW.colors.deep}00`);
    shade.addColorStop(1, MOONGLASS_VIEW.colors.deep);
    ctx.save();
    ctx.globalAlpha = 0.86 * share;
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
    CinematicOverlay.renderBars(ctx, STORY_SCENE.bars, share);
    this.renderName(ctx, share);
  }

  renderName(ctx, share) {
    const { at, y, size, spacing, rise, color, glow } = MOONGLASS_SIGHT.name;
    const shown = Easing.out(this.span(at, rise)) * share;
    if (shown <= 0) return;
    const letters = [...ARENA_TEXT.name.standard.toUpperCase()];
    ctx.save();
    ctx.font = `bold ${size}px ${CONFIG.theme.font}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 7;
    ctx.strokeStyle = MOONGLASS_VIEW.colors.deep;
    ctx.fillStyle = color;
    const wide = spacing * (1 + (1 - shown) * 1.6);
    const widths = letters.map((letter) => ctx.measureText(letter).width);
    let x = (CONFIG.canvas.width - widths.reduce((sum, each) => sum + each, 0) - wide * (letters.length - 1)) / 2;
    GlowDisc.render(ctx, CONFIG.canvas.width / 2, y, 330, glow, 0.35 * shown);
    ctx.globalAlpha = shown;
    letters.forEach((letter, index) => {
      ctx.strokeText(letter, x, y);
      ctx.fillText(letter, x, y);
      x += widths[index] + wide;
    });
    ctx.restore();
  }
}
