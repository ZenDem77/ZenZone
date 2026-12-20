import { State } from './State.js';
import { CONFIG } from '../data/config.js';
import { Button } from '../ui/Button.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import { CheckpointSystem } from '../systems/CheckpointSystem.js';
import { Run } from '../world/Run.js';
import { GuideTarget } from '../guide/GuideTarget.js';

export class EndState extends State {
  constructor(game) {
    super(game);
    this.result = 'loss';
    this.player = null;
    this.buttons = [];
    this.confirming = false;
    this.age = 0;
  }

  enter(params) {
    this.result = params.result;
    this.player = params.player ?? null;
    this.confirming = false;
    this.buttons = this.result === 'win' ? this.winButtons() : this.lossButtons();
    this.age = 0;
    this.game.guide.dismissTryIt();
    if (this.result === 'loss') this.game.guide.request('death');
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
    const entries = [{ label: `Stay in ${run.difficultyName}`, action: () => this.stayInDifficulty() }];
    if (run.difficulty < run.maxDifficulty) {
      entries.push({ label: `Continue to ${Run.difficultyName(run.difficulty + 1)}`, action: () => this.showWarning() });
    }
    entries.push({ label: `Fight ${CONFIG.boss.name} again`, action: () => this.fightAgain() });
    entries.push({ label: 'End', action: () => this.game.exitRun(true) });
    return this.layout(entries);
  }

  warningButtons() {
    const { run } = this.game;
    return this.layout([
      { label: `Enter ${Run.difficultyName(run.difficulty + 1)}`, action: () => this.continueRun() },
      { label: 'Back', action: () => this.hideWarning() },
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
      { label: 'Revive', action: () => this.game.reviveRun() },
      { label: 'Main Menu', action: () => this.game.exitRun(false) },
    ]);
  }

  layout(entries, top = CONFIG.endScreen.buttonsY) {
    const { width, height, spacing } = CONFIG.endScreen.button;
    const x = (CONFIG.canvas.width - width) / 2;
    return entries.map((entry, index) => ({
      button: new Button({ x, y: top + index * spacing, width, height, label: entry.label }),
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
    this.game.guide.renderOverlay(ctx, this.game.input.mouse);
  }

  renderScreen(ctx) {
    const { theme } = CONFIG;
    const { run } = this.game;
    if (this.confirming) {
      this.renderWarning(ctx);
      return;
    }
    const won = this.result === 'win';
    this.drawCenteredText(ctx, won ? 'Victory' : 'Defeated', 200, 72, won ? theme.doorOpen : theme.text, won ? CONFIG.endScreen.titleOutline : null);
    this.drawCenteredText(ctx, won ? `${CONFIG.boss.name} has fallen. You walk out.` : `${CONFIG.boss.name} remains.`, 262, 24, theme.textMuted);
    this.drawCenteredText(ctx, `Playtime ${run.formattedPlaytime}`, 330, 26);
    this.drawCenteredText(ctx, `Difficulty: ${run.difficultyName}`, 370, 26);
    this.buttons.forEach(({ button }) => button.render(ctx, this.game.input.mouse));
  }

  renderWarning(ctx) {
    const { theme } = CONFIG;
    const { warning } = CONFIG.endScreen;
    const { run } = this.game;
    const next = Run.difficultyName(run.difficulty + 1);
    const cap = run.settings.levelCap;
    const level = this.player?.level ?? 1;
    const ready = level >= cap;
    this.drawCenteredText(ctx, `Entering ${next}`, warning.titleY, 56, theme.danger);
    warning.lines.forEach((line, index) => {
      this.drawCenteredText(ctx, line, warning.linesY + index * warning.lineSpacing, 22, theme.textMuted);
    });
    const advice = ready
      ? `You are at the ${run.difficultyName} level cap (${cap}). You are ready.`
      : `Recommended: reach the ${run.difficultyName} level cap (${cap}) first. You are level ${level}.`;
    this.drawCenteredText(ctx, advice, warning.adviceY, 24, ready ? theme.doorOpen : theme.text, ready ? CONFIG.endScreen.textOutline : null);
    this.buttons.forEach(({ button }) => button.render(ctx, this.game.input.mouse));
  }
}
