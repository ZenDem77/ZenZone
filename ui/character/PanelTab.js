import { CHARACTER_VIEW } from '../../data/characterScreen.js';
import { JOURNAL_VIEW } from '../../data/journalView.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { CharacterTab } from './CharacterTab.js';

export class PanelTab extends CharacterTab {
  get view() {
    return CHARACTER_VIEW;
  }

  get words() {
    return CHARACTER_VIEW.text;
  }

  get buttonLook() {
    return CHARACTER_VIEW.button;
  }

  get panelWidth() {
    return CHARACTER_VIEW.panel.width;
  }

  turn() {
    return false;
  }

  action() {
    return null;
  }

  act() {}

  drop() {
    return null;
  }

  dropNow() {}

  stageKey() {
    return this.definition.id;
  }

  updateStage() {}

  renderStage() {}

  pick(entry, state, values = {}) {
    return TutorialText.pick(entry, state.game.tutorialProgress.simpleMode, { ...TutorialText.values(), ...values });
  }

  plate(ctx, { x, y, width, height }, { fill = this.settings.card.background, edge = this.settings.card.outlineColor, line = 1, faint = true, radius = 10 } = {}) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    ctx.fillStyle = fill;
    ctx.fill();
    if (faint) ctx.globalAlpha *= this.settings.card.outlineOpacity;
    ctx.strokeStyle = edge;
    ctx.lineWidth = line;
    ctx.stroke();
    ctx.restore();
  }

  row(ctx, rect, { chosen = false, hovered = false } = {}) {
    const { chosen: look } = JOURNAL_VIEW;
    const edge = this.words.accent;
    this.plate(ctx, rect, chosen ? { ...look, edge } : hovered ? { edge, line: 2, faint: false } : {});
  }

  bar(ctx, { x, y, width, height }, share) {
    const { back, color } = this.view.level.bar;
    const fill = (wide, ink) => {
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.roundRect(x, y, wide, height, height / 2);
      ctx.fill();
    };
    fill(width, back);
    if (share > 0) fill(Math.max(height, width * Math.min(1, share)), color);
  }

  tick(ctx, x, y, size, color, line) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = line;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x - size * 0.9, y);
    ctx.lineTo(x - size * 0.25, y + size * 0.7);
    ctx.lineTo(x + size, y - size * 0.75);
    ctx.stroke();
    ctx.restore();
  }

  paragraph(ctx, value, x, y, width, line, { size = this.words.small, ...options } = {}) {
    const lines = value ? this.wrap(ctx, value, width, size) : [];
    lines.forEach((text, index) => this.text(ctx, text, x, y + index * line, { size, ...options }));
    return y + lines.length * line;
  }
}
