import { ARENA_PANEL } from '../../data/arena.js';
import { ARENA_TEXT } from '../../data/arenaText.js';
import { CONFIG } from '../../data/config.js';
import { ArenaRoster } from '../../systems/ArenaRoster.js';
import { TouchTargets } from '../../systems/TouchTargets.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { Button } from '../Button.js';
import { ThemePanel } from '../ThemePanel.js';
import { UiSounds } from '../UiSounds.js';
import { BossCard } from './BossCard.js';

const TURNS = [['ArrowLeft', -1], ['KeyA', -1], ['ArrowRight', 1], ['KeyD', 1]];

export class BossList {
  constructor(game) {
    this.game = game;
    this.active = false;
    this.entries = [];
    this.index = 0;
    this.time = 0;
    this.shown = 0;
    const { panel, arrow, button } = ARENA_PANEL;
    const { width } = CONFIG.canvas;
    this.panel = { ...panel, x: (width - panel.width) / 2 };
    const y = panel.y + (panel.height - arrow.height) / 2;
    this.arrows = [-1, 1].map((side) => ({ side, button: new Button({ x: side < 0 ? this.panel.x - arrow.gap - arrow.width : this.panel.x + panel.width + arrow.gap, y, width: arrow.width, height: arrow.height, label: '', quiet: true, sound: null }) }));
    const row = { y: panel.y + panel.height - button.bottom - button.height, height: button.height, fontSize: button.fontSize, label: '' };
    const left = (width - button.fight - button.close - button.gap) / 2;
    this.closeButton = new Button({ ...row, x: left, width: button.close, quiet: true, sound: 'uiClose' });
    this.fightButton = new Button({ ...row, x: left + button.close + button.gap, width: button.fight, sound: null });
  }

  open({ entries = ArenaRoster.shown(), at = null } = {}) {
    this.active = true;
    this.entries = entries;
    this.index = Math.max(0, entries.findIndex(({ id }) => id === at));
    this.shown = 0;
    UiSounds.emit('uiOpen');
  }

  close() {
    this.active = false;
  }

  get entry() {
    return this.entries[this.index] ?? null;
  }

  canTurn(side) {
    return this.index + side >= 0 && this.index + side < this.entries.length;
  }

  turn(side) {
    if (!this.canTurn(side)) return;
    this.index += side;
    this.shown = 0;
    UiSounds.emit('pageTurn');
  }

  update(dt) {
    this.time += dt;
    this.shown = Math.min(1, this.shown + dt * ARENA_PANEL.open);
  }

  get buttons() {
    return [this.closeButton, ...(this.entry ? [this.fightButton] : []), ...this.arrows.filter(({ side }) => this.canTurn(side)).map(({ button }) => button)];
  }

  isHovering(mouse) {
    return this.buttons.some((button) => button.isHovered(mouse));
  }

  handleInput(input) {
    if (input.wasPressed('Escape')) {
      UiSounds.emit('uiClose');
      return 'close';
    }
    if (this.closeButton.isClicked(input)) return 'close';
    if (this.entry && (input.wasPressed('Enter') || this.fightButton.isClicked(input))) return { fight: this.entry };
    const arrow = this.arrows.find(({ side, button }) => this.canTurn(side) && button.isClicked(input));
    const side = arrow?.side ?? TURNS.find(([key]) => input.wasPressed(key))?.[1] ?? Math.sign(input.takeWheel());
    if (side) this.turn(side);
    return null;
  }

  render(ctx, mouse) {
    const { run, tutorialProgress } = this.game;
    const simple = tutorialProgress.simpleMode;
    const { dim, title, panel } = ARENA_PANEL;
    const { width, height } = CONFIG.canvas;
    const say = (words) => TutorialText.pick(words, simple);
    TouchTargets.clear();
    ctx.save();
    ctx.fillStyle = dim;
    ctx.fillRect(0, 0, width, height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = CONFIG.theme.buttonText;
    ctx.font = `bold ${title.size}px ${CONFIG.theme.font}`;
    ctx.fillText(say(ARENA_TEXT.name), width / 2, title.y);
    ThemePanel.board(ctx, this.panel.x, panel.y, panel.width, panel.height);
    if (this.entry) {
      ctx.save();
      ctx.globalAlpha = this.shown;
      BossCard.render(ctx, this.entry, { x: this.panel.x, y: panel.y, run, simple, time: this.time });
      ctx.restore();
    } else {
      ctx.fillStyle = CONFIG.theme.text;
      ctx.font = `bold 28px ${CONFIG.theme.font}`;
      ctx.fillText(say(ARENA_TEXT.empty), width / 2, panel.y + panel.height * 0.4);
    }
    this.closeButton.label = say(ARENA_TEXT.close);
    this.fightButton.label = say(ARENA_TEXT.fight);
    this.buttons.forEach((button) => button.render(ctx, mouse));
    this.renderChevrons(ctx);
    this.renderDots(ctx);
    ctx.restore();
  }

  renderChevrons(ctx) {
    const { glyph, line } = ARENA_PANEL.arrow;
    ctx.strokeStyle = CONFIG.theme.buttonText;
    ctx.lineWidth = line;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    this.arrows.filter(({ side }) => this.canTurn(side)).forEach(({ side, button }) => {
      const x = button.x + button.width / 2;
      const y = button.y + button.height / 2;
      ctx.beginPath();
      ctx.moveTo(x - side * glyph * 0.5, y - glyph);
      ctx.lineTo(x + side * glyph * 0.5, y);
      ctx.lineTo(x - side * glyph * 0.5, y + glyph);
      ctx.stroke();
    });
  }

  renderDots(ctx) {
    if (this.entries.length < 2) return;
    const { y, gap, radius } = ARENA_PANEL.dots;
    ctx.fillStyle = CONFIG.theme.buttonText;
    this.entries.forEach((_, index) => {
      ctx.globalAlpha = index === this.index ? 1 : 0.4;
      ctx.beginPath();
      ctx.arc(CONFIG.canvas.width / 2 + (index - (this.entries.length - 1) / 2) * gap, y, radius * (index === this.index ? 1.5 : 1), 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }
}
