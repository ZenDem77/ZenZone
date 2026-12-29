import { JOURNAL_VIEW } from '../../data/journalView.js';
import { TITLE_LIMIT, TITLE_TEXT, TITLES } from '../../data/titles.js';
import { TitleEffect } from '../../systems/TitleEffect.js';
import { TouchTargets } from '../../systems/TouchTargets.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { GlyphRenderer } from '../GlyphRenderer.js';
import { Pager } from '../menu/Pager.js';
import { ScreenTitle } from '../ScreenTitle.js';
import { Choice } from '../settings/Choice.js';
import { TextFit } from '../TextFit.js';
import { UiSounds } from '../UiSounds.js';
import { JournalHero } from './JournalHero.js';
import { PanelTab } from './PanelTab.js';
import { RowList } from './RowList.js';

const GROUPS = {
  easy: Object.keys(TITLES).filter((id) => TITLES[id].easy),
  great: Object.keys(TITLES).filter((id) => !TITLES[id].easy),
};

export class TitlesTab extends PanelTab {
  constructor(definition) {
    super(definition);
    this.groups = new Choice({ options: Object.keys(GROUPS).map((value) => ({ value, name: TITLE_TEXT[value] })) });
    this.pager = new Pager();
    this.rows = new RowList(this.page.list);
    this.hero = new JournalHero();
    this.show(Object.keys(GROUPS)[0]);
  }

  static get groups() {
    return GROUPS;
  }

  static facts(id, run, simple) {
    const { titles } = run;
    const title = TITLES[id];
    const earned = titles.has(id);
    const worn = titles.wears(id);
    const secret = title.hidden === true && !earned;
    const progress = titles.progress(id, run);
    const pick = (entry) => TutorialText.pick(entry, simple, { ...TutorialText.values(), ...TitleEffect.values(id), count: progress });
    const side = worn ? TITLE_TEXT.worn : earned ? null : secret ? TITLE_TEXT.secret : progress === null ? null : TITLE_TEXT.progress;
    return { earned, worn, name: secret ? '???' : pick(title.name), note: pick(earned ? title.effect : secret ? title.hint : title.how), side: side && pick(side), shape: secret ? null : title.glyph };
  }

  static badge(ctx, page, x, y, shape, color, { radius, glyph, glyphWidth }) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = color;
    ctx.lineWidth = glyphWidth;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();
    if (shape) GlyphRenderer.draw(ctx, shape, radius * glyph, { color, lineWidth: glyphWidth });
    else page.text(ctx, '?', 0, 1, { size: radius, bold: true, color, align: 'center', baseline: 'middle' });
    ctx.restore();
  }

  get page() {
    return JOURNAL_VIEW.titles;
  }

  get ids() {
    return GROUPS[this.group];
  }

  get shown() {
    const { perPage } = this.page;
    return this.ids.slice(this.pager.page * perPage, (this.pager.page + 1) * perPage).map((id) => ({ id }));
  }

  get chosenId() {
    return this.chosen ?? this.shown[0].id;
  }

  onOpen({ player, state }) {
    this.rows.clear();
    this.hero.reset(player);
    const { worn, earned } = state.game.run.titles;
    this.pickOut(worn[0] ?? earned[0] ?? GROUPS.easy[0]);
  }

  show(group) {
    this.group = group;
    this.chosen = null;
    this.pager.page = 0;
    this.pager.fit(Math.ceil(this.ids.length / this.page.perPage));
  }

  pickOut(id) {
    this.show(Object.keys(GROUPS).find((group) => GROUPS[group].includes(id)));
    this.pager.page = Math.floor(this.ids.indexOf(id) / this.page.perPage);
    this.chosen = id;
  }

  turn(side) {
    if (!this.pager.turn(side)) return false;
    this.chosen = null;
    return true;
  }

  groupsBox(rect) {
    const { y, width, height } = this.page.tabs;
    return { x: rect.x, y: rect.y + y, width, height };
  }

  place(rect) {
    this.groups.place(this.groupsBox(rect));
    this.pager.place(rect.x + rect.width, rect.y + this.page.tabs.y);
  }

  update(input, rect) {
    this.place(rect);
    if (this.pager.count > 1 && this.pager.update(input)) {
      this.chosen = null;
      return;
    }
    const { group } = this;
    this.groups.handleInput(input, group, (next) => this.show(next));
    if (this.group === group) this.chooseRow(input, rect);
  }

  chooseRow(input, rect) {
    this.chosen = this.rows.update(input, rect, this.shown) ?? this.chosen;
  }

  isHovering(mouse) {
    return this.groups.contains(mouse) || this.pager.isHovering(mouse) || this.rows.hovered !== null;
  }

  action({ state }) {
    const { titles } = state.game.run;
    const id = this.chosenId;
    const say = (entry, look = {}) => ({ label: this.pick(entry, state), ...look });
    if (titles.wears(id)) return say(TITLE_TEXT.remove, { quiet: true });
    if (!titles.has(id)) return say(TITLE_TEXT.locked, { enabled: false });
    return titles.isFull ? say(TITLE_TEXT.full, { enabled: false }) : say(TITLE_TEXT.wear);
  }

  act({ player, state }) {
    const { titles } = state.game.run;
    const id = this.chosenId;
    if (!UiSounds.result(titles.toggle(id), titles.wears(id) ? 'uiPress' : 'uiBack')) return;
    player.title?.refresh();
  }

  render(ctx, rect, { state, mouse }) {
    const { run, tutorialProgress: { simpleMode: simple } } = state.game;
    const { titles } = run;
    this.place(rect);
    this.heading(ctx, rect, this.label, this.pick(TITLE_TEXT.count, state, { worn: titles.worn.length, limit: TITLE_LIMIT, count: titles.earned.length, max: Object.keys(TITLES).length }));
    this.groups.draw(ctx, this.groupsBox(rect), { value: this.group, mouse, simple, fontSize: this.page.tabs.fontSize });
    this.pager.render(ctx, this, mouse);
    this.renderRows(ctx, rect, run, simple);
  }

  renderRows(ctx, rect, run, simple) {
    this.rows.render(rect, this.shown, ({ id }, row) => {
      this.row(ctx, row, { chosen: id === this.chosenId, hovered: id === this.rows.hovered });
      this.renderTitle(ctx, row, TitlesTab.facts(id, run, simple));
    });
  }

  renderTitle(ctx, { x, y, width, height }, { earned, worn, name, note, side, shape }) {
    const { badge, badgeX, glyph, glyphWidth, textX, right, nameY, textY, line, locked } = this.page.row;
    const { words } = this;
    const ink = earned ? words.color : words.muted;
    const room = width - textX - right;
    const lines = this.wrap(ctx, note, room, words.small);
    const [first, second] = lines.length > 1 ? [nameY - line / 4, textY - line / 2] : [nameY, textY];
    ctx.save();
    if (!earned) ctx.globalAlpha *= locked;
    TitlesTab.badge(ctx, this, x + badgeX, y + height / 2, shape, worn ? words.accent : words.color, { radius: badge, glyph, glyphWidth });
    ctx.restore();
    this.text(ctx, name, x + textX, y + first, { bold: true, color: ink });
    lines.forEach((text, row) => this.text(ctx, text, x + textX, y + second + row * line, { size: words.small, color: ink }));
    if (side) this.text(ctx, side, x + width - right, y + first, { size: words.small, bold: worn, color: worn ? words.accent : words.muted, align: 'right' });
  }

  slot({ x }, index) {
    const { y, apart } = this.page.slots;
    return { x: x + (index - (TITLE_LIMIT - 1) / 2) * apart, y };
  }

  updateStage(realDt, input, area, context) {
    const { radius } = this.page.slots;
    const place = { x: area.x + area.width / 2, room: area.width };
    const { worn } = context.state.game.run.titles;
    this.hero.stand(place);
    this.hero.update(realDt, input, context, area);
    const taken = worn.find((_, index) => Math.hypot(input.mouse.x - this.slot(place, index).x, input.mouse.y - this.slot(place, index).y) <= radius);
    if (!taken || !input.wasPressed('Mouse0')) return;
    this.pickOut(taken);
    UiSounds.emit('uiTick');
  }

  stageKey() {
    return 'hero';
  }

  renderStage(ctx, place, context) {
    const { run, tutorialProgress: { simpleMode } } = context.state.game;
    this.hero.stand(place);
    this.hero.render(ctx, context);
    Array.from({ length: TITLE_LIMIT }).forEach((_, index) => this.renderWorn(ctx, this.slot(place, index), run.titles.worn[index], simpleMode));
  }

  renderWorn(ctx, { x, y }, id, simple) {
    const { radius, dash, line, glyph, label, empty } = this.page.slots;
    const color = id ? label.color : empty;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = this.view.crystals.fill;
    ctx.strokeStyle = color;
    ctx.lineWidth = line;
    if (!id) ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (id) GlyphRenderer.draw(ctx, TITLES[id].glyph, radius * glyph, { color, lineWidth: line });
    ctx.restore();
    if (id) TouchTargets.circle(x, y, radius);
    ctx.save();
    ctx.font = TextFit.font(label.size, { bold: Boolean(id), family: this.font });
    const lines = TextFit.lines(ctx, TutorialText.pick(id ? TITLES[id].name : TITLE_TEXT.none, simple), label.room);
    ctx.restore();
    lines.forEach((text, row) => ScreenTitle.write(ctx, text, x, { ...label, color, y: y + label.drop + row * label.row }, { bold: Boolean(id), width: label.room, align: 'center' }));
  }
}
