import { MENDING } from '../../data/companion.js';
import { COMPANION_TEXT } from '../../data/companionText.js';
import { JOURNAL_TEXT } from '../../data/journalText.js';
import { JOURNAL_VIEW } from '../../data/journalView.js';
import { KEEPSAKE_IDS, KEEPSAKE_TEXT, KEEPSAKES } from '../../data/keepsakes.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { CompanionRenderer } from '../../render/CompanionRenderer.js';
import { KeepsakeRenderer } from '../../render/KeepsakeRenderer.js';
import { MendingSystem } from '../../systems/MendingSystem.js';
import { TouchTargets } from '../../systems/TouchTargets.js';
import { UiSounds } from '../UiSounds.js';
import { JournalPart } from './JournalPart.js';
import { SnowStage } from './SnowStage.js';

const CHARM = 'charm';
const IDS = [CHARM, ...KEEPSAKE_IDS];

export class KeepsakePart extends JournalPart {
  constructor(page) {
    super(page);
    this.chosen = CHARM;
    this.hovered = null;
  }

  static get ids() {
    return IDS;
  }

  static showsMend({ companion, story }) {
    return story.ended && !companion.mended;
  }

  get id() {
    return 'keepsakes';
  }

  get name() {
    return JOURNAL_TEXT.parts.keepsakes;
  }

  get look() {
    return JOURNAL_VIEW.companion;
  }

  onOpen({ state }) {
    const { run } = state.game;
    this.hovered = null;
    this.chosen = KeepsakePart.showsMend(run) ? CHARM : run.companion.worn ?? run.keepsakes[0] ?? CHARM;
  }

  cell(rect, index) {
    const { top, columns, height, gap } = this.look.shelf;
    const width = (rect.width - gap * (columns - 1)) / columns;
    return { x: rect.x + (index % columns) * (width + gap), y: rect.y + top + Math.floor(index / columns) * (height + gap), width, height };
  }

  update(input, rect) {
    this.hovered = IDS.find((_, index) => TouchTargets.holding(this.cell(rect, index), input.mouse)) ?? null;
    if (!this.hovered) return;
    UiSounds.hover(`keepsake-${this.hovered}`);
    if (!input.wasPressed('Mouse0')) return;
    this.chosen = this.hovered;
    UiSounds.emit('uiTick');
  }

  isHovering() {
    return this.hovered !== null;
  }

  action({ player, state }) {
    const { run } = state.game;
    const { companion, keepsakes } = run;
    const say = (entry, look = {}, values = {}) => ({ label: this.page.pick(entry, state, values), ...look });
    if (this.chosen === CHARM) return KeepsakePart.showsMend(run) ? say(COMPANION_TEXT.charm.mend, { enabled: MendingSystem.state(run, player) === 'ready' }, { cost: MENDING.cost }) : null;
    if (!keepsakes.includes(this.chosen)) return null;
    if (!companion.canWear) return say(COMPANION_TEXT.friendNote, { enabled: false });
    return companion.worn === this.chosen ? say(COMPANION_TEXT.wornNote, { quiet: true }) : say(COMPANION_TEXT.wearNote);
  }

  act({ player, state }) {
    const { run } = state.game;
    if (this.chosen === CHARM) {
      this.mend(run, player, state);
      return;
    }
    run.companion.wear(this.chosen);
    UiSounds.emit(run.companion.worn ? 'snowTrill' : 'uiBack');
  }

  mend(run, player, state) {
    const before = run.companion.rank;
    if (!MendingSystem.mend(run, player)) return;
    UiSounds.emit('charmMend');
    state.noteBond(before);
    state.game.saveRun();
  }

  detail({ player, state }) {
    const { run } = state.game;
    const { chosen } = this;
    const pick = (entry) => this.page.pick(entry, state);
    if (chosen === CHARM) return { title: pick(COMPANION_TEXT.charm.title), text: pick(COMPANION_TEXT.charm[MendingSystem.state(run, player)]) };
    if (!run.keepsakes.includes(chosen)) return { title: pick(KEEPSAKE_TEXT.missing), text: '' };
    const { name, from, wear } = KEEPSAKES[chosen];
    return { title: pick(name), text: pick(from), note: pick(run.companion.worn === chosen ? COMPANION_TEXT.worn : wear) };
  }

  render(ctx, rect, context) {
    const { run } = context.state.game;
    IDS.forEach((id, index) => this.renderCell(ctx, this.cell(rect, index), id, run, MendingSystem.state(run, context.player)));
    this.renderDetail(ctx, rect, this.detail(context));
  }

  renderCell(ctx, cell, id, run, mending) {
    const { icon, charm, glow, mark } = this.look.shelf;
    const { page } = this;
    const [x, y] = [cell.x + cell.width / 2, cell.y + cell.height / 2];
    TouchTargets.add(cell);
    page.row(ctx, cell, { chosen: id === this.chosen, hovered: id === this.hovered });
    if (id === CHARM) {
      CompanionRenderer.charm(ctx, x, y, charm, { whole: mending === 'whole' });
      return;
    }
    const worn = run.companion.worn === id;
    if (worn) GlowDisc.render(ctx, x, y, icon * 1.7, glow, 0.75);
    KeepsakeRenderer.icon(ctx, id, x, y, icon, run.keepsakes.includes(id));
    if (worn) page.tick(ctx, cell.x + cell.width - mark.inset, cell.y + mark.inset, mark.radius * 0.6, page.words.accent, mark.line);
  }

  renderDetail(ctx, rect, { title, text, note = '' }) {
    const { y, padding, titleY, textY, line } = this.look.detail;
    const { page } = this;
    const { words } = page;
    const top = rect.y + y;
    page.plate(ctx, { x: rect.x, y: top, width: rect.width, height: rect.height - y });
    page.text(ctx, title, rect.x + padding, top + titleY, { size: words.heading, bold: true });
    const next = page.paragraph(ctx, text, rect.x + padding, top + textY, rect.width - padding * 2, line);
    page.paragraph(ctx, note, rect.x + padding, next, rect.width - padding * 2, line, { color: words.accent });
  }

  renderStage(ctx, place, context, time) {
    const { run } = context.state.game;
    const pleased = run.companion.canWear && run.keepsakes.includes(this.hovered);
    SnowStage.render(ctx, place, context, time, pleased ? 'happy' : 'open');
  }
}
