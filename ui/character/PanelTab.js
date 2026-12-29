import { CHARACTER_VIEW } from '../../data/characterScreen.js';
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

  pick(entry, state, values = {}) {
    return TutorialText.pick(entry, state.game.tutorialProgress.simpleMode, values);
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
}
