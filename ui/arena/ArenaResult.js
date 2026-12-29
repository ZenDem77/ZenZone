import { ARENA_PANEL } from '../../data/arena.js';
import { ARENA_TEXT } from '../../data/arenaText.js';
import { CONFIG } from '../../data/config.js';
import { ArenaReward } from '../../systems/ArenaReward.js';
import { TouchTargets } from '../../systems/TouchTargets.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { Button } from '../Button.js';
import { TextFit } from '../TextFit.js';
import { ThemePanel } from '../ThemePanel.js';
import { UiSounds } from '../UiSounds.js';
import { BossCard } from './BossCard.js';
import { RewardLine } from './RewardLine.js';
import { StarRow } from './StarRow.js';

const ACTIONS = ['leave', 'other', 'again'];

export class ArenaResult {
  constructor() {
    const { result, button } = ARENA_PANEL;
    const { width } = CONFIG.canvas;
    this.panel = { x: (width - result.width) / 2, y: result.y, width: result.width, height: result.height };
    const across = ACTIONS.length * result.button.width + (ACTIONS.length - 1) * result.button.gap;
    this.buttons = ACTIONS.map((action, index) => Object.assign(new Button({
      x: (width - across) / 2 + index * (result.button.width + result.button.gap),
      y: result.y + result.height - button.bottom - button.height,
      width: result.button.width,
      height: button.height,
      fontSize: button.fontSize,
      label: '',
      quiet: action !== 'again',
      sound: 'uiPress',
    }), { action }));
    this.shown = 0;
    this.age = 0;
    this.news = null;
  }

  open(news) {
    this.news = news;
    this.shown = 0;
    this.age = 0;
  }

  lightAge(index) {
    const { first, gap } = ARENA_PANEL.star.light;
    return this.age - first - this.news.result.newStars.indexOf(index) * gap;
  }

  lit() {
    const { record, result } = this.news;
    return record.stars.map((earned, index) => earned && (!result.newStars.includes(index) || this.lightAge(index) >= 0));
  }

  grown(index) {
    const { pop, grow } = ARENA_PANEL.star.light;
    const age = this.news.result.newStars.includes(index) ? this.lightAge(index) : -1;
    return age < 0 || age > pop ? 1 : 1 + grow * Math.sin((Math.PI * age) / pop);
  }

  rewardAge() {
    const { first, gap } = ARENA_PANEL.star.light;
    return this.age - first - this.news.result.newStars.length * gap;
  }

  update(dt) {
    const { newStars, reward } = this.news.result;
    const { notes } = ARENA_PANEL.star.light;
    const early = this.rewardAge() < 0;
    const waiting = newStars.filter((index) => this.lightAge(index) < 0);
    this.age += dt;
    this.shown = Math.min(1, this.shown + dt * ARENA_PANEL.open * 0.5);
    const lit = waiting.filter((index) => this.lightAge(index) >= 0).map((index) => notes[newStars.indexOf(index)].sound);
    const gained = reward === 'given' && early && this.rewardAge() >= 0;
    return gained ? [...lit, ArenaReward.item(this.news.entry).sound] : lit;
  }

  isHovering(mouse) {
    return this.buttons.some((button) => button.isHovered(mouse));
  }

  handleInput(input) {
    if (input.wasPressed('Enter')) return UiSounds.result(true, 'uiPress') && 'again';
    if (input.wasPressed('Escape')) return UiSounds.result(true, 'uiClose') && 'leave';
    return this.buttons.find((button) => button.isClicked(input))?.action ?? null;
  }

  render(ctx, mouse, simple) {
    const { entry, result, record } = this.news;
    const { dim, result: look } = ARENA_PANEL;
    const { x, y, width, height } = this.panel;
    const middle = x + width / 2;
    const { theme } = CONFIG;
    const time = StarRow.time(result.time);
    const say = (words, values) => TutorialText.pick(words, simple, values);
    TouchTargets.clear();
    ctx.save();
    ctx.globalAlpha = this.shown;
    ctx.fillStyle = dim;
    ctx.fillRect(0, 0, CONFIG.canvas.width, CONFIG.canvas.height);
    ThemePanel.board(ctx, x, y, width, height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = theme.text;
    TextFit.fillLine(ctx, say(result.won ? ARENA_TEXT.won : ARENA_TEXT.fell, { boss: BossCard.name(entry) }), middle, y + look.titleY, width - 80, look.title, { bold: true });
    const lit = this.lit();
    const complete = result.allStars === true && lit.every(Boolean);
    ctx.fillStyle = complete ? ARENA_PANEL.star.fresh : theme.textMuted;
    TextFit.fillLine(ctx, say(complete ? ARENA_TEXT.allStars : result.won ? ARENA_TEXT.wonLine : ARENA_TEXT.fellLine), middle, y + look.lineY, width - 80, look.line, { bold: complete });
    ctx.fillStyle = theme.text;
    TextFit.fillLine(ctx, say(result.bestTime ? ARENA_TEXT.newBest : ARENA_TEXT.time, { time }), middle, y + look.timeY, width - 80, look.time, { bold: true });
    StarRow.render(ctx, entry, record, { x: x + 130, y: y + look.star, width: width - 220, gap: look.stars, simple, fresh: result.newStars, lit, grown: (index) => this.grown(index) });
    if (result.reward && this.rewardAge() >= 0) RewardLine.render(ctx, entry, result.reward === 'given' ? 'rewardWon' : 'rewardFull', { x: middle, y: y + look.rewardY, width: width - 80, simple, bright: result.reward === 'given' });
    this.buttons.forEach((button) => {
      button.label = say(ARENA_TEXT[button.action]);
      button.render(ctx, mouse);
    });
    ctx.restore();
  }
}
