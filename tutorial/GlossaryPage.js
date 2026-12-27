import { CONFIG } from '../data/config.js';
import { GLOSSARY_TERMS } from '../data/glossary.js';
import { TUTORIAL_UI } from '../data/tutorial.js';
import { BookRenderer } from '../ui/character/BookRenderer.js';
import { TextFit } from '../ui/TextFit.js';
import { ThemePanel } from '../ui/ThemePanel.js';
import { UiSounds } from '../ui/UiSounds.js';
import { RichText } from './RichText.js';
import { TutorialText } from './TutorialText.js';
import { TouchMode } from '../systems/TouchMode.js';
import { Button } from '../ui/Button.js';
import { TouchTargets } from '../systems/TouchTargets.js';
import { PhoneSizes } from '../systems/PhoneSizes.js';
import { ScreenFit } from '../systems/ScreenFit.js';
import { PHONE_CARDS } from '../data/phoneSizes.js';
import { BigPage } from '../ui/BigPage.js';

export class GlossaryPage {
  constructor(progress) {
    this.progress = progress;
    this.selectedId = GLOSSARY_TERMS[0].id;
    this.sheet = 0;
    this.boxes = [];
    this.book = new BookRenderer();
    this.refresh();
    this.sides = PhoneSizes.on ? this.enlarge() : null;
  }

  enlarge() {
    const { left, right } = this.book.pages;
    const { width, height } = CONFIG.canvas;
    const wide = (width - ScreenFit.edge * 2) / 2;
    const tall = height - PHONE_CARDS.glossary.bottom;
    const sides = { left: new BigPage(), right: new BigPage() };
    sides.left.fit(left, { x: ScreenFit.edge, y: 0, width: wide, height: tall });
    sides.right.fit(right, { x: ScreenFit.edge + wide, y: 0, width: wide, height: tall });
    return sides;
  }

  fitDefinition(needed) {
    const { right } = this.book.pages;
    const side = this.sides?.right;
    if (side) side.fit({ ...right, height: Math.max(side.view.height / side.scale, needed) }, side.view);
  }

  get definitionHeight() {
    return this.sides?.right.page.height ?? this.book.pages.right.height;
  }

  point(side, mouse) {
    return this.sides?.[side].toPage(mouse) ?? mouse;
  }

  update(realDt) {
    Object.values(this.sides ?? {}).forEach((side) => side.update(realDt));
  }

  refresh() {
    this.terms = GLOSSARY_TERMS.filter(({ id, locked }) => !locked || this.progress.words.has(id));
    this.sheet = 0;
  }

  get settings() {
    return TouchMode.fit(CONFIG.tutorial.glossaryPage);
  }

  get perSheet() {
    const { rows, columns } = this.settings;
    return rows ? rows * columns : this.terms.length;
  }

  get sheets() {
    return Math.ceil(this.terms.length / this.perSheet);
  }

  get chips() {
    const from = Math.min(this.sheet, this.sheets - 1) * this.perSheet;
    return this.terms.slice(from, from + this.perSheet).map((entry, index) => ({ entry, ...this.chipRect(index) }));
  }

  turners() {
    if (this.sheets === 1) return [];
    const { left } = this.book.pages;
    const { margin, turner } = this.settings;
    const { width, height, bottom, fontSize } = turner;
    const y = left.y + left.height - bottom - height;
    return [[-1, left.x + margin, '<'], [1, left.x + left.width - margin - width, '>']].map(([step, x, label]) => {
      const to = this.sheet + step;
      return { to, button: new Button({ x, y, width, height, label, fontSize, enabled: to >= 0 && to < this.sheets, quiet: true, sound: 'pageTurn' }) };
    });
  }

  turnTo(sheet) {
    this.sheet = Math.min(this.sheets - 1, Math.max(0, sheet));
  }

  swipe(input) {
    const step = Number(Boolean(input.wasPressed('ArrowRight'))) - Number(Boolean(input.wasPressed('ArrowLeft')));
    const before = this.sheet;
    if (step !== 0) this.turnTo(before + step);
    if (this.sheet !== before) UiSounds.emit('pageTurn');
  }

  chipRect(index) {
    const { top, margin, columns, columnGap, chipHeight, chipGap } = this.settings;
    const { left } = this.book.pages;
    const width = (left.width - margin * 2 - columnGap * (columns - 1)) / columns;
    const rows = this.settings.rows ?? Math.ceil(this.terms.length / columns);
    return { x: left.x + margin + Math.floor(index / rows) * (width + columnGap), y: left.y + top + (index % rows) * (chipHeight + chipGap), width, height: chipHeight };
  }

  chipAt(point) {
    return this.chips.find((chip) => point.x >= chip.x && point.x <= chip.x + chip.width && point.y >= chip.y && point.y <= chip.y + chip.height) ?? null;
  }

  isHovering(mouse) {
    return this.chipAt(this.point('left', mouse)) !== null || RichText.termAt(this.boxes, this.point('right', mouse)) !== null;
  }

  select(termId) {
    if (!this.terms.some((entry) => entry.id === termId)) return;
    this.selectedId = termId;
    this.sides?.right.top();
    this.turnTo(Math.floor(this.terms.findIndex(({ id }) => id === termId) / this.perSheet));
    UiSounds.emit('pageTurn');
  }

  handleInput(input) {
    this.swipe(input);
    if (!input.wasPressed('Mouse0')) return;
    const turner = this.turners().find(({ button }) => button.isClicked(this.sides?.left.input(input) ?? input));
    if (turner) {
      this.turnTo(turner.to);
      return;
    }
    const chip = this.chipAt(this.point('left', input.mouse));
    if (chip) this.select(chip.entry.id);
    const link = RichText.termAt(this.boxes, this.point('right', input.mouse));
    if (link) this.select(link);
  }

  render(ctx, mouse, simple, values) {
    if (!this.sides) {
      this.book.render(ctx);
      this.renderTerms(ctx, mouse, simple, values);
      this.renderDefinition(ctx, simple, values);
      return;
    }
    this.sides.left.render(ctx, mouse, (point) => {
      this.book.render(ctx);
      this.renderTerms(ctx, point, simple, values);
    });
    this.sides.right.render(ctx, mouse, () => {
      this.book.render(ctx);
      this.renderDefinition(ctx, simple, values);
    });
  }

  renderTerms(ctx, mouse, simple, values) {
    const { theme } = CONFIG;
    const { titleY, titleSize, dividerY, margin } = this.settings;
    const { left } = this.book.pages;
    const centerX = left.x + left.width / 2;
    ctx.save();
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillStyle = theme.text;
    ctx.font = `bold ${titleSize}px ${theme.font}`;
    ctx.fillText(TutorialText.pick(TUTORIAL_UI.glossaryTitle, simple), centerX, left.y + titleY);
    ThemePanel.divider(ctx, centerX, left.y + dividerY, left.width - margin * 2);
    const hovered = this.chipAt(mouse);
    this.chips.forEach((chip) => this.renderChip(ctx, chip, chip.entry === hovered?.entry, simple, values));
    this.renderTurners(ctx, mouse);
    ctx.restore();
  }

  renderTurners(ctx, mouse) {
    const turners = this.turners();
    if (turners.length === 0) return;
    const { left } = this.book.pages;
    const { turner, titleSize } = this.settings;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = CONFIG.theme.text;
    ctx.font = `bold ${titleSize * 0.75}px ${CONFIG.theme.font}`;
    ctx.fillText(`${this.sheet + 1} / ${this.sheets}`, left.x + left.width / 2, turners[0].button.y + turner.height / 2);
    turners.forEach(({ button }) => button.render(ctx, mouse));
  }

  renderChip(ctx, { entry, x, y, width, height }, hovered, simple, values) {
    const { theme } = CONFIG;
    const { selected, chipSize, chipPadding, wash } = this.settings;
    const chosen = entry.id === this.selectedId;
    TouchTargets.add({ x, y, width, height });
    if (hovered) UiSounds.hover(`term-${entry.id}`);
    if (chosen || hovered) {
      ctx.save();
      ctx.globalAlpha *= chosen ? 1 : wash;
      ctx.fillStyle = selected;
      ctx.beginPath();
      ctx.roundRect(x, y, width, height, 4);
      ctx.fill();
      ctx.restore();
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = chosen ? theme.buttonText : theme.text;
    TextFit.fillLine(ctx, TutorialText.pick(entry.term, simple, values), x + chipPadding, y + height / 2 + 1, width - chipPadding * 2, chipSize, { bold: chosen });
  }

  renderDefinition(ctx, simple, values) {
    const { theme } = CONFIG;
    const { padding, titleSize, titleY, dividerY, textY, hintBottom, hintSize } = this.settings;
    const { right } = this.book.pages;
    const entry = GLOSSARY_TERMS.find((term) => term.id === this.selectedId);
    const width = right.width - padding * 2;
    const centerX = right.x + right.width / 2;
    ctx.save();
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillStyle = theme.text;
    TextFit.fillLine(ctx, TutorialText.pick(entry.term, simple, values), centerX, right.y + titleY, width, titleSize, { bold: true });
    ThemePanel.divider(ctx, centerX, right.y + dividerY, width);
    ctx.fillStyle = theme.textMuted;
    ctx.font = `italic ${hintSize}px ${theme.font}`;
    ctx.fillText(TutorialText.pick(TUTORIAL_UI.glossarySubtitle, simple), centerX, right.y + this.definitionHeight - hintBottom);
    ctx.textBaseline = 'top';
    const size = TutorialText.size(simple);
    ctx.font = `bold ${size}px ${theme.font}`;
    const layout = RichText.layout(ctx, TutorialText.pickRich(entry.definition, simple, values), width);
    this.boxes = RichText.render(ctx, layout, {
      x: right.x + padding,
      y: right.y + textY,
      lineHeight: size * CONFIG.tutorial.text.lineGap,
      fontSize: size,
      align: 'left',
      color: theme.text,
    });
    this.fitDefinition(textY + layout.lines.length * size * CONFIG.tutorial.text.lineGap + hintBottom * 2);
    ctx.restore();
  }
}
