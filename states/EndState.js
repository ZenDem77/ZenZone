import { State } from './State.js';
import { CONFIG } from '../data/config.js';
import { Button } from '../ui/Button.js';
import { Run } from '../world/Run.js';

export class EndState extends State {
  constructor(game) {
    super(game);
    this.result = 'loss';
    this.player = null;
    this.buttons = [];
    this.confirming = false;
  }

  enter(params) {
    this.result = params.result;
    this.session = this.game.solo;
    this.player = this.session?.player ?? null;
    this.confirming = false;
    this.buttons = this.result === 'win' ? this.winButtons() : this.lossButtons();
    if (this.result === 'loss') this.game.audio.play('defeat');
  }

  winButtons() {
    const { run } = this.game;
    const entries = [{ label: `Stay in ${run.difficultyName}`, action: () => this.stayInDifficulty() }];
    if (run.difficulty < run.maxDifficulty) {
      entries.push({ label: `Continue to ${Run.difficultyName(run.difficulty + 1)}`, action: () => this.showWarning() });
    }
    entries.push({ label: `Fight ${CONFIG.boss.name} again`, action: () => this.fightAgain() });
    entries.push({ label: 'End', action: () => this.game.exitRun() });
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
    this.session?.choose('fightAgain');
  }

  stayInDifficulty() {
    this.session?.choose('stay');
  }

  lossButtons() {
    return this.layout([
      { label: 'Revive', action: () => this.game.reviveRun() },
      { label: 'Main Menu', action: () => this.game.exitRun() },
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
    this.session?.choose('continue');
  }

  update() {
    const { input } = this.game;
    const clicked = this.buttons.find(({ button }) => button.isClicked(input));
    this.game.setPointer(this.buttons.some(({ button }) => button.isHovered(input.mouse)));
    if (clicked) clicked.action();
  }

  render(ctx) {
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
