import { ARENA_TEXT } from '../../data/arenaText.js';
import { CONFIG } from '../../data/config.js';
import { MOON_COLORS, WIN_SCREEN } from '../../data/moonglassScreen.js';
import { MoonDisc } from '../../render/arena/MoonDisc.js';
import { StillWater } from '../../render/arena/StillWater.js';
import { MoonSign } from '../../render/MoonSign.js';
import { ArenaReward } from '../../systems/ArenaReward.js';
import { ClearTime } from '../../systems/ClearTime.js';
import { MoonRank } from '../../systems/MoonRank.js';
import { ScreenFit } from '../../systems/ScreenFit.js';
import { TouchTargets } from '../../systems/TouchTargets.js';
import { WholeNumber } from '../../systems/WholeNumber.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { TextFit } from '../TextFit.js';
import { UiSounds } from '../UiSounds.js';
import { BigTime } from './BigTime.js';
import { BossStage } from './BossStage.js';
import { MoonButton } from './MoonButton.js';
import { OldTime } from './OldTime.js';
import { RecordBoard } from './RecordBoard.js';
import { RewardLine } from './RewardLine.js';

const ACTIONS = ['leave', 'other', 'again'];
const share = (age, from, to) => Math.min(1, Math.max(0, (age - from) / Math.max(1e-6, to - from)));
const ease = (value) => 1 - (1 - value) ** 3;

export class ArenaResult {
  constructor() {
    const { width, height, gap, size, y } = WIN_SCREEN.button;
    const across = ACTIONS.length * width + (ACTIONS.length - 1) * gap;
    this.buttons = ACTIONS.map((action, index) => Object.assign(new MoonButton({
      x: (CONFIG.canvas.width - across) / 2 + index * (width + gap),
      y,
      width,
      height,
      fontSize: size,
      label: '',
      quiet: action !== 'again',
      sound: 'uiPress',
    }), { action }));
    this.water = new StillWater();
    this.time = new BigTime();
    this.shown = 0;
    this.age = 0;
    this.news = null;
    this.kind = 'fell';
    this.cues = [];
  }

  open(news) {
    this.news = news;
    this.shown = 0;
    this.age = 0;
    this.kind = ArenaResult.kindOf(news.result);
    this.cues = this.planSounds();
  }

  static kindOf({ won, bestTime, before }) {
    if (!won) return 'fell';
    if (!bestTime) return 'slower';
    return before === null ? 'first' : 'best';
  }

  get beats() {
    return WIN_SCREEN.beats[this.kind];
  }

  get ranks() {
    const { entry, result: { before, time } } = this.news;
    if (this.kind === 'fell') return [0, 0];
    const now = MoonRank.of(entry, time);
    return this.kind === 'slower' ? [now, now] : [MoonRank.of(entry, before), now];
  }

  planSounds() {
    const { crack, turn } = this.beats;
    const { sounds, count, stars } = WIN_SCREEN;
    const { entry, result } = this.news;
    const golden = turn !== null && this.ranks[1] === 4 && this.ranks[0] < 4;
    return [
      ...(result.won ? [{ at: count, ...sounds.count }] : []),
      ...(crack === null ? [] : [{ at: crack, ...sounds.crack }]),
      ...(turn === null ? [] : [{ at: turn, ...sounds.turn }]),
      ...(golden ? [{ at: turn, ...sounds.gold }] : []),
      ...result.newStars.map((_, order) => ({ at: this.starAt(order), ...stars.notes[order] })),
      ...(result.reward === 'given' ? [{ at: this.starAt(result.newStars.length), sound: ArenaReward.item(entry).sound }] : []),
    ];
  }

  starAt(order) {
    return this.beats.stars + order * WIN_SCREEN.stars.gap;
  }

  lightAge(index) {
    return this.age - this.starAt(this.news.result.newStars.indexOf(index));
  }

  lit() {
    const { record, result } = this.news;
    return record.stars.map((earned, index) => earned && (!result.newStars.includes(index) || this.lightAge(index) >= 0));
  }

  grown(index) {
    const { pop, grow } = WIN_SCREEN.stars;
    const age = this.news.result.newStars.includes(index) ? this.lightAge(index) : -1;
    return age < 0 || age > pop ? 1 : 1 + grow * Math.sin((Math.PI * age) / pop);
  }

  update(dt) {
    const before = this.age;
    this.age += dt;
    this.shown = Math.min(1, this.shown + dt * WIN_SCREEN.open);
    return this.cues.filter(({ at }) => at > before && at <= this.age).map(({ sound }) => sound);
  }

  isHovering(mouse) {
    return this.buttons.some((button) => button.isHovered(mouse));
  }

  handleInput(input) {
    if (input.wasPressed('Enter')) return UiSounds.result(true, 'uiPress') && 'again';
    if (input.wasPressed('Escape')) return UiSounds.result(true, 'uiClose') && 'leave';
    return this.buttons.find((button) => button.isClicked(input))?.action ?? null;
  }

  since(beat) {
    return share(this.age, this.beats[beat], this.beats[beat] + WIN_SCREEN.fade);
  }

  moon() {
    const { turn, turned } = this.beats;
    const [from, to] = this.ranks;
    return MoonRank.between(from, to, turn === null ? 1 : ease(share(this.age, turn, turned)));
  }

  render(ctx, mouse, simple) {
    const { horizon, moon, mirror, ripple } = WIN_SCREEN;
    const { result } = this.news;
    const middle = CONFIG.canvas.width / 2;
    const say = (words, values) => TutorialText.pick(words, simple, values);
    const look = this.moon();
    const scene = (target) => {
      MoonDisc.render(target, middle, moon.y, moon.radius, look, this.age);
      if (result.won) this.renderTime(target, middle, look.gold > 0.5, target === ctx);
    };
    TouchTargets.clear();
    ctx.save();
    ctx.globalAlpha *= this.shown;
    this.water.render(ctx, { time: this.age, horizon, x: middle, mirror, draw: scene });
    StillWater.ripple(ctx, middle, horizon + ripple.y, this.age - (this.beats.turn ?? this.beats.counted), ripple.reach);
    ctx.textBaseline = 'middle';
    this.renderTitle(ctx, say, simple);
    if (result.won) this.renderNews(ctx, middle, look, say);
    else this.renderFall(ctx, middle, say);
    this.renderStun(ctx, middle, say);
    this.renderStars(ctx, middle, say);
    if (result.reward && this.age >= this.starAt(result.newStars.length)) RewardLine.render(ctx, this.news.entry, result.reward === 'given' ? 'rewardWon' : 'rewardFull', { x: middle, y: WIN_SCREEN.reward.y, width: WIN_SCREEN.news.width, simple, bright: result.reward === 'given' });
    this.buttons.forEach((button) => {
      button.label = say(ARENA_TEXT[button.action]);
      button.render(ctx, mouse);
    });
    ctx.restore();
  }

  renderTitle(ctx, say, simple) {
    const { title, by } = WIN_SCREEN;
    const { entry, result, record } = this.news;
    ctx.textAlign = 'left';
    ctx.fillStyle = MOON_COLORS.soft;
    TextFit.fillLine(ctx, say(result.won ? ARENA_TEXT.won : ARENA_TEXT.fell, { boss: BossStage.nameOf(entry) }), ScreenFit.side + title.x, title.y, title.width, title.size, { bold: true });
    if (!result.bestTime || !record.by) return;
    ctx.textAlign = 'right';
    ctx.fillStyle = MOON_COLORS.muted;
    TextFit.fillLine(ctx, RecordBoard.by(record.by, simple), CONFIG.canvas.width - ScreenFit.side - title.x, title.y, by.width, by.size);
  }

  renderTime(ctx, x, golden, bright) {
    const { count, time: look } = WIN_SCREEN;
    const { counted, turn } = this.beats;
    const { time } = this.news.result;
    const done = this.age >= counted;
    const pop = turn === null ? 0 : Math.sin(Math.PI * share(this.age, turn, turn + look.popTime)) * look.pop;
    ctx.save();
    ctx.translate(x, look.y);
    ctx.scale(1 + pop, 1 + pop);
    this.time.render(ctx, ClearTime.text(done ? time : time * ease(share(this.age, count, counted))), 0, 0, look.size, golden ? MOON_COLORS.gold : MOON_COLORS.text, { align: 'center', glow: done && bright ? look.glow : 0 });
    ctx.restore();
  }

  renderNews(ctx, x, look, say) {
    const { moon, rank, news } = WIN_SCREEN;
    const { time, before } = this.news.result;
    const { crack } = this.beats;
    const tone = look.gold > 0.5 ? MOON_COLORS.gold : MOON_COLORS.fresh;
    if (crack !== null) OldTime.render(ctx, ClearTime.text(before), x, this.age - crack);
    ctx.save();
    ctx.globalAlpha *= this.since('news');
    if (this.since('news') > 0) {
      ctx.textAlign = 'left';
      ctx.fillStyle = look.gold > 0.5 ? MOON_COLORS.gold : MOON_COLORS.soft;
      TextFit.fillLine(ctx, say(ARENA_TEXT.ranks[this.ranks[1]]), x + rank.x, moon.y, rank.width, rank.size, { bold: true });
      ctx.textAlign = 'center';
      const apart = this.kind === 'first' ? null : ClearTime.apart(time, before);
      const lines = { first: [ARENA_TEXT.firstWin], best: [ARENA_TEXT.faster, { apart }], slower: [ARENA_TEXT.behind, { apart, best: ClearTime.text(before ?? time) }] };
      const best = this.kind !== 'slower';
      ctx.fillStyle = best ? tone : MOON_COLORS.soft;
      TextFit.fillLine(ctx, say(...lines[this.kind]), x, news.y, news.width, best ? news.size : news.plain, { bold: best });
    }
    ctx.restore();
  }

  renderFall(ctx, x, say) {
    const { fell, news } = WIN_SCREEN;
    const { result: { time }, record } = this.news;
    ctx.textAlign = 'center';
    ctx.fillStyle = MOON_COLORS.text;
    TextFit.fillLine(ctx, say(ARENA_TEXT.fellLine), x, fell.y, news.width, fell.size, { bold: true });
    ctx.fillStyle = MOON_COLORS.soft;
    TextFit.fillLine(ctx, say(ARENA_TEXT.time, { time: ClearTime.text(time) }), x, fell.lineY, news.width, fell.line);
    ctx.fillStyle = MOON_COLORS.muted;
    TextFit.fillLine(ctx, record.time === null ? say(ARENA_TEXT.ranks[0]) : say(ARENA_TEXT.bestTime, { time: ClearTime.text(record.time) }), x, news.y, news.width, news.plain);
  }

  renderStun(ctx, x, say) {
    const { stun } = WIN_SCREEN;
    const { damage, best } = this.news.result.stun ?? {};
    const shown = this.since('stun');
    if (!damage || shown <= 0) return;
    const label = say(ARENA_TEXT.stun);
    const number = WholeNumber.text(damage);
    const news = best ? say(ARENA_TEXT.stunNewBest) : '';
    ctx.save();
    ctx.globalAlpha *= shown;
    ctx.textAlign = 'left';
    ctx.font = TextFit.font(stun.label);
    const before = ctx.measureText(label).width + stun.gap;
    const across = BigTime.width(ctx, number, stun.size);
    ctx.font = TextFit.font(stun.label, { bold: true });
    const after = news ? ctx.measureText(news).width + stun.gap : 0;
    const left = x - (before + across + after) / 2;
    if (news) {
      ctx.fillStyle = MOON_COLORS.fresh;
      ctx.fillText(news, left + before + across + stun.gap, stun.y + 2);
    }
    ctx.font = TextFit.font(stun.label);
    ctx.fillStyle = MOON_COLORS.muted;
    ctx.fillText(label, left, stun.y + 2);
    BigTime.fill(ctx, number, left + before, stun.y, stun.size, MOON_COLORS.text);
    ctx.restore();
  }

  renderStars(ctx, x, say) {
    const { stars } = WIN_SCREEN;
    const { entry } = this.news;
    const lit = this.lit();
    ctx.textAlign = 'left';
    entry.stars.forEach((star, index) => {
      const at = x + (index - entry.stars.length / 2) * stars.cell + stars.inset;
      MoonSign.draw(ctx, 'star', at, stars.y, stars.size * this.grown(index), lit[index] ? MOON_COLORS.starOn : MOON_COLORS.starOff);
      ctx.fillStyle = lit[index] ? MOON_COLORS.text : MOON_COLORS.muted;
      TextFit.fillLine(ctx, say(star.short ?? star.text, { need: star.need }), at + stars.left, stars.y + 1, stars.cell - stars.inset + stars.size - stars.left, stars.text, { minSize: 20 });
    });
  }
}
