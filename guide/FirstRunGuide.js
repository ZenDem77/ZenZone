import { CONFIG } from '../data/config.js';
import { GUIDE_MOMENTS, GUIDE_UI } from '../data/guide.js';
import { TUTORIAL_KEY_CODES } from '../data/tutorial.js';
import { getClass } from '../data/classes.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { GoodJobBanner } from '../tutorial/GoodJobBanner.js';
import { GuideCard } from './GuideCard.js';
import { GuideBanner } from './GuideBanner.js';
import { Spotlight } from './Spotlight.js';
import { GuideTriggers } from './GuideTriggers.js';
import { GuideEasing } from './GuideEasing.js';
import { LevelSystem } from '../systems/LevelSystem.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import { StatSystem } from '../systems/StatSystem.js';

export class FirstRunGuide {
  constructor(game) {
    this.game = game;
    this.card = new GuideCard();
    this.banner = new GuideBanner();
    this.goodJob = new GoodJobBanner();
    this.spotlight = new Spotlight();
    this.triggers = new GuideTriggers(this);
    this.time = 0;
    this.reset();
  }

  get record() {
    return this.game.run?.guide ?? null;
  }

  get simple() {
    return this.game.tutorialProgress.simpleMode;
  }

  get showingCard() {
    return this.moment !== null;
  }

  reset() {
    this.queue = [];
    this.moment = null;
    this.tryIt = null;
    this.inBattle = false;
    this.closedAt = -Infinity;
    this.card.hide();
    this.banner.hide();
    this.goodJob.hide();
    this.spotlight.hide();
    this.triggers.reset();
    if (this.freeze) this.game.audio.duck(1, 0);
    this.freeze = null;
  }

  noteKill() {
    this.triggers.noteKill();
  }

  sound(key) {
    this.game.audio.play(CONFIG.guide.sounds[key]);
  }

  definition(id) {
    return GUIDE_MOMENTS.find((moment) => moment.id === id) ?? null;
  }

  isPending(id) {
    return this.moment?.definition.id === id || this.tryIt?.definition.id === id || this.queue.some((entry) => entry.definition.id === id);
  }

  request(id, context = {}) {
    const definition = this.definition(id);
    if (!definition || !this.record || this.record.has(id) || this.isPending(id)) return;
    this.queue.push({ definition, context });
  }

  update(state, input) {
    if (!this.record) return;
    if (this.tryIt) this.checkTryIt(state, input);
    this.triggers.observe(state);
    this.showNext(state);
  }

  cueStarted(state, source) {
    this.triggers.observeCue(state, source);
  }

  updateBook(state) {
    if (!this.record) return false;
    this.triggers.observeBook(state);
    this.showNext(state);
    return this.showingCard;
  }

  showNext(state) {
    const { clock } = this.game;
    this.queue = this.queue.filter((entry) => !this.record.has(entry.definition.id) && (entry.context.at === undefined || entry.context.at === clock));
    if (this.moment || this.tryIt) return;
    this.queue.sort((a, b) => Number(Boolean(b.definition.freeze)) - Number(Boolean(a.definition.freeze)));
    const rested = clock - this.closedAt >= CONFIG.guide.minGap;
    const index = this.queue.findIndex((entry) => (rested || entry.definition.where === 'book') && this.triggers.canShow(entry.definition, state));
    if (index === -1) return;
    const [entry] = this.queue.splice(index, 1);
    if (this.triggers.isValid(entry, state)) this.open(state, entry);
  }

  updateRealtime(realDt) {
    this.time += realDt;
    this.goodJob.update(realDt);
    this.banner.update(realDt);
    this.spotlight.update(realDt);
    this.updateFreeze(realDt);
    if (this.card.update(realDt) > 0) this.sound('ink');
  }

  updateFading(realDt) {
    this.time += realDt;
    this.spotlight.update(realDt);
    this.updateFreeze(realDt);
    this.card.update(realDt);
  }

  open(state, entry) {
    this.record.markSeen(entry.definition.id);
    this.persist();
    this.game.tutorialProgress.markGuideStarted();
    this.moment = { ...entry, page: 0 };
    this.inBattle = Boolean(state.observesGuide) && LevelSystem.battleLock(state.player, state, this.game.clock) !== null;
    state.openGuide();
    const view = this.pageView(state);
    this.card.open(view);
    this.spotlight.open(view.target);
    this.sound('open');
    if (view.target) this.sound('spotlight');
    if (entry.definition.freeze) this.startFreeze(entry.context.source);
  }

  startFreeze(focus) {
    const { duck } = CONFIG.guide.freeze;
    this.freeze = { focus, age: 0, closing: false };
    this.game.audio.duck(duck.level, duck.down);
    this.sound('timeStop');
  }

  endFreeze() {
    if (!this.freeze || this.freeze.closing) return;
    this.freeze.closing = true;
    this.freeze.age = 0;
    this.game.audio.duck(1, CONFIG.guide.freeze.duck.up);
  }

  updateFreeze(realDt) {
    if (!this.freeze) return;
    this.freeze.age += realDt;
    if (this.freeze.closing && this.freeze.age >= CONFIG.guide.freeze.fadeOut) this.freeze = null;
  }

  freezeAmount() {
    if (!this.freeze) return 0;
    const { fadeIn, fadeOut } = CONFIG.guide.freeze;
    if (this.freeze.closing) return 1 - GuideEasing.clamp(this.freeze.age / fadeOut);
    return GuideEasing.clamp(this.freeze.age / fadeIn);
  }

  get freezeFocus() {
    return this.freeze?.focus ?? null;
  }

  persist() {
    if (this.game.run?.slot) SaveSystem.saveGuide(this.game.run.slot, this.record.serialize());
  }

  dismissTryIt() {
    if (this.tryIt) this.endTryIt();
  }

  values() {
    const { run } = this.game;
    const difficulty = run?.difficulty ?? 1;
    return TutorialText.values(getClass(run?.classId), { bossLevel: StatSystem.zenLevel(difficulty), bossGoal: StatSystem.zenStatLevel(difficulty) });
  }

  text(entry, extra = {}) {
    return TutorialText.pick(entry, this.simple, { ...this.values(), ...extra });
  }

  labels(page, pages) {
    return {
      continue: this.text(GUIDE_UI.continue),
      page: this.text(GUIDE_UI.page, { page, pages }),
      skipTip: this.text(GUIDE_UI.skipTip),
      skipGuide: this.text(GUIDE_UI.skipGuide),
    };
  }

  pageView(state) {
    const { definition, context, page } = this.moment;
    const current = definition.pages[page];
    return {
      title: this.text(current.title),
      text: this.text(current.text),
      page: page + 1,
      pages: definition.pages.length,
      target: current.target ? state.guideTarget(current.target, context) : null,
      offerSkip: this.record.offerSkip,
      simple: this.simple,
      labels: this.labels(page + 1, definition.pages.length),
    };
  }

  showPage(state) {
    const view = this.pageView(state);
    this.card.turn(view);
    this.spotlight.moveTo(view.target);
    this.sound('page');
  }

  updateCard(state, input) {
    this.updateRealtime(this.game.step);
    this.game.setPointer(this.card.isHovering(input.mouse));
    const action = this.card.handleInput(input);
    if (action === 'finish') this.card.finishInk();
    if (action === 'continue') this.advance(state);
    if (action === 'skipTip') this.skipTip(state);
    if (action === 'skipGuide') this.skipGuide(state);
  }

  advance(state) {
    const { definition } = this.moment;
    if (this.moment.page < definition.pages.length - 1) {
      this.moment.page++;
      this.showPage(state);
      return;
    }
    this.sound('page');
    if (definition.tryIt) {
      this.startTryIt(definition, state);
      this.card.shrinkTo(this.banner.rect);
    } else {
      this.card.close();
    }
    this.closeCard(state);
  }

  skipTip(state) {
    this.sound('skipTip');
    this.card.close();
    this.closeCard(state);
  }

  closeCard(state) {
    this.moment = null;
    this.spotlight.close();
    this.endFreeze();
    this.closedAt = this.game.clock;
    this.game.setPointer(false);
    state.closeGuide();
    this.protect(state);
  }

  protect({ player }) {
    const { difficulties, lasts } = CONFIG.guide.immunity;
    if (this.inBattle && difficulties.includes(this.game.run.difficulty)) player.makeImmune(this.game.clock, lasts);
    this.inBattle = false;
  }

  startTryIt(definition, state) {
    const { tryIt } = definition;
    this.tryIt = { definition, check: tryIt.check ?? null, baseline: this.triggers.baseline(tryIt.check, state), codes: tryIt.keys.flatMap((key) => TUTORIAL_KEY_CODES[key] ?? []) };
    this.banner.show({
      text: this.text(tryIt.text),
      keys: tryIt.keys,
      offerSkip: this.record.offerSkip,
      labels: this.labels(1, 1),
    });
  }

  checkTryIt(state, input) {
    if (state.player.isStaggered(this.game.clock)) return;
    const done = this.tryIt.check ? this.triggers.isDone(this.tryIt.check, state, this.tryIt.baseline) : this.tryIt.codes.some((code) => input.play.isDown(code));
    if (!done) return;
    this.endTryIt();
    this.goodJob.show(this.text(GUIDE_UI.goodJob));
    this.sound('success');
  }

  endTryIt() {
    this.tryIt = null;
    this.banner.hide();
    this.closedAt = this.game.clock;
  }

  skipGuide(state) {
    this.sound('skipGuide');
    this.record.skipAll();
    this.persist();
    this.queue = [];
    if (this.tryIt) this.endTryIt();
    if (!this.moment) return;
    this.card.close();
    this.closeCard(state);
  }

  handleBannerInput(state, input) {
    if (!this.banner.active) return false;
    const over = this.banner.contains(input.mouse);
    const action = this.banner.handleInput(input);
    if (action === 'skipTip') {
      this.sound('skipTip');
      this.endTryIt();
    }
    if (action === 'skipGuide') this.skipGuide(state);
    return over;
  }

  renderHud(ctx) {
    this.banner.render(ctx, this.game.input.mouse, this.time);
    this.goodJob.render(ctx);
  }

  renderOverlay(ctx, mouse) {
    this.spotlight.render(ctx, this.time);
    this.card.render(ctx, mouse);
  }
}
