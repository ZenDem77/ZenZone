import { BOND, COMPANION, COMPANION_VIEW, HELP, MENDING } from '../../data/companion.js';
import { COMPANION_TEXT } from '../../data/companionText.js';
import { CONFIG } from '../../data/config.js';
import { KEEPSAKE_IDS, KEEPSAKE_TEXT, KEEPSAKES } from '../../data/keepsakes.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { CompanionRenderer } from '../../render/CompanionRenderer.js';
import { KeepsakeRenderer } from '../../render/KeepsakeRenderer.js';
import { BondSystem } from '../../systems/BondSystem.js';
import { MendingSystem } from '../../systems/MendingSystem.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { UiSounds } from '../UiSounds.js';
import { JOURNAL_ASIDE } from '../../data/journalAside.js';
import { AsidePage } from './AsidePage.js';
import { CharacterTab } from './CharacterTab.js';
import { TouchTargets } from '../../systems/TouchTargets.js';

const VIEW = COMPANION_VIEW;

export class CompanionTab extends CharacterTab {
  constructor(definition) {
    super(definition);
    this.onOpen();
  }

  onOpen() {
    this.hovered = null;
    this.overBar = false;
    this.pressable = false;
    this.time = 0;
  }

  slot(rect, index) {
    const { y } = VIEW.shelf;
    return { x: rect.x + (rect.width * (index + 0.5)) / KEEPSAKE_IDS.length, y: rect.y + y };
  }

  get nameX() {
    return this.besides ? 0 : VIEW.name.x;
  }

  get hasAside() {
    return true;
  }

  barRect(rect) {
    const { bar } = VIEW;
    return { x: rect.x + this.nameX, y: rect.y + bar.y, width: rect.width - this.nameX, height: bar.height };
  }

  barReach(rect) {
    const { x, y, width, height } = this.barRect(rect);
    const { reach } = VIEW.bar;
    return { x, y: y - reach, width, height: height + reach * 2 };
  }

  mendButton(rect, run, player, simple) {
    const { y, button } = VIEW.charm;
    const label = TutorialText.pick(COMPANION_TEXT.charm.mend, simple, { cost: MENDING.cost });
    return this.button({ x: rect.x + rect.width - button.width, y: rect.y + y - button.height / 2, width: button.width, height: button.height, label, enabled: MendingSystem.state(run, player) === 'ready', sound: null });
  }

  showsMend(run, readOnly) {
    return !readOnly && run.companion.found && run.story.ended && !run.companion.mended;
  }

  update(input, rect, { player, state, readOnly = false }, realDt = 0) {
    const { run, tutorialProgress } = state.game;
    const { mouse } = input;
    this.time += realDt;
    this.overBar = run.companion.found && TouchTargets.holding(this.barReach(rect), mouse);
    this.hovered = KEEPSAKE_IDS.find((_, index) => {
      const { x, y } = this.slot(rect, index);
      return Math.hypot(mouse.x - x, mouse.y - y) <= VIEW.shelf.reach;
    }) ?? null;
    const owned = run.keepsakes.includes(this.hovered);
    this.pressable = !readOnly && owned && run.companion.canWear;
    if (readOnly) return;
    if (this.showsMend(run, readOnly) && this.mendButton(rect, run, player, tutorialProgress.simpleMode).isClicked(input)) this.mend(run, player, state);
    if (!owned || input.wasPressed('Mouse0') === null) return;
    if (!run.companion.canWear) {
      UiSounds.emit('uiFail');
      return;
    }
    run.companion.wear(this.hovered);
    UiSounds.emit(run.companion.worn ? 'snowTrill' : 'uiBack');
  }

  mend(run, player, state) {
    const before = run.companion.rank;
    if (!MendingSystem.mend(run, player)) return;
    UiSounds.emit('charmMend');
    state.noteBond(before);
    state.game.saveRun();
  }

  isHovering() {
    return this.pressable;
  }

  render(ctx, rect, { player, state, mouse, readOnly = false }) {
    const { run, tutorialProgress } = state.game;
    const simple = tutorialProgress.simpleMode;
    const pick = (entry, values) => TutorialText.pick(entry, simple, values);
    this.heading(ctx, rect, this.label);
    if (run.companion.found) {
      if (!this.besides) this.renderPortrait(ctx, rect, run);
      this.renderBond(ctx, rect, run, pick, simple);
      this.renderHelp(ctx, rect, run, pick);
      this.renderCharm(ctx, rect, run, player, pick);
      if (this.showsMend(run, readOnly)) this.mendButton(rect, run, player, simple).render(ctx, mouse);
    } else this.renderAbsent(ctx, rect, pick);
    KEEPSAKE_IDS.map((_, index) => this.slot(rect, index)).forEach(({ x, y }) => TouchTargets.circle(x, y, VIEW.shelf.reach));
    if (run.companion.found) TouchTargets.add(this.barReach(rect));
    this.renderShelf(ctx, rect, run, pick);
    if (this.overBar) this.renderRaises(ctx, rect, pick);
    if (this.hovered) this.renderKeepsake(ctx, rect, run, pick, readOnly);
  }

  renderAside(ctx, rect, { state }) {
    const { run } = state.game;
    const { x, y } = AsidePage.center(rect);
    const { scale, soul, wash, washColor, sway } = JOURNAL_ASIDE.snow;
    AsidePage.glow(ctx, { x, y });
    if (!run.companion.found) {
      this.renderEmptySpot(ctx, x, y, wash);
      return;
    }
    ctx.save();
    ctx.globalAlpha *= 0.75;
    ctx.fillStyle = washColor;
    ctx.beginPath();
    ctx.ellipse(x, y, wash, wash * 0.94, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    GlowDisc.render(ctx, x, y, wash, COMPANION.colors.glow, 0.35);
    CompanionRenderer.render(ctx, { x, y: y + Math.sin(this.time * 2) * sway, time: this.time, scale: run.companion.soulbound ? soul : scale, face: this.pressable ? 'happy' : 'open', form: CompanionRenderer.form(run) });
    const simple = state.game.tutorialProgress.simpleMode;
    const { worn } = run.companion;
    AsidePage.caption(ctx, rect, { title: BondSystem.nameOf(run, simple), note: TutorialText.pick(COMPANION_TEXT.ranks[BOND.ranks[run.companion.rank].id], simple), lines: worn ? [TutorialText.pick(KEEPSAKES[worn].name, simple)] : [] });
  }

  renderEmptySpot(ctx, x, y, radius) {
    ctx.save();
    ctx.strokeStyle = this.settings.text.muted;
    ctx.setLineDash([5, 6]);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  renderAbsent(ctx, rect, pick) {
    const { text } = this.settings;
    const { name, portrait } = VIEW;
    if (!this.besides) this.renderEmptySpot(ctx, rect.x + portrait.x, rect.y + portrait.y, portrait.wash * 0.7);
    this.text(ctx, pick(COMPANION_TEXT.absent), rect.x + this.nameX, rect.y + name.y, { bold: true });
    this.wrap(ctx, pick(COMPANION_TEXT.absentNote), rect.width - this.nameX, text.small).forEach((line, index) => this.text(ctx, line, rect.x + this.nameX, rect.y + name.y + 24 + index * 19, { size: text.small, color: text.muted }));
  }

  renderPortrait(ctx, rect, run) {
    const { x, y, scale, wash } = VIEW.portrait;
    ctx.save();
    ctx.globalAlpha *= 0.75;
    ctx.fillStyle = '#3f5a58';
    ctx.beginPath();
    ctx.ellipse(rect.x + x, rect.y + y, wash, wash * 0.94, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    GlowDisc.render(ctx, rect.x + x, rect.y + y, wash, COMPANION.colors.glow, 0.35);
    CompanionRenderer.render(ctx, { x: rect.x + x, y: rect.y + y + Math.sin(this.time * 2) * 3, time: this.time, scale: run.companion.soulbound ? scale * 0.82 : scale, face: this.pressable ? 'happy' : 'open', form: CompanionRenderer.form(run) });
  }

  renderBond(ctx, rect, run, pick, simple) {
    const { text, level } = this.settings;
    const { name, rank, bar } = VIEW;
    const { companion } = run;
    const x = rect.x + this.nameX;
    const next = BOND.ranks[companion.rank + 1];
    const from = BOND.ranks[companion.rank].at;
    const share = next ? Math.min(1, (companion.points - from) / (next.at - from)) : 1;
    this.text(ctx, BondSystem.nameOf(run, simple), x, rect.y + name.y, { size: name.size, bold: true });
    this.text(ctx, pick(COMPANION_TEXT.ranks[BOND.ranks[companion.rank].id]), x, rect.y + rank.y, { color: text.accent, bold: true });
    const box = this.barRect(rect);
    ctx.fillStyle = level.barBack;
    ctx.beginPath();
    ctx.roundRect(box.x, box.y, box.width, box.height, box.height / 2);
    ctx.fill();
    if (share > 0) {
      ctx.fillStyle = level.barColor;
      ctx.beginPath();
      ctx.roundRect(box.x, box.y, Math.max(box.height, box.width * share), box.height, box.height / 2);
      ctx.fill();
    }
    const ready = next && companion.points >= next.at;
    const note = !next ? pick(COMPANION_TEXT.full) : ready ? pick(COMPANION_TEXT.waiting) : pick(COMPANION_TEXT.points, { progress: companion.points, goal: next.at, bond: pick(COMPANION_TEXT.ranks[next.id]) });
    this.text(ctx, note, x, rect.y + bar.note, { size: text.small, color: text.muted });
  }

  renderHelp(ctx, rect, run, pick) {
    const { text } = this.settings;
    const { titleY, y, row } = VIEW.help;
    const values = { pickup: Math.round(BondSystem.pickupRange(run)), campfirePct: Math.round(HELP.campfire.ranks[run.companion.rank] * 100) };
    this.text(ctx, pick(COMPANION_TEXT.helpTitle), rect.x, rect.y + titleY, { size: text.heading, bold: true });
    Object.values(COMPANION_TEXT.help).forEach((entry, index) => {
      ctx.fillStyle = text.accent;
      ctx.beginPath();
      ctx.arc(rect.x + 6, rect.y + y + index * row - 5, 3, 0, Math.PI * 2);
      ctx.fill();
      this.text(ctx, pick(entry, values), rect.x + 20, rect.y + y + index * row);
    });
  }

  renderCharm(ctx, rect, run, player, pick) {
    const { text } = this.settings;
    const { titleY, y, x, textX, size, button } = VIEW.charm;
    const state = MendingSystem.state(run, player);
    const width = rect.width - textX - (run.story.ended && state !== 'whole' ? button.width + 14 : 0);
    this.text(ctx, pick(COMPANION_TEXT.charm.title), rect.x, rect.y + titleY, { size: text.heading, bold: true });
    CompanionRenderer.charm(ctx, rect.x + x, rect.y + y, size, { whole: state === 'whole' });
    const lines = this.wrap(ctx, pick(COMPANION_TEXT.charm[state]), width, text.small);
    lines.forEach((line, index) => this.text(ctx, line, rect.x + textX, rect.y + y + 5 + (index - (lines.length - 1) / 2) * 18, { size: text.small }));
  }

  renderShelf(ctx, rect, run, pick) {
    const { text } = this.settings;
    const { titleY, y, radius, plank } = VIEW.shelf;
    this.text(ctx, pick(KEEPSAKE_TEXT.shelf), rect.x, rect.y + titleY, { size: text.heading, bold: true });
    ctx.fillStyle = '#7a5230';
    ctx.strokeStyle = text.color;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(rect.x, rect.y + y + plank, rect.width, 9, 3);
    ctx.fill();
    ctx.stroke();
    KEEPSAKE_IDS.forEach((id, index) => {
      const { x, y: middle } = this.slot(rect, index);
      const found = run.keepsakes.includes(id);
      if (run.companion.worn === id) GlowDisc.render(ctx, x, middle, radius * 2, '#e8b04c', 0.75);
      KeepsakeRenderer.icon(ctx, id, x, middle, radius * (this.hovered === id && found ? 1.12 : 1), found);
    });
  }

  tooltip(ctx, x, y, title, lines) {
    const { text } = this.settings;
    const { width, padding, line } = VIEW.tooltip;
    const height = padding * 2 + line * (lines.length + 1) - 4;
    this.tooltipBox(ctx, x, y, width, height);
    this.text(ctx, title, x + padding, y + padding + 12, { bold: true });
    lines.forEach(([value, color], index) => this.text(ctx, value, x + padding, y + padding + 12 + line * (index + 1), { size: text.small, color: color ?? text.color }));
  }

  renderRaises(ctx, rect, pick) {
    const { title, ...raises } = COMPANION_TEXT.raises;
    const bar = this.barRect(rect);
    this.tooltip(ctx, rect.x + rect.width - VIEW.tooltip.width, bar.y + bar.height + 10, pick(title), Object.entries(raises).map(([kind, entry]) => [pick(entry, { points: BOND.points[kind], bossName: CONFIG.boss.name })]));
  }

  renderKeepsake(ctx, rect, run, pick, readOnly) {
    const { text } = this.settings;
    const { width, padding, line } = VIEW.tooltip;
    const { x, y } = this.slot(rect, KEEPSAKE_IDS.indexOf(this.hovered));
    const left = Math.max(rect.x, Math.min(rect.x + rect.width - width, x - width / 2));
    const show = (title, lines) => this.tooltip(ctx, left, y - VIEW.shelf.reach - padding * 2 - line * (lines.length + 1), title, lines);
    if (!run.keepsakes.includes(this.hovered)) {
      show(pick(KEEPSAKE_TEXT.missing), []);
      return;
    }
    const { name, from, wear } = KEEPSAKES[this.hovered];
    const lines = this.wrap(ctx, pick(from), width - padding * 2, text.small).map((value) => [value]);
    if (run.companion.found) lines.push([pick(wear), text.muted]);
    const note = run.companion.worn === this.hovered ? COMPANION_TEXT.wornNote : run.companion.canWear ? COMPANION_TEXT.wearNote : COMPANION_TEXT.friendNote;
    if (!readOnly && run.companion.found) lines.push([pick(note), text.accent]);
    show(pick(name), lines);
  }
}
