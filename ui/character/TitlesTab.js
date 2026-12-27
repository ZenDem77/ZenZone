import { TITLE_LIMIT, TITLE_PAGE, TITLE_TEXT, TITLES } from '../../data/titles.js';
import { TitleEffect } from '../../systems/TitleEffect.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { GlyphRenderer } from '../GlyphRenderer.js';
import { UiSounds } from '../UiSounds.js';
import { CharacterTab } from './CharacterTab.js';
import { TouchTargets } from '../../systems/TouchTargets.js';

const GROUPS = {
  easy: Object.keys(TITLES).filter((id) => TITLES[id].easy),
  great: Object.keys(TITLES).filter((id) => !TITLES[id].easy),
};

export class TitlesTab extends CharacterTab {
  constructor(definition) {
    super(definition);
    this.hoveredId = null;
    this.group = 'easy';
  }

  get ids() {
    return GROUPS[this.group];
  }

  groupButtons(rect, simple) {
    const { left, top, width, height, gap, fontSize } = TITLE_PAGE.tabs;
    return Object.keys(GROUPS).map((group, index) => ({
      group,
      button: this.button({ x: rect.x + left + index * (width + gap), y: rect.y + top, width, height, fontSize, enabled: group !== this.group, label: TutorialText.pick(TITLE_TEXT[group], simple), sound: 'uiTick' }),
    }));
  }

  onOpen() {
    this.hoveredId = null;
  }

  rowRect(rect, index) {
    const { text } = this.settings;
    const top = text.title + text.heading;
    const height = Math.min(TITLE_PAGE.row, (rect.height - top) / this.ids.length);
    return { x: rect.x, y: rect.y + top + index * height, width: rect.width, height };
  }

  rowAt({ x, y }, rect) {
    return this.ids.find((_, index) => {
      const row = this.rowRect(rect, index);
      return x >= row.x && x <= row.x + row.width && y >= row.y && y < row.y + row.height;
    }) ?? null;
  }

  update(input, rect, { player, state, readOnly = false }) {
    const { titles } = state.game.run;
    const picked = this.groupButtons(rect, state.game.tutorialProgress.simpleMode).find(({ button }) => button.enabled && button.isClicked(input));
    if (picked) {
      this.group = picked.group;
      this.hoveredId = null;
      return;
    }
    if (readOnly) return;
    const id = this.rowAt(input.mouse, rect);
    this.hoveredId = titles.has(id) ? id : null;
    if (!id || !input.wasPressed('Mouse0')) return;
    if (!titles.toggle(id)) {
      UiSounds.emit('uiFail');
      return;
    }
    player.title?.refresh();
    UiSounds.emit(titles.wears(id) ? 'uiPress' : 'uiBack');
  }

  isHovering() {
    return this.hoveredId !== null;
  }

  render(ctx, rect, { state, mouse }) {
    const { run, tutorialProgress } = state.game;
    const { simpleMode } = tutorialProgress;
    const count = TutorialText.pick(TITLE_TEXT.count, simpleMode, { worn: run.titles.worn.length, limit: TITLE_LIMIT, count: run.titles.earned.length, max: Object.keys(TITLES).length });
    this.heading(ctx, rect, this.label, count);
    this.groupButtons(rect, simpleMode).forEach(({ button }) => button.render(ctx, mouse));
    this.ids.forEach((id, index) => TouchTargets.add(this.rowRect(rect, index)));
    this.ids.forEach((id, index) => this.renderRow(ctx, this.rowRect(rect, index), id, run, simpleMode));
  }

  renderRow(ctx, row, id, run, simple) {
    const { titles } = run;
    const { text } = this.settings;
    const { radius, glyph, glyphWidth, name, nameY, textY, gap, wash, locked } = TITLE_PAGE;
    const title = TITLES[id];
    const earned = titles.has(id);
    const worn = titles.wears(id);
    const secret = title.hidden === true && !earned;
    const pick = (entry, extra = {}) => TutorialText.pick(entry, simple, { ...TutorialText.values(), ...TitleEffect.values(id), ...extra });
    ctx.save();
    if (worn || this.hoveredId === id) {
      ctx.save();
      ctx.globalAlpha *= worn ? wash * 2 : wash;
      ctx.fillStyle = text.accent;
      ctx.beginPath();
      ctx.roundRect(row.x - 6, row.y + 1, row.width + 12, row.height - 3, 8);
      ctx.fill();
      ctx.restore();
    }
    if (!earned) ctx.globalAlpha *= locked;
    this.renderBadge(ctx, row.x + radius + 1, row.y + row.height / 2, secret ? null : title.glyph, worn ? text.accent : text.color, { radius, glyph, glyphWidth });
    ctx.restore();
    const left = row.x + radius * 2 + gap;
    this.text(ctx, secret ? '???' : pick(title.name), left, row.y + nameY, { size: name, bold: true, color: earned ? text.color : text.muted });
    this.text(ctx, pick(earned ? title.effect : secret ? title.hint : title.how), left, row.y + textY, { size: text.small, color: earned ? text.color : text.muted });
    const progress = titles.progress(id, run);
    const action = worn ? TITLE_TEXT.remove : titles.isFull ? TITLE_TEXT.full : TITLE_TEXT.wear;
    const side = earned && this.hoveredId === id ? action : worn ? TITLE_TEXT.worn : earned ? null : secret ? TITLE_TEXT.secret : progress === null ? null : TITLE_TEXT.progress;
    if (side) this.text(ctx, pick(side, { count: progress }), row.x + row.width, row.y + nameY, { size: text.small, bold: worn, color: worn ? text.accent : text.muted, align: 'right' });
  }

  renderBadge(ctx, x, y, shape, color, { radius, glyph, glyphWidth }) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = color;
    ctx.lineWidth = glyphWidth;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();
    if (shape) GlyphRenderer.draw(ctx, shape, radius * glyph, { color, lineWidth: glyphWidth });
    else this.text(ctx, '?', 0, 1, { size: radius, bold: true, color, align: 'center', baseline: 'middle' });
    ctx.restore();
  }
}
