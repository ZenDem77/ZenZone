import { State } from './State.js';
import { CONFIG } from '../data/config.js';
import { CLASS_CRYSTAL, TOTEM } from '../data/items.js';
import { ItemIcon } from '../ui/ItemIcon.js';
import { UiSounds } from '../ui/UiSounds.js';
import { ThemePanel } from '../ui/ThemePanel.js';
import { Button } from '../ui/Button.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import { CheckpointSystem } from '../systems/CheckpointSystem.js';
import { Run } from '../world/Run.js';
import { CinematicOverlay } from '../cinematics/CinematicOverlay.js';
import { GuideTarget } from '../guide/GuideTarget.js';

export class EndState extends State {
  constructor(game) {
    super(game);
    this.result = 'loss';
    this.player = null;
    this.fadesIn = false;
    this.crystalGained = false;
    this.totemLevel = null;
    this.buttons = [];
    this.confirming = false;
    this.age = 0;
  }

  enter(params) {
    this.result = params.result;
    this.player = params.player ?? null;
    this.fadesIn = params.fadesIn ?? false;
    this.crystalGained = params.crystalGained ?? false;
    this.confirming = false;
    this.buttons = this.result === 'win' ? this.winButtons() : this.lossButtons();
    this.age = 0;
    this.game.guide.dismissTryIt();
    this.totemLevel = this.result === 'loss' ? this.game.run.totemLevel : null;
    if (this.totemLevel) UiSounds.emit('totemBreak');
    if (this.result === 'loss') this.game.guide.request('death');
  }

  get backdrop() {
    return this.result === 'win' && !this.confirming ? 'win' : 'loss';
  }

  canShowEndGuide() {
    return this.result === 'loss' && !this.confirming && this.age >= CONFIG.guide.triggers.endDelay;
  }

  openGuide() {}

  closeGuide() {}

  guideTarget(name) {
    if (name !== 'reviveButton' || this.result !== 'loss') return null;
    const { button } = this.buttons[0];
    return GuideTarget.rect(button.x, button.y, button.width, button.height);
  }

  winButtons() {
    const { run } = this.game;
    const entries = [{ label: `Stay in ${run.difficultyName}`, primary: run.difficulty >= run.maxDifficulty, sound: 'uiConfirm', action: () => this.stayInDifficulty() }];
    if (run.difficulty < run.maxDifficulty) {
      entries.push({ label: `Continue to ${Run.difficultyName(run.difficulty + 1)}`, primary: true, sound: 'uiWarn', action: () => this.showWarning() });
    }
    entries.push({ label: `Fight ${CONFIG.boss.name} again`, sound: 'uiConfirm', action: () => this.fightAgain() });
    entries.push({ label: 'End', sound: null, action: () => this.game.exitRun(true) });
    return this.layout(entries);
  }

  warningButtons() {
    const { run } = this.game;
    return this.layout([
      { label: `Enter ${Run.difficultyName(run.difficulty + 1)}`, primary: true, sound: 'runStart', action: () => this.continueRun() },
      { label: 'Back', sound: 'uiBack', action: () => this.hideWarning() },
    ], CONFIG.endScreen.warning.buttonsY);
  }

  showWarning() {
    this.confirming = true;
    this.buttons = this.warningButtons();
  }

  hideWarning() {
    this.confirming = false;
    this.buttons = this.winButtons();
  }

  fightAgain() {
    this.game.changeState('BossRoom', { player: this.player });
  }

  stayInDifficulty() {
    this.game.changeState('Map', { resume: true, player: this.player });
  }

  lossButtons() {
    return this.layout([
      { label: 'Revive', primary: true, sound: null, action: () => this.game.reviveRun() },
      { label: 'Main Menu', sound: 'uiBack', action: () => this.game.exitRun(false) },
    ]);
  }

  layout(entries, top = CONFIG.endScreen.buttonsY) {
    const { width, height, spacing } = CONFIG.endScreen.button;
    const x = (CONFIG.canvas.width - width) / 2;
    return entries.map((entry, index) => ({
      button: new Button({ x, y: top + index * spacing, width, height, label: entry.label, quiet: !entry.primary, sound: entry.sound }),
      action: entry.action,
    }));
  }

  continueRun() {
    const { run } = this.game;
    run.advanceDifficulty();
    this.player.difficulty = run.difficulty;
    SaveSystem.writeCheckpoint(run.slot, run.difficulty, CheckpointSystem.recordEntry(this.player));
    this.game.changeState('Map', { resume: true, rescale: true, player: this.player });
  }

  update() {
    const { input, guide } = this.game;
    if (guide.showingCard) {
      guide.updateCard(this, input);
      return;
    }
    guide.showNext(this);
    if (guide.showingCard) return;
    const clicked = this.buttons.find(({ button }) => button.isClicked(input));
    this.game.setPointer(this.buttons.some(({ button }) => button.isHovered(input.mouse)));
    if (clicked) clicked.action();
  }

  updateRealtime(realDt) {
    this.age += realDt;
    this.game.guide.updateRealtime(realDt);
  }

  render(ctx) {
    this.renderScreen(ctx);
    this.renderWinFade(ctx);
    this.game.guide.renderOverlay(ctx, this.game.input.mouse);
  }

  renderWinFade(ctx) {
    const { duration, color } = CONFIG.endScreen.winFade;
    if (this.fadesIn) CinematicOverlay.renderFill(ctx, color, 1 - Math.min(1, this.age / duration));
  }

  renderPanel(ctx) {
    const { y, width, bottom } = CONFIG.endScreen.panel;
    const { button } = this.buttons.at(-1);
    ThemePanel.board(ctx, (CONFIG.canvas.width - width) / 2, y, width, button.y + button.height + bottom - y);
  }

  renderScreen(ctx) {
    const { theme } = CONFIG;
    const { run } = this.game;
    this.renderPanel(ctx);
    if (this.confirming) {
      this.renderWarning(ctx);
      return;
    }
    const won = this.result === 'win';
    const { title, message, details } = CONFIG.endScreen;
    this.drawCenteredText(ctx, won ? 'Victory' : 'Defeated', title.y, title.size, won ? theme.accent : theme.danger);
    this.drawCenteredText(ctx, won ? `${CONFIG.boss.name} has fallen. You walk out.` : `${CONFIG.boss.name} remains.`, message.y, message.size, theme.textMuted);
    ThemePanel.divider(ctx, CONFIG.canvas.width / 2, CONFIG.endScreen.dividerY, CONFIG.endScreen.panel.width / 2);
    this.drawCenteredText(ctx, `Playtime ${run.formattedPlaytime}`, details.rows[0], details.size);
    this.drawCenteredText(ctx, `Difficulty: ${run.difficultyName}`, details.rows[1], details.size);
    if (won && this.crystalGained) this.renderGain(ctx, CLASS_CRYSTAL, `${CLASS_CRYSTAL.name} gained! Spend it on the Class page of your book.`, CONFIG.endScreen.crystal);
    if (this.totemLevel) this.renderGain(ctx, TOTEM, `Your ${TOTEM.name} broke in your place. You stay at level ${this.totemLevel}.`, CONFIG.endScreen.totem);
    this.buttons.forEach(({ button }) => button.render(ctx, this.game.input.mouse));
  }

  renderGain(ctx, item, text, { y, size, color, iconGap, iconSize }) {
    this.drawCenteredText(ctx, text, y, size, color);
    const half = ctx.measureText(text).width / 2;
    [-1, 1].forEach((side) => ItemIcon.draw(ctx, item, CONFIG.canvas.width / 2 + side * (half + iconGap), y, iconSize));
  }

  renderWarning(ctx) {
    const { theme } = CONFIG;
    const { warning } = CONFIG.endScreen;
    const { run } = this.game;
    const next = Run.difficultyName(run.difficulty + 1);
    const cap = run.settings.levelCap;
    const level = this.player?.level ?? 1;
    const ready = level >= cap;
    this.drawCenteredText(ctx, `Entering ${next}`, warning.titleY, warning.titleSize, theme.danger);
    warning.lines.forEach((line, index) => {
      this.drawCenteredText(ctx, line, warning.linesY + index * warning.lineSpacing, warning.lineSize, theme.textMuted);
    });
    const advice = ready
      ? `You are at the ${run.difficultyName} level cap (${cap}). You are ready.`
      : `Recommended: reach the ${run.difficultyName} level cap (${cap}) first. You are level ${level}.`;
    this.drawCenteredText(ctx, advice, warning.adviceY, warning.adviceSize, ready ? theme.accent : theme.text);
    this.buttons.forEach(({ button }) => button.render(ctx, this.game.input.mouse));
  }
}
