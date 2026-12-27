import { State } from './State.js';
import { CONFIG } from '../data/config.js';
import { StoryText } from '../quests/StoryText.js';
import { StoryFlower } from '../render/StoryFlower.js';
import { StoryProgress } from '../systems/StoryProgress.js';
import { TextFit } from '../ui/TextFit.js';
import { ENDING_TEXT } from '../data/ending.js';
import { APEX_WARNING, PAUSE_TEXT } from '../data/menuText.js';
import { BondSystem } from '../systems/BondSystem.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { CLASS_CRYSTAL } from '../data/items.js';
import { ItemIcon } from '../ui/ItemIcon.js';
import { ThemePanel } from '../ui/ThemePanel.js';
import { Button } from '../ui/Button.js';
import { Enlarged } from '../ui/Enlarged.js';
import { PhoneSizes } from '../systems/PhoneSizes.js';
import { PathHint } from '../systems/PathHint.js';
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
    this.buttons = [];
    this.rows = [];
    this.panel = null;
    this.confirming = false;
    this.age = 0;
  }

  enter(params) {
    this.result = params.result;
    this.player = params.player ?? null;
    this.fadesIn = params.fadesIn ?? false;
    this.crystalGained = params.crystalGained ?? false;
    this.trueEnding = params.trueEnding ?? false;
    this.confirming = false;
    this.buttons = this.result === 'win' ? this.winButtons() : this.lossButtons();
    this.age = 0;
    this.game.guide.dismissTryIt();
    if (this.result === 'loss') this.game.guide.request('death');
  }

  get hint() {
    return this.game.leavesUnsaved ? PAUSE_TEXT.unsaved : null;
  }

  get storyStep() {
    const { run } = this.game;
    if (this.result !== 'win' || run.difficulty < run.maxDifficulty || run.story.ended || BondSystem.trueEndingReady(run)) return null;
    return StoryProgress.step(run);
  }

  pick(entry) {
    return TutorialText.pick(entry, this.game.tutorialProgress.simpleMode, { bossName: CONFIG.boss.name });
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
    const { x, y, width, height } = this.big.toScreen({ x: button.x, y: button.y, width: button.width, height: button.height });
    return GuideTarget.rect(x, y, width, height);
  }

  winButtons() {
    const { run } = this.game;
    const entries = [{ label: `Stay in ${run.difficultyName}`, primary: run.difficulty >= run.maxDifficulty, sound: 'uiConfirm', action: () => this.stayInDifficulty() }];
    if (run.difficulty < run.maxDifficulty) {
      entries.push({ label: `Continue to ${Run.difficultyName(run.difficulty + 1)}`, primary: true, sound: 'uiWarn', action: () => this.showWarning() });
    }
    entries.push({ label: `Fight ${CONFIG.boss.name} again`, sound: 'uiConfirm', action: () => this.fightAgain() });
    entries.push({ label: this.game.leavesUnsaved ? this.pick(PAUSE_TEXT.leave) : 'End', sound: null, action: () => this.leave() });
    return this.layout(entries);
  }

  leave() {
    if (!this.game.exitRun(true)) this.buttons = this.winButtons();
  }

  warningButtons() {
    const { run } = this.game;
    return this.layout([
      { label: `Enter ${Run.difficultyName(run.difficulty + 1)}`, primary: true, sound: 'runStart', action: () => this.continueRun() },
      { label: 'Back', sound: 'uiBack', action: () => this.hideWarning() },
    ]);
  }

  get big() {
    const { width, height } = CONFIG.canvas;
    const { panel } = this;
    const { edge } = CONFIG.menus.panel.board;
    const room = Math.min(width / (panel.width + edge * 4), height / (panel.height + edge * 4));
    return new Enlarged(Math.min(PhoneSizes.scale('end'), Math.max(1, room)));
  }

  showWarning() {
    const hint = PathHint.for(this.game.run);
    if (hint) {
      this.stayInDifficulty(hint);
      return;
    }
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

  stayInDifficulty(hint = null) {
    this.game.changeState('Map', { resume: true, player: this.player });
    if (hint) this.game.currentState.hintAtDoor(hint);
  }

  lossButtons() {
    return this.layout([
      { label: 'Revive', primary: true, sound: null, action: () => this.game.reviveRun() },
      { label: 'Main Menu', sound: 'uiBack', action: () => this.game.exitRun(false) },
    ]);
  }

  layout(entries) {
    const { panel, button } = CONFIG.endScreen;
    const { width, height, spacing, gap } = button;
    const x = (CONFIG.canvas.width - width) / 2;
    this.rows = this.confirming ? this.warningRows() : this.resultRows();
    const text = this.rows.reduce((sum, { row }) => sum + row, 0);
    const total = panel.padding * 2 + text + gap + spacing * (entries.length - 1) + height;
    this.panel = { x: (CONFIG.canvas.width - panel.width) / 2, y: (CONFIG.canvas.height - total) / 2, width: panel.width, height: total };
    const top = this.panel.y + panel.padding + text + gap;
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
    const { guide } = this.game;
    const input = this.big.input(this.game.input);
    if (guide.showingCard) {
      guide.updateCard(this, this.game.input);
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
    this.big.render(ctx, this.game.input.mouse, (mouse) => this.renderScreen(ctx, mouse));
    this.renderWinFade(ctx);
    this.game.guide.renderOverlay(ctx, this.game.input.mouse);
  }

  renderWinFade(ctx) {
    const { duration, color } = CONFIG.endScreen.winFade;
    if (this.fadesIn) CinematicOverlay.renderFill(ctx, color, 1 - Math.min(1, this.age / duration));
  }

  textRow({ row, size }, text, color) {
    return { row, draw: (ctx, y) => this.drawCenteredText(ctx, text(), y, size, color) };
  }

  resultRows() {
    const { theme, endScreen } = CONFIG;
    const { title, message, hint, divider, details, crystal, story } = endScreen;
    const { run } = this.game;
    const won = this.result === 'win';
    const rows = [
      this.textRow(title, () => (won ? 'Victory' : 'Defeated'), won ? theme.accent : theme.danger),
      this.textRow(message, () => this.message, theme.textMuted),
    ];
    if (this.hint) rows.push(this.textRow(hint, () => this.pick(this.hint), theme.accent));
    if (this.storyStep) rows.push({ row: story.row, draw: (ctx, y) => this.renderStory(ctx, y, story) });
    rows.push({ row: divider.row, draw: (ctx, y) => ThemePanel.divider(ctx, CONFIG.canvas.width / 2, y, endScreen.panel.width / 2) });
    if (won && this.crystalGained) rows.push(this.gainRow(CLASS_CRYSTAL, `${CLASS_CRYSTAL.name} gained! Spend it on the Class page of your book.`, crystal));
    rows.push(this.textRow(details, () => `Playtime ${run.formattedPlaytime}`), this.textRow(details, () => `Difficulty: ${run.difficultyName}`));
    return rows;
  }

  renderStory(ctx, y, { size, width, radius, gap }) {
    const step = this.storyStep;
    if (!step) return;
    const text = StoryText.goal(step, this.game.tutorialProgress.simpleMode);
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = CONFIG.theme.accent;
    const block = TextFit.fitBlock(ctx, text, width, size * 3, size);
    ctx.font = TextFit.font(block.size);
    const wide = Math.max(...block.lines.map((line) => ctx.measureText(line).width));
    const left = (CONFIG.canvas.width - wide + gap) / 2;
    block.lines.forEach((line, index) => ctx.fillText(line, left, y + (index - (block.lines.length - 1) / 2) * block.lineHeight));
    StoryFlower.render(ctx, left - gap, y, radius, { petals: StoryProgress.petals(this.game.run) });
    ctx.restore();
  }

  gainRow(item, text, settings) {
    return { row: settings.row, draw: (ctx, y) => this.renderGain(ctx, item, text, y, settings) };
  }

  get message() {
    if (this.trueEnding) return this.pick(ENDING_TEXT.won);
    return this.result === 'win' ? `${CONFIG.boss.name} has fallen. You walk out.` : `${CONFIG.boss.name} remains.`;
  }

  renderScreen(ctx, mouse) {
    const { x, y, width, height } = this.panel;
    ThemePanel.board(ctx, x, y, width, height);
    let top = y + CONFIG.endScreen.panel.padding;
    this.rows.forEach(({ row, draw }) => {
      draw(ctx, top + row / 2);
      top += row;
    });
    this.buttons.forEach(({ button }) => button.render(ctx, mouse));
  }

  renderGain(ctx, item, text, y, { size, color, iconGap, iconSize }) {
    this.drawCenteredText(ctx, text, y, size, color);
    const half = ctx.measureText(text).width / 2;
    [-1, 1].forEach((side) => ItemIcon.draw(ctx, item, CONFIG.canvas.width / 2 + side * (half + iconGap), y, iconSize));
  }

  apexWarning() {
    const { run } = this.game;
    if (run.difficulty + 1 < run.maxDifficulty) return null;
    const { levelRanges, easing } = CONFIG.difficulty.levels[run.maxDifficulty - 1];
    const values = {
      ...TutorialText.values(),
      fromLevel: run.settings.levelCap,
      eliteLevel: levelRanges.elite[0],
      legendLevel: levelRanges.legend[0],
      easedLevel: easing.below,
    };
    const pick = (entry) => TutorialText.pick(entry, this.game.tutorialProgress.simpleMode, values);
    return { lines: APEX_WARNING.lines.map(pick), ready: pick(APEX_WARNING.ready) };
  }

  warningRows() {
    const { theme, endScreen } = CONFIG;
    const { title, line, advice, lines } = endScreen.warning;
    const { run } = this.game;
    const cap = run.settings.levelCap;
    const level = this.player?.level ?? 1;
    const ready = level >= cap;
    const apex = this.apexWarning();
    const text = ready
      ? apex?.ready ?? `You are at the ${run.difficultyName} level cap (${cap}). You are ready.`
      : `Recommended: reach the ${run.difficultyName} level cap (${cap}) first. You are level ${level}.`;
    return [
      this.textRow(title, () => `Entering ${Run.difficultyName(run.difficulty + 1)}`, theme.danger),
      ...(apex?.lines ?? lines).map((entry) => this.textRow(line, () => entry, theme.textMuted)),
      this.textRow(advice, () => text, apex ? theme.danger : ready ? theme.accent : theme.text),
    ];
  }
}
