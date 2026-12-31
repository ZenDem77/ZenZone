import { CONFIG } from '../../data/config.js';
import { SKILL_PAGE_TEXT } from '../../data/skillPages/text.js';
import { ScreenFit } from '../../systems/ScreenFit.js';
import { SkillNews } from '../../systems/SkillNews.js';
import { SkillPages } from '../../systems/SkillPages.js';
import { TouchMode } from '../../systems/TouchMode.js';
import { TouchTargets } from '../../systems/TouchTargets.js';
import { RichText } from '../../tutorial/RichText.js';
import { TouchWords } from '../../tutorial/TouchWords.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { GlyphRenderer } from '../GlyphRenderer.js';
import { NewsDot } from '../NewsDot.js';
import { TextFit } from '../TextFit.js';
import { ThemePanel } from '../ThemePanel.js';
import { UiSounds } from '../UiSounds.js';
import { PanelTab } from './PanelTab.js';

export class SkillsTab extends PanelTab {
  constructor(definition) {
    super(definition);
    this.chosen = 'attack';
    this.partId = null;
    this.trail = [];
    this.links = [];
    this.hovered = null;
    this.backButton = this.button({ ...this.page.back, x: 0, y: 0, label: '', quiet: true, sound: null });
  }

  static glyph(player, slot) {
    return ({ skill: player.pathGlyph, ultimate: player.ultimateGlyph }[slot] ?? player.classDef.skillGlyphs?.[slot]) ?? CONFIG.skillCluster.icons[slot]?.glyph;
  }

  get page() {
    return this.view.skills;
  }

  get hidesFigure() {
    return true;
  }

  get panelWidth() {
    const { margin, list } = this.view;
    return ScreenFit.right - ScreenFit.edge - margin * 2 - list.width - this.page.gap;
  }

  onOpen() {
    this.trail = [];
    this.links = [];
    this.hovered = null;
  }

  pages(player) {
    return SkillPages.of(player);
  }

  shown(pages) {
    const page = pages.find(({ slot }) => slot === this.chosen) ?? pages[0];
    return { page, part: page.parts.find(({ id }) => id === this.partId) ?? page.parts[0] };
  }

  show(slot, partId = null) {
    this.chosen = slot;
    this.partId = partId;
    this.links = [];
  }

  follow(target, { page, part }) {
    const [slot, partId] = target.split('/');
    this.trail.push({ slot: page.slot, partId: part.id, name: part.name });
    this.show(slot, partId);
  }

  goBack() {
    const { slot, partId } = this.trail.pop();
    this.show(slot, partId);
  }

  tileRect(rect, index, count) {
    const { width, height, gap } = this.page.tile;
    const wide = Math.min(width, (rect.width - gap * (count - 1)) / count);
    return { x: rect.x + index * (wide + gap), y: rect.y, width: wide, height };
  }

  bodyTop(rect) {
    return rect.y + this.page.tile.height + this.page.part.top;
  }

  partRect(rect, index) {
    const { width, height, step } = this.page.part;
    return { x: rect.x, y: this.bodyTop(rect) + index * step, width, height };
  }

  columns(rect, page) {
    const { part, column, numbers } = this.page;
    const x = rect.x + (page.parts.length > 1 ? part.width + column : 0);
    const numbersX = rect.x + rect.width - numbers.width;
    return { x, width: numbersX - column - x, numbersX, top: this.bodyTop(rect), bottom: rect.y + rect.height };
  }

  placeBack(rect, page) {
    const { x, bottom } = this.columns(rect, page);
    const { height } = this.page.back;
    Object.assign(this.backButton, { x, y: bottom - height });
  }

  targetAt(mouse, rect, pages, { page, part }) {
    const slot = pages.find((_, index) => TouchTargets.holding(this.tileRect(rect, index, pages.length), mouse))?.slot;
    if (slot) return { key: `skill-${slot}`, sound: 'uiTick', act: () => this.jump(slot) };
    const over = page.parts.length > 1 && page.parts.find((_, index) => TouchTargets.holding(this.partRect(rect, index), mouse));
    if (over) return { key: `part-${over.id}`, sound: 'uiTick', act: () => this.jump(page.slot, over.id) };
    if (this.trail.length > 0 && this.backButton.contains(mouse)) return { key: 'back', sound: 'uiBack', act: () => this.goBack() };
    const target = this.linkAt(mouse);
    return target ? { key: `link-${target}`, sound: 'pageTurn', act: () => this.follow(target, { page, part }) } : null;
  }

  linkAt(mouse) {
    if (!TouchMode.on) return RichText.termAt(this.links, mouse);
    const gap = (box) => {
      const middle = TouchTargets.middle(box);
      return Math.hypot(middle.x - mouse.x, middle.y - mouse.y);
    };
    return this.links.filter(({ finger }) => TouchTargets.holding(finger, mouse)).sort((one, other) => gap(one) - gap(other))[0]?.term ?? null;
  }

  fingerRoom(box, { x, width }) {
    const { finger } = this.page.link;
    const wide = Math.max(finger, box.width);
    const tall = Math.max(finger, box.height);
    const { x: middleX, y: middleY } = TouchTargets.middle(box);
    return { x: Math.min(x + width - wide, Math.max(x, middleX - wide / 2)), y: middleY - tall / 2, width: wide, height: tall };
  }

  jump(slot, partId = null) {
    this.trail = [];
    this.show(slot, partId);
  }

  update(input, rect, { player, state }) {
    const pages = this.pages(player);
    const shown = this.shown(pages);
    SkillNews.read(this.runOf(state, player), player, shown.page.slot, shown.part);
    this.placeBack(rect, shown.page);
    const target = this.targetAt(input.mouse, rect, pages, shown);
    this.hovered = target?.key ?? null;
    if (!target) return;
    UiSounds.hover(target.key);
    if (!input.wasPressed('Mouse0')) return;
    target.act();
    UiSounds.emit(target.sound);
  }

  runOf(state, player) {
    return state.game.run ?? player;
  }

  isHovering() {
    return this.hovered !== null;
  }

  render(ctx, rect, { player, state, mouse }) {
    const pages = this.pages(player);
    const { page, part } = this.shown(pages);
    const run = this.runOf(state, player);
    const isNew = (slot, entry) => SkillNews.has(run, player, slot, entry);
    pages.forEach((entry, index) => {
      const glyph = entry.slot === 'passives' ? this.page.passives : SkillsTab.glyph(player, entry.slot);
      this.renderTile(ctx, this.tileRect(rect, index, pages.length), entry, { glyph, active: entry === page, fresh: entry.parts.some((each) => isNew(entry.slot, each)) });
    });
    if (page.parts.length > 1) page.parts.forEach((entry, index) => this.renderPart(ctx, this.partRect(rect, index), entry, { active: entry === part, fresh: isNew(page.slot, entry) }));
    if (part.rows.length > 0) this.renderDivider(ctx, this.columns(rect, page));
    this.renderWords(ctx, this.columns(rect, page), page, part, state);
    this.renderNumbers(ctx, this.columns(rect, page), part, state);
    if (this.trail.length > 0) this.renderBack(ctx, rect, page, state, mouse);
  }

  renderTile(ctx, rect, { slot, label }, { glyph, active, fresh }) {
    const { icon, iconY, labelY, label: size, line, chosenLine, fill, chosen, edge, ring, color, active: ink, radius } = this.page.tile;
    TouchTargets.add(rect);
    this.plate(ctx, rect, { fill: active ? chosen : fill, edge: active || this.hovered === `skill-${slot}` ? ring : edge, line: active ? chosenLine : line, faint: false, radius });
    const center = rect.x + rect.width / 2;
    ctx.save();
    ctx.translate(center, rect.y + iconY);
    GlyphRenderer.draw(ctx, glyph, icon, { color, lineWidth: line });
    ctx.restore();
    this.text(ctx, label, center, rect.y + labelY, { size, bold: active, color: active ? ink : color, align: 'center' });
    if (fresh) this.renderDot(ctx, rect);
  }

  renderPart(ctx, rect, { id, name, tag }, { active, fresh }) {
    const { padding, name: size, nameY, taggedY, tag: tagSize, tagY, line, chosenLine, fill, edge, tagActive, radius } = this.page.part;
    const { chosen, ring, active: ink } = this.page.tile;
    TouchTargets.add(rect);
    this.plate(ctx, rect, { fill: active ? chosen : fill, edge: active || this.hovered === `part-${id}` ? ring : edge, line: active ? chosenLine : line, faint: false, radius });
    ctx.fillStyle = active ? ink : this.words.color;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    TextFit.fillLine(ctx, name, rect.x + padding, rect.y + (tag ? taggedY : nameY), rect.width - padding * 2, size, { bold: true, family: this.font });
    if (tag) this.text(ctx, tag, rect.x + padding, rect.y + tagY, { size: tagSize, color: active ? tagActive : this.words.muted });
    if (fresh) this.renderDot(ctx, rect);
  }

  renderDot(ctx, { x, y, width }) {
    const { inset, radius } = this.page.dot;
    NewsDot.render(ctx, x + width - inset, y + inset, radius);
  }

  renderDivider(ctx, { numbersX, top, bottom }) {
    const { width, opacity } = this.page.divider;
    ctx.save();
    ctx.globalAlpha *= opacity;
    ctx.fillStyle = this.words.color;
    ctx.fillRect(numbersX - this.page.column / 2, top, width, bottom - top);
    ctx.restore();
  }

  renderBack(ctx, rect, page, state, mouse) {
    this.placeBack(rect, page);
    this.backButton.label = this.pick(SKILL_PAGE_TEXT.back, state, { name: this.trail.at(-1).name });
    this.backButton.render(ctx, mouse);
  }

  knows({ chapter }, state) {
    return state.game.run?.scroll?.isDone(chapter) === true;
  }

  wordBlocks(part, state) {
    const { text, note } = this.page;
    const { simpleMode } = state.game.tutorialProgress;
    const say = (entry) => TutorialText.pickRich(entry, simpleMode);
    const blocks = [{ said: say(part.text), look: text, color: this.words.color }];
    if (part.secret) {
      const known = this.knows(part.secret, state);
      const said = known ? say(part.secret.text) : this.pick(SKILL_PAGE_TEXT.secret, state, { book: this.pick(part.secret.book, state) });
      blocks.push({ said, look: known ? text : note, color: known ? this.words.accent : this.words.muted });
    }
    if (!simpleMode) part.notes.forEach((entry) => blocks.push({ said: say(entry), look: note, color: this.words.muted, gem: true }));
    return blocks;
  }

  layoutWords(ctx, width, part, state) {
    const { title, text, note } = this.page;
    let y = title.y + title.below;
    const blocks = this.wordBlocks(part, state).map((block, index, all) => {
      const { size, line } = block.look;
      const indent = block.gem ? note.indent : 0;
      if (block.gem && !all[index - 1].gem) y += text.gap;
      ctx.font = TextFit.font(size, { family: this.font });
      const layout = RichText.layout(ctx, block.said, width - indent);
      const placed = { ...block, layout, indent, y };
      y += layout.lines.length * line + (block.gem ? note.gap : 0);
      return placed;
    });
    return { blocks, height: y };
  }

  renderWords(ctx, { x, width, top }, { slot }, part, state) {
    const { title, key, note } = this.page;
    const input = (CONFIG.skillCluster.icons[slot] ?? CONFIG.skillCluster[slot])?.key;
    const keyWidth = input ? this.renderKey(ctx, TouchWords.caps([input])[0].label, x + width, top + key.height / 2) + key.gap : 0;
    ctx.fillStyle = this.words.color;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    TextFit.fillLine(ctx, part.name, x, top + title.y, width - keyWidth, title.size, { bold: true, family: this.font });
    this.links = this.layoutWords(ctx, width, part, state).blocks.flatMap(({ layout, look, color, gem, indent, y }) => {
      ctx.font = TextFit.font(look.size, { family: this.font });
      if (gem) {
        ctx.fillStyle = this.words.accent;
        ThemePanel.gem(ctx, x + note.gemX, top + y + look.size / 2 + 1, note.gem);
      }
      return RichText.render(ctx, layout, { x: x + indent, y: top + y, lineHeight: look.line, fontSize: look.size, align: 'left', color, targets: false }).map((box) => ({ ...box, finger: this.fingerRoom(box, { x, width }) }));
    });
    this.links.forEach(({ finger }) => TouchTargets.add(finger));
  }

  numberRows(part, state) {
    const known = !part.secret || this.knows(part.secret, state);
    const rows = part.rows.filter(({ secret }) => known || !secret);
    return { rows, improvements: [...new Set(rows.map(({ improved }) => improved).filter(Boolean))] };
  }

  numbersHeight(part, state) {
    const { y, row, improved } = this.page.numbers;
    const { rows, improvements } = this.numberRows(part, state);
    return y + (rows.length - 1) * row + improvements.length * improved.line + improved.gap;
  }

  renderNumbers(ctx, { numbersX: x, top }, part, state) {
    const { width, y, row, label, value, gap, ruleY, improved } = this.page.numbers;
    const { rows, improvements } = this.numberRows(part, state);
    const right = x + width;
    rows.forEach((entry, index) => {
      const at = top + y + index * row;
      this.text(ctx, entry.value, right, at, { size: value, bold: true, align: 'right', color: entry.improved ? this.words.good : this.words.color });
      const room = width - this.measure(entry.value, value) - gap;
      ctx.fillStyle = this.words.muted;
      ctx.textAlign = 'left';
      TextFit.fillLine(ctx, entry.label, x, at, room, label, { family: this.font });
      this.rule(ctx, x, at + ruleY, width);
    });
    improvements.forEach((name, index) => {
      const at = top + y + rows.length * row + improved.gap + index * improved.line;
      ctx.fillStyle = this.words.good;
      ThemePanel.gem(ctx, x + improved.gem, at - improved.gem - 1, improved.gem);
      this.text(ctx, this.pick(SKILL_PAGE_TEXT.improved, state, { name }), x + improved.indent, at, { size: label, color: this.words.good });
    });
  }

  rule(ctx, x, y, width) {
    ctx.save();
    ctx.globalAlpha *= this.settings.stats.ruleOpacity;
    ctx.fillStyle = this.words.color;
    ctx.fillRect(x, y, width, 1);
    ctx.restore();
  }

  renderKey(ctx, key, right, centerY) {
    const { height, padding, size, line } = this.page.key;
    const width = this.measure(key, size) + padding * 2;
    ctx.save();
    ctx.strokeStyle = this.words.color;
    ctx.lineWidth = line;
    ctx.beginPath();
    ctx.roundRect(right - width, centerY - height / 2, width, height, height / 2);
    ctx.stroke();
    ctx.restore();
    this.text(ctx, key, right - width / 2, centerY + 1, { size, bold: true, align: 'center', baseline: 'middle' });
    return width;
  }
}
