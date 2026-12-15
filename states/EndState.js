import { State } from './State.js';
import { CONFIG } from '../data/config.js';
import { Button } from '../ui/Button.js';

export class EndState extends State {
  constructor(game) {
    super(game);
    this.result = 'loss';
    this.player = null;
    this.buttons = [];
  }

  enter(params) {
    this.result = params.result;
    this.player = params.player ?? null;
    this.buttons = this.result === 'win' ? this.winButtons() : this.lossButtons();
  }

  winButtons() {
    const { run } = this.game;
    const nextDifficulty = Math.min(run.difficulty + 1, run.maxDifficulty);
    return this.layout([
      { label: `Continue (Difficulty ${nextDifficulty})`, action: () => this.continueRun() },
      { label: 'End', action: () => this.game.changeState('Menu') },
    ]);
  }

  lossButtons() {
    return this.layout([
      { label: 'Retry', action: () => this.game.startRun(this.game.run.classId, this.game.run.slot) },
      { label: 'Main Menu', action: () => this.game.exitRun(false) },
    ]);
  }

  layout(entries) {
    const width = 340;
    const height = 60;
    const x = (CONFIG.canvas.width - width) / 2;
    return entries.map((entry, index) => ({
      button: new Button({ x, y: 430 + index * 80, width, height, label: entry.label }),
      action: entry.action,
    }));
  }

  continueRun() {
    const { run } = this.game;
    run.advanceDifficulty();
    this.game.changeState('Map', { resume: true, rescale: true, player: this.player });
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
    const won = this.result === 'win';
    this.drawCenteredText(ctx, won ? 'Victory' : 'Defeated', 200, 72, won ? theme.doorOpen : theme.text);
    this.drawCenteredText(ctx, won ? `${CONFIG.boss.name} has fallen. You walk out.` : `${CONFIG.boss.name} remains.`, 262, 24, theme.textMuted);
    this.drawCenteredText(ctx, `Playtime ${run.formattedPlaytime}`, 330, 26);
    this.drawCenteredText(ctx, `Difficulty ${run.difficulty}`, 370, 26);
    this.buttons.forEach(({ button }) => button.render(ctx, this.game.input.mouse));
  }
}
