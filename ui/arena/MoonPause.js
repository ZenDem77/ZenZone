import { ARENA_TEXT } from '../../data/arenaText.js';
import { CONFIG } from '../../data/config.js';
import { PAUSE_TEXT } from '../../data/menuText.js';
import { MOON_COLORS, PAUSE_SCREEN } from '../../data/moonglassScreen.js';
import { TOUCH_TEXT } from '../../data/touch.js';
import { MoonDisc } from '../../render/arena/MoonDisc.js';
import { StillWater } from '../../render/arena/StillWater.js';
import { ClearTime } from '../../systems/ClearTime.js';
import { ScreenFit } from '../../systems/ScreenFit.js';
import { TouchMode } from '../../systems/TouchMode.js';
import { TouchTargets } from '../../systems/TouchTargets.js';
import { WholeNumber } from '../../systems/WholeNumber.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { PauseMenu } from '../PauseMenu.js';
import { TextFit } from '../TextFit.js';
import { BigTime } from './BigTime.js';
import { BossInfo } from './BossInfo.js';
import { BossStage } from './BossStage.js';
import { FightTimer } from './FightTimer.js';
import { MoonButton } from './MoonButton.js';
import { StarPanel } from './StarPanel.js';

const ACTIONS = ['resume', 'info', 'retry', 'settings', 'leave'];

export class MoonPause extends PauseMenu {
  constructor(game, fight) {
    super(game);
    this.game = game;
    this.fight = fight;
    this.side = new StarPanel(fight);
    this.info = new BossInfo(game);
    this.water = new StillWater();
    this.time = new BigTime();
    this.age = 0;
    this.opacity = 0;
    this.options = ACTIONS;
  }

  build() {
    const { button, stars } = PAUSE_SCREEN;
    const { options } = this;
    const across = options.length * button.width + (options.length - 1) * button.gap;
    const left = (CONFIG.canvas.width - across) / 2;
    this.touch = TouchMode.on;
    this.sidePlace = { x: ScreenFit.side + stars.x, y: stars.y, width: stars.width, height: stars.height };
    this.buttons = options.map((action, index) => Object.assign(new MoonButton({
      x: left + (options.length - 1 - index) * (button.width + button.gap),
      y: button.y,
      width: button.width,
      height: button.height,
      fontSize: button.size,
      label: '',
      quiet: index > 0,
      sound: PauseMenu.soundOf(action),
    }), { action }));
  }

  open() {
    super.open();
    this.options = this.fight.entry?.info ? ACTIONS : ACTIONS.filter((action) => action !== 'info');
    this.info.close();
    this.age = 0;
    this.opacity = 0;
  }

  isHovering(mouse) {
    return this.info.active ? this.info.isHovering(mouse) : super.isHovering(mouse);
  }

  handleInput(input) {
    this.age += this.game.step;
    this.opacity = Math.min(1, this.opacity + this.game.step * PAUSE_SCREEN.open);
    const action = super.handleInput(input);
    if (action !== 'info') return action;
    this.info.open(this.fight.entry);
    return null;
  }

  render(ctx, game, mouse) {
    if (this.info.active) {
      this.info.render(ctx, mouse);
      return;
    }
    const simple = game.tutorialProgress.simpleMode;
    const { horizon, moon, mirror } = PAUSE_SCREEN;
    const { fight } = this;
    const x = ScreenFit.side + moon.x;
    const say = (words, values) => TutorialText.pick(words, simple, values);
    TouchTargets.clear();
    ctx.save();
    ctx.globalAlpha *= this.settingsPanel.active ? 1 : this.opacity;
    const look = FightTimer.look(fight.entry, fight.time);
    this.water.render(ctx, { time: this.age, horizon, x, mirror, mist: fight.entry.floor.mist, draw: (target) => MoonDisc.render(target, x, moon.y, moon.radius, look, this.age) });
    if (this.settingsPanel.active) this.settingsPanel.render(ctx, mouse);
    else {
      this.renderTitle(ctx, say);
      this.renderTime(ctx, x, say, look);
      this.side.render(ctx, this.sidePlace, simple);
      this.renderNote(ctx, game, say);
      this.buttons.forEach((button) => {
        button.label = say(PauseMenu.labelOf(button.action));
        button.render(ctx, mouse);
      });
    }
    ctx.restore();
  }

  renderTitle(ctx, say) {
    const { title, boss } = PAUSE_SCREEN;
    const { entry } = this.fight;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = MOON_COLORS.soft;
    TextFit.fillLine(ctx, say(PAUSE_TEXT.title), ScreenFit.side + title.x, title.y, title.width, title.size, { bold: true });
    ctx.textAlign = 'right';
    ctx.fillStyle = MOON_COLORS.muted;
    TextFit.fillLine(ctx, BossStage.nameOf(entry), CONFIG.canvas.width - ScreenFit.side - title.x, title.y, boss.width, boss.size);
  }

  renderTime(ctx, x, say, look) {
    const { time: big, rank, best, stun } = PAUSE_SCREEN;
    const { entry, time, stunned, game } = this.fight;
    const record = game.run.arena.record(entry.id);
    const tone = look.gold > 0.5 ? MOON_COLORS.gold : MOON_COLORS.text;
    this.time.render(ctx, ClearTime.text(time), x, big.y, big.size, tone, { align: 'center', glow: big.glow });
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = tone;
    TextFit.fillLine(ctx, FightTimer.rankLine(entry, time, say), x, rank.y, rank.width, rank.size, { bold: true });
    ctx.fillStyle = MOON_COLORS.soft;
    TextFit.fillLine(ctx, record.time === null ? say(ARENA_TEXT.ranks[0]) : say(ARENA_TEXT.bestTime, { time: ClearTime.text(record.time) }), x, best.y, rank.width, best.size);
    if (stunned.damage === 0) return;
    ctx.fillStyle = MOON_COLORS.muted;
    TextFit.fillLine(ctx, say(ARENA_TEXT.stunNow, { damage: WholeNumber.text(stunned.damage) }), x, stun.y, rank.width, stun.size);
  }

  renderNote(ctx, { saveFailed }, say) {
    const { note } = PAUSE_SCREEN;
    if (!saveFailed && !TouchMode.on) return;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = saveFailed ? MOON_COLORS.missed : MOON_COLORS.muted;
    TextFit.fillLine(ctx, say(saveFailed ? PAUSE_TEXT.unsaved : TOUCH_TEXT.pinch), CONFIG.canvas.width / 2, note.y, note.width, note.size, { bold: saveFailed });
  }
}
