import { CONFIG } from '../data/config.js';
import { COMPANION } from '../data/companion.js';
import { COMPANION_TEXT } from '../data/companionText.js';
import { NAMING } from '../data/storyScenes.js';
import { SeededRandom } from '../render/SeededRandom.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { Easing } from './Easing.js';
import { StoryScene } from './StoryScene.js';

export class NamingScene extends StoryScene {
  constructor(world) {
    super(world, NAMING.duration);
    const { count, seed, speed, size } = NAMING.flakes;
    const random = new SeededRandom(seed);
    this.flakes = Array.from({ length: count }, () => ({ x: random.range(0, CONFIG.canvas.width), y: random.range(0, CONFIG.canvas.height), speed: random.range(...speed), size: random.range(...size), phase: random.range(0, 6) }));
    this.cues = [
      [NAMING.written.from - 0.4, () => world.sound('nameWritten')],
      [NAMING.written.from + NAMING.written.time, () => { this.companion.hop(); world.sound('snowTrill'); }],
    ];
  }

  start() {
    this.world.game.run.companion.named = true;
    this.play();
  }

  play() {
    const { player } = this.world;
    this.companion.puppet = { mood: 'scene', x: player.x, y: player.y - COMPANION.greet.lift - 8, look: player, face: this.time > NAMING.written.from ? 'happy' : 'wide' };
    this.frame({ x: player.x, y: player.y - 30 }, NAMING.zoom);
  }

  finish() {
    this.world.tell(COMPANION_TEXT.named);
    this.world.game.saveRun();
  }

  name(entry) {
    return TutorialText.pick(entry, this.world.game.tutorialProgress.simpleMode);
  }

  renderScreen(ctx) {
    const { old, written, fadeOut, y, size, color, outline, flakes } = NAMING;
    const { width, height } = CONFIG.canvas;
    const shown = 1 - this.span(fadeOut, NAMING.duration - fadeOut);
    ctx.save();
    ctx.fillStyle = color;
    this.flakes.forEach((flake) => {
      ctx.globalAlpha = 0.75 * this.presence;
      ctx.beginPath();
      ctx.arc(flake.x + Math.sin(this.time * 1.3 + flake.phase) * flakes.sway, (flake.y + this.time * flake.speed) % height, flake.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.font = `bold ${size}px ${CONFIG.theme.font}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 8;
    ctx.strokeStyle = outline;
    ctx.fillStyle = color;
    const write = (text, letterAlpha) => {
      let x = (width - ctx.measureText(text).width) / 2;
      [...text].forEach((letter, index) => {
        ctx.globalAlpha = letterAlpha(index, text.length);
        ctx.strokeText(letter, x, y);
        ctx.fillText(letter, x, y);
        x += ctx.measureText(letter).width;
      });
    };
    write(this.name(COMPANION_TEXT.unnamed), () => Math.min(this.span(0, old.from), 1 - this.span(old.from + 0.5, old.until - old.from)));
    write(this.name(COMPANION_TEXT.name), (index, count) => shown * Easing.clamp01(this.span(written.from, written.time) * count - index));
    ctx.restore();
    super.renderScreen(ctx);
  }
}
