import { CONFIG } from '../data/config.js';
import { GLOSSARY_TERMS } from '../data/glossary.js';
import { LESSON_ICONS, LESSON_VIEW } from '../data/lessonView.js';
import { MENU_LAYOUT } from '../data/menuScreens.js';
import { TUTORIAL_UI } from '../data/tutorial.js';
import { TouchTargets } from '../systems/TouchTargets.js';
import { ScreenTitle } from '../ui/ScreenTitle.js';
import { TextFit } from '../ui/TextFit.js';
import { UiSounds } from '../ui/UiSounds.js';
import { PanelTab } from '../ui/character/PanelTab.js';
import { Pager } from '../ui/menu/Pager.js';
import { RichText } from './RichText.js';
import { TutorialText } from './TutorialText.js';

export class GlossaryPage extends PanelTab {
  constructor(progress) {
    super({ id: 'glossary', icon: LESSON_ICONS.glossary });
    this.progress = progress;
    this.pager = new Pager();
    this.hovered = null;
    this.links = [];
    this.refresh();
    this.selectedId = this.terms[0].id;
  }

  get label() {
    return TutorialText.pick(TUTORIAL_UI.glossary, this.progress.simpleMode);
  }

  get perPage() {
    const { columns, rows } = LESSON_VIEW.words;
    return columns * rows;
  }

  get entry() {
    return this.terms.find(({ id }) => id === this.selectedId);
  }

  refresh() {
    this.terms = GLOSSARY_TERMS.filter(({ id, locked }) => !locked || this.progress.words.has(id));
    this.pager.fit(Math.ceil(this.terms.length / this.perPage));
  }

  onOpen() {
    this.refresh();
    this.hovered = null;
  }

  select(termId) {
    const index = this.terms.findIndex(({ id }) => id === termId);
    if (index === -1) return;
    this.selectedId = termId;
    this.pager.page = Math.floor(index / this.perPage);
    UiSounds.emit('pageTurn');
  }

  turn(side) {
    return this.pager.turn(side);
  }

  step(by) {
    const next = this.terms[this.terms.indexOf(this.entry) + by];
    if (next) this.select(next.id);
    return Boolean(next);
  }

  chips({ x, room }) {
    const { columns, rows, top, height, gap, margin, most } = LESSON_VIEW.words;
    const wide = Math.min(most, room - margin * 2);
    const width = (wide - gap * (columns - 1)) / columns;
    const from = this.pager.page * this.perPage;
    return this.terms.slice(from, from + this.perPage).map((entry, index) => ({
      entry,
      x: x - wide / 2 + Math.floor(index / rows) * (width + gap),
      y: top + (index % rows) * (height + gap),
      width,
      height,
    }));
  }

  placePager({ x }) {
    const { action } = MENU_LAYOUT;
    this.pager.place(x + Pager.width / 2, action.y + (action.height - this.pager.arrows[0].height) / 2);
  }

  update(input, rect, { place }) {
    this.placePager(place);
    this.hovered = this.chips(place).find((chip) => TouchTargets.holding(chip, input.mouse))?.entry.id ?? null;
    if (this.hovered) UiSounds.hover(`term-${this.hovered}`);
    if (this.pager.update(input) || !input.wasPressed('Mouse0')) return;
    const picked = this.hovered ?? RichText.termAt(this.links, input.mouse);
    if (picked) this.select(picked);
  }

  isHovering(mouse) {
    return this.hovered !== null || this.pager.isHovering(mouse) || RichText.termAt(this.links, mouse) !== null;
  }

  renderStage(ctx, { place, values, mouse }) {
    const { count } = LESSON_VIEW.words;
    this.placePager(place);
    this.chips(place).forEach((chip) => this.renderChip(ctx, chip, values));
    this.pager.render(ctx, { text: (surface, value, x, y) => ScreenTitle.write(surface, value, x, { ...count, y: y + count.size * 0.32 }, { bold: true, align: 'center' }) }, mouse);
  }

  renderChip(ctx, { entry, x, y, width, height }, values) {
    const { radius, padding, size, line, chosenLine } = LESSON_VIEW.words.chip;
    const { active, activeInk } = this.view.list;
    const { theme } = CONFIG;
    const chosen = entry.id === this.selectedId;
    TouchTargets.add({ x, y, width, height });
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    ctx.fillStyle = chosen ? active : entry.id === this.hovered ? theme.buttonQuietHover : theme.buttonQuiet;
    ctx.fill();
    ctx.strokeStyle = chosen ? activeInk : theme.buttonTrim;
    ctx.lineWidth = chosen ? chosenLine : line;
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = chosen ? activeInk : theme.buttonText;
    TextFit.fillLine(ctx, TutorialText.pick(entry.term, this.progress.simpleMode, values), x + padding, y + height / 2 + 1, width - padding * 2, size, { bold: true, family: this.font });
    ctx.restore();
  }

  layout(ctx, width, values) {
    const { size, simple, lineGap } = LESSON_VIEW.words.text;
    const { simpleMode } = this.progress;
    const fontSize = simpleMode ? simple : size;
    ctx.save();
    ctx.font = TextFit.font(fontSize, { family: this.font });
    const lines = RichText.layout(ctx, TutorialText.pickRich(this.entry.definition, simpleMode, values), width);
    ctx.restore();
    return { lines, fontSize, lineHeight: fontSize * lineGap };
  }

  render(ctx, rect, { values }) {
    const { y, hintUp } = LESSON_VIEW.words.text;
    const { words } = this;
    const { lines, fontSize, lineHeight } = this.layout(ctx, rect.width, values);
    this.heading(ctx, rect, TutorialText.pick(this.entry.term, this.progress.simpleMode, values));
    ctx.save();
    ctx.font = TextFit.font(fontSize, { family: this.font });
    this.links = RichText.render(ctx, lines, { x: rect.x, y: rect.y + y, lineHeight, fontSize, align: 'left', color: words.color });
    ctx.restore();
    if (this.links.length > 0) this.text(ctx, TutorialText.pick(TUTORIAL_UI.glossaryNote, this.progress.simpleMode), rect.x + rect.width / 2, rect.y + rect.height - hintUp, { size: words.small, color: words.muted, align: 'center' });
  }
}
