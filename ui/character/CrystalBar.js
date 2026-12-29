import { CHARACTER_VIEW } from '../../data/characterScreen.js';
import { CONFIG } from '../../data/config.js';
import { CRYSTAL_SOURCE_LABEL, CRYSTAL_TEXT } from '../../data/crystalText.js';
import { CLASS_CRYSTAL, FINAL_CRYSTAL, RARITIES, UPGRADE_CRYSTAL } from '../../data/items.js';
import { TouchTargets } from '../../systems/TouchTargets.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { ItemIcon } from '../ItemIcon.js';
import { TextFit } from '../TextFit.js';
import { UiSounds } from '../UiSounds.js';

const CRYSTALS = [UPGRADE_CRYSTAL, CLASS_CRYSTAL, FINAL_CRYSTAL];

export class CrystalBar {
  constructor() {
    this.hovered = null;
    this.picked = null;
  }

  get look() {
    return CHARACTER_VIEW.crystals;
  }

  get shown() {
    return this.hovered ?? this.picked;
  }

  clear() {
    this.hovered = null;
    this.picked = null;
  }

  labels(right) {
    const { top, width, height, gap } = this.look;
    return CRYSTALS.map((item, index) => ({ item, x: right - this.look.right - width - (CRYSTALS.length - 1 - index) * (width + gap), y: top, width, height }));
  }

  update(input, right) {
    this.hovered = this.labels(right).find((label) => TouchTargets.holding(label, input.mouse))?.item ?? null;
    if (this.hovered) UiSounds.hover(`crystal-${this.hovered.id}`);
    if (!input.wasPressed('Mouse0')) return;
    this.picked = this.hovered;
    if (this.picked) UiSounds.emit('uiTick');
  }

  render(ctx, right, { player }) {
    const { icon, iconX, countX, size, radius, fill, edge, line, color } = this.look;
    for (const { item, x, y, width, height } of this.labels(right)) {
      TouchTargets.add({ x, y, width, height });
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x, y, width, height, radius);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = this.shown === item ? color : edge;
      ctx.lineWidth = line;
      ctx.stroke();
      ItemIcon.draw(ctx, item, x + iconX, y + height / 2, icon);
      ctx.fillStyle = color;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      TextFit.fillLine(ctx, `${player.inventory.count(item.id)}`, x + countX, y + height / 2 + 1, width - countX - radius / 2, size, { bold: true, family: CONFIG.characterScreen.font });
      ctx.restore();
    }
  }

  renderDetails(ctx, right, { player, state }) {
    const item = this.shown;
    if (!item) return;
    const { simpleMode } = state.game.tutorialProgress;
    const { width, padding, gap, title, size, line, section } = this.look.tooltip;
    const { tooltip, font } = CONFIG.characterScreen;
    const { text } = CHARACTER_VIEW;
    const { ink } = RARITIES[item.rarity];
    const values = TutorialText.values(player.classDef);
    const pick = (entry) => TutorialText.pick(entry, simpleMode, values);
    ctx.save();
    ctx.font = TextFit.font(size, { family: font });
    const about = TextFit.lines(ctx, pick(CRYSTAL_TEXT[item.id].about), width - padding * 2);
    const source = TextFit.lines(ctx, pick(CRYSTAL_TEXT[item.id].source), width - padding * 2);
    const height = padding * 2 + title + (about.length + source.length + 1) * line + section;
    const label = this.labels(right).find((entry) => entry.item === item);
    const x = Math.min(label.x, right - width);
    const y = label.y + label.height + gap;
    ctx.fillStyle = tooltip.background;
    ctx.strokeStyle = ink;
    ctx.lineWidth = this.look.line;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, this.look.radius);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    let at = y + padding + title * 0.8;
    const write = (value, color, look = {}) => {
      ctx.fillStyle = color;
      ctx.font = TextFit.font(look.size ?? size, { bold: look.bold, family: font });
      ctx.fillText(value, x + padding, at);
      at += line;
    };
    write(item.name, ink, { size: title, bold: true });
    about.forEach((value) => write(value, text.color));
    at += section;
    write(pick(CRYSTAL_SOURCE_LABEL), text.accent, { bold: true });
    source.forEach((value) => write(value, text.color));
    ctx.restore();
  }
}
