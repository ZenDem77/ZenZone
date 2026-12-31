import { ARENA_TEXT } from '../../data/arenaText.js';
import { BOSS_SCREEN, MOON_COLORS } from '../../data/moonglassScreen.js';
import { StillWater } from '../../render/arena/StillWater.js';
import { ArenaRoster } from '../../systems/ArenaRoster.js';
import { ScreenFit } from '../../systems/ScreenFit.js';
import { TouchTargets } from '../../systems/TouchTargets.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { MenuLayout } from '../menu/MenuLayout.js';
import { TextFit } from '../TextFit.js';
import { UiSounds } from '../UiSounds.js';
import { BossStage } from './BossStage.js';
import { MoonArrow } from './MoonArrow.js';
import { MoonButton } from './MoonButton.js';
import { MoonClose } from './MoonClose.js';
import { RecordBoard } from './RecordBoard.js';

const TURNS = [['ArrowLeft', -1], ['KeyA', -1], ['ArrowRight', 1], ['KeyD', 1]];

export class BossList {
  constructor(game) {
    this.game = game;
    this.active = false;
    this.entries = [];
    this.index = 0;
    this.time = 0;
    this.shown = 0;
    this.turnedAt = 0;
    this.water = new StillWater();
    this.board = new RecordBoard();
    this.place();
  }

  place() {
    const { arrow, board, fight } = BOSS_SCREEN;
    const { side } = ScreenFit;
    this.arrows = [-1, 1].map((way, index) => new MoonArrow(way, { x: side + arrow.x[index], y: arrow.y, width: arrow.size, height: arrow.size }));
    this.closeButton = new MoonClose(MenuLayout.close);
    this.fightButton = new MoonButton({ x: side + board.x, y: fight.y, width: board.width, height: fight.height, fontSize: fight.size, label: '', sound: null });
  }

  open({ entries = ArenaRoster.shown(), at = null } = {}) {
    this.active = true;
    this.place();
    this.entries = entries;
    this.index = Math.max(0, entries.findIndex(({ id }) => id === at));
    this.shown = 0;
    this.turnedAt = this.time;
    UiSounds.emit('uiOpen');
  }

  close() {
    this.active = false;
  }

  get entry() {
    return this.entries[this.index] ?? null;
  }

  canTurn(side) {
    return this.index + side >= 0 && this.index + side < this.entries.length;
  }

  turn(side) {
    if (!this.canTurn(side)) return;
    this.index += side;
    this.shown = 0;
    this.turnedAt = this.time;
    UiSounds.emit('moonRipple');
  }

  update(dt) {
    this.time += dt;
    this.shown = Math.min(1, this.shown + dt * BOSS_SCREEN.open);
  }

  get buttons() {
    return [this.closeButton, ...(this.entry ? [this.fightButton] : []), ...this.arrows.filter(({ side }) => this.canTurn(side))];
  }

  isHovering(mouse) {
    return this.buttons.some((button) => button.isHovered(mouse));
  }

  handleInput(input) {
    if (input.wasPressed('Escape')) {
      UiSounds.emit('uiClose');
      return 'close';
    }
    if (this.closeButton.isClicked(input)) return 'close';
    if (this.entry && (input.wasPressed('Enter') || this.fightButton.isClicked(input))) return { fight: this.entry };
    const arrow = this.arrows.find((button) => this.canTurn(button.side) && button.isClicked(input));
    const side = arrow?.side ?? TURNS.find(([key]) => input.wasPressed(key))?.[1] ?? Math.sign(input.takeWheel());
    if (side) this.turn(side);
    return null;
  }

  render(ctx, mouse) {
    const { game: { run, tutorialProgress }, entry, time, shown } = this;
    const simple = tutorialProgress.simpleMode;
    const { horizon, title, moon, mirror, empty, board } = BOSS_SCREEN;
    const x = ScreenFit.side + moon.x;
    TouchTargets.clear();
    ctx.save();
    this.water.render(ctx, {
      time,
      horizon,
      x,
      mirror,
      mist: entry?.floor.mist,
      draw: (target) => {
        target.save();
        target.globalAlpha *= shown;
        BossStage.renderScene(target, entry, run, x, time);
        target.restore();
      },
    });
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = MOON_COLORS.soft;
    TextFit.fillLine(ctx, TutorialText.pick(ARENA_TEXT.name, simple), ScreenFit.side + title.x, title.y, moon.x, title.size, { bold: true });
    if (entry) {
      ctx.save();
      ctx.globalAlpha *= shown;
      BossStage.renderWords(ctx, entry, x, time - this.turnedAt, simple);
      this.board.render(ctx, entry, ScreenFit.side + board.x, { run, simple, clock: time });
      ctx.restore();
    } else {
      ctx.fillStyle = MOON_COLORS.text;
      TextFit.fillLine(ctx, TutorialText.pick(ARENA_TEXT.empty, simple), ScreenFit.side + board.x, empty.y, board.width, empty.size, { bold: true });
    }
    this.fightButton.label = TutorialText.pick(ARENA_TEXT.fight, simple);
    this.buttons.forEach((button) => button.render(ctx, mouse));
    ctx.restore();
  }
}
