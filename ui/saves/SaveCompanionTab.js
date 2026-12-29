import { COMPANION } from '../../data/companion.js';
import { COMPANION_TEXT } from '../../data/companionText.js';
import { KEEPSAKE_IDS, KEEPSAKE_TEXT, KEEPSAKES } from '../../data/keepsakes.js';
import { SAVE_BOOK_VIEW } from '../../data/menuScreens.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { CompanionRenderer } from '../../render/CompanionRenderer.js';
import { KeepsakeRenderer } from '../../render/KeepsakeRenderer.js';
import { MendingSystem } from '../../systems/MendingSystem.js';
import { TouchTargets } from '../../systems/TouchTargets.js';
import { BondFacts } from '../character/BondFacts.js';
import { PanelTab } from '../character/PanelTab.js';
import { UiSounds } from '../UiSounds.js';

export class SaveCompanionTab extends PanelTab {
  constructor(definition) {
    super(definition);
    this.onOpen();
  }

  get page() {
    return SAVE_BOOK_VIEW.companionPage;
  }

  onOpen() {
    this.chosen = null;
    this.hovered = null;
    this.time = 0;
  }

  slot(rect, index) {
    return { x: rect.x + (rect.width * (index + 0.5)) / KEEPSAKE_IDS.length, y: rect.y + this.page.shelf.y };
  }

  update(input, rect, context, realDt = 0) {
    const { mouse } = input;
    this.time += realDt;
    this.hovered = KEEPSAKE_IDS.find((_, index) => {
      const { x, y } = this.slot(rect, index);
      return Math.hypot(mouse.x - x, mouse.y - y) <= this.page.shelf.reach;
    }) ?? null;
    if (!this.hovered) return;
    UiSounds.hover(`keepsake-${this.hovered}`);
    if (!input.wasPressed('Mouse0')) return;
    this.chosen = this.chosen === this.hovered ? null : this.hovered;
    UiSounds.emit('uiTick');
  }

  isHovering() {
    return this.hovered !== null;
  }

  render(ctx, rect, { player, state }) {
    const { run, tutorialProgress: { simpleMode } } = state.game;
    const pick = (entry, values) => this.pick(entry, state, values);
    this.renderPortrait(ctx, rect, run);
    this.renderBond(ctx, rect, BondFacts.bond(run, simpleMode));
    this.renderHelp(ctx, rect, pick(COMPANION_TEXT.helpTitle), BondFacts.help(run, simpleMode));
    this.renderShelf(ctx, rect, run, pick);
    this.renderDetail(ctx, rect, this.detail(run, player, pick));
  }

  renderPortrait(ctx, rect, run) {
    const { x, y, scale, wash, back, sway } = this.page.portrait;
    const [centerX, centerY] = [rect.x + x, rect.y + y];
    ctx.save();
    ctx.fillStyle = back;
    ctx.beginPath();
    ctx.arc(centerX, centerY, wash, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    GlowDisc.render(ctx, centerX, centerY, wash, COMPANION.colors.glow, 0.35);
    CompanionRenderer.render(ctx, { x: centerX, y: centerY + Math.sin(this.time * 2) * sway, time: this.time, scale: run.companion.soulbound ? scale * 0.82 : scale, form: CompanionRenderer.form(run) });
  }

  renderBond(ctx, rect, { title, bond, share, note }) {
    const { name, rank, bar } = this.page;
    const { words } = this;
    const x = rect.x + name.x;
    const width = rect.width - name.x;
    const fill = (wide, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(x, rect.y + bar.y, wide, bar.height, bar.height / 2);
      ctx.fill();
    };
    this.text(ctx, title, x, rect.y + name.y, { size: name.size, bold: true });
    this.text(ctx, bond, x, rect.y + rank.y, { color: words.accent, bold: true });
    fill(width, this.view.level.bar.back);
    if (share > 0) fill(Math.max(bar.height, width * share), this.view.level.bar.color);
    this.wrap(ctx, note, width, words.small).forEach((line, index) => this.text(ctx, line, x, rect.y + bar.note + index * bar.line, { size: words.small, color: words.muted }));
  }

  renderHelp(ctx, rect, title, lines) {
    const { titleY, y, row, dot, indent } = this.page.help;
    const { words } = this;
    this.text(ctx, title, rect.x, rect.y + titleY, { size: words.heading, bold: true });
    lines.forEach((line, index) => {
      ctx.fillStyle = words.accent;
      ctx.beginPath();
      ctx.arc(rect.x + dot * 2, rect.y + y + index * row - dot * 2, dot, 0, Math.PI * 2);
      ctx.fill();
      this.text(ctx, line, rect.x + indent, rect.y + y + index * row);
    });
  }

  renderShelf(ctx, rect, run, pick) {
    const { titleY, y, radius, plank, reach, thickness, wood, glow } = this.page.shelf;
    const { words } = this;
    this.text(ctx, pick(KEEPSAKE_TEXT.shelf), rect.x, rect.y + titleY, { size: words.heading, bold: true });
    ctx.save();
    ctx.fillStyle = wood;
    ctx.strokeStyle = words.color;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(rect.x, rect.y + y + plank, rect.width, thickness, thickness / 3);
    ctx.fill();
    ctx.stroke();
    KEEPSAKE_IDS.forEach((id, index) => {
      const { x, y: middle } = this.slot(rect, index);
      const lit = id === this.chosen || id === this.hovered;
      TouchTargets.circle(x, middle, reach);
      if (run.companion.worn === id || id === this.chosen) GlowDisc.render(ctx, x, middle, radius * 2, glow, 0.75);
      KeepsakeRenderer.icon(ctx, id, x, middle, radius * (lit ? 1.12 : 1), run.keepsakes.includes(id));
    });
    ctx.restore();
  }

  detail(run, player, pick) {
    const { chosen } = this;
    if (!chosen) {
      const state = MendingSystem.state(run, player);
      return { title: pick(COMPANION_TEXT.charm.title), text: pick(COMPANION_TEXT.charm[state]), draw: (ctx, x, y) => CompanionRenderer.charm(ctx, x, y, this.page.detail.charm, { whole: state === 'whole' }) };
    }
    const found = run.keepsakes.includes(chosen);
    const { name, from } = KEEPSAKES[chosen];
    const draw = (ctx, x, y) => KeepsakeRenderer.icon(ctx, chosen, x, y, this.page.shelf.radius, found);
    if (!found) return { title: pick(KEEPSAKE_TEXT.missing), text: '', draw };
    return { title: pick(name), text: pick(from), note: run.companion.worn === chosen ? pick(COMPANION_TEXT.worn) : '', draw };
  }

  renderDetail(ctx, rect, { title, text, note = '', draw }) {
    const { y, icon, textX, titleY, line, padding } = this.page.detail;
    const { words } = this;
    const top = rect.y + y;
    const height = rect.height - y;
    const lines = this.wrap(ctx, text, rect.width - textX - padding, words.small);
    const first = lines.length > 0 ? top + titleY : top + height / 2 + words.body / 3;
    this.plate(ctx, { x: rect.x, y: top, width: rect.width, height });
    draw(ctx, rect.x + icon, top + height / 2);
    this.text(ctx, title, rect.x + textX, first, { bold: true });
    if (note) this.text(ctx, note, rect.x + rect.width - padding, first, { size: words.small, color: words.accent, bold: true, align: 'right' });
    lines.forEach((value, index) => this.text(ctx, value, rect.x + textX, first + line * (index + 1), { size: words.small }));
  }
}
