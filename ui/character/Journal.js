import { JOURNAL_TABS } from '../../data/characterTabs.js';
import { CONFIG } from '../../data/config.js';
import { JOURNAL_TEXT } from '../../data/journalText.js';
import { JOURNAL_VIEW } from '../../data/journalView.js';
import { MENU_LAYOUT } from '../../data/menuScreens.js';
import { JournalNews } from '../../systems/JournalNews.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { Button } from '../Button.js';
import { ScreenTitle } from '../ScreenTitle.js';
import { UiSounds } from '../UiSounds.js';
import { DangerButton } from '../menu/DangerButton.js';
import { MenuKeys } from '../menu/MenuKeys.js';
import { MenuLayout } from '../menu/MenuLayout.js';
import { SaveLabel } from '../saves/SaveLabel.js';
import { JournalStage } from './JournalStage.js';
import { TabScreen } from './TabScreen.js';

export class Journal extends TabScreen {
  static lastId = null;

  constructor() {
    super(JOURNAL_TABS);
    this.stage = { key: null, age: 0, time: 0 };
    this.actionButton = new Button({ ...MenuLayout.action, label: '', fontSize: MENU_LAYOUT.action.fontSize, sound: null });
    this.dropButton = new DangerButton({ ...MenuLayout.action, width: JOURNAL_VIEW.drop.width, label: '', fontSize: JOURNAL_VIEW.drop.fontSize, sound: null });
  }

  get key() {
    return CONFIG.journal.key;
  }

  get sounds() {
    return JOURNAL_VIEW.sounds;
  }

  get panelRect() {
    return MenuLayout.panel;
  }

  get contentRect() {
    return MenuLayout.content;
  }

  get place() {
    return MenuLayout.between(this.list.right);
  }

  prepare() {
    Object.assign(this.actionButton, MenuLayout.action);
    Object.assign(this.dropButton, { x: this.place.x - this.dropButton.width / 2, y: this.actionButton.y });
  }

  isFresh(tab, { player, state }) {
    return JournalNews.has(tab.definition.id, state.game.run, player);
  }

  startingIndex(context) {
    const fresh = this.tabs.findIndex((tab) => this.isFresh(tab, context));
    return fresh !== -1 ? fresh : Math.max(0, this.indexOf(Journal.lastId));
  }

  selectTab(index) {
    super.selectTab(index);
    Journal.lastId = this.activeTab.definition.id;
  }

  live(realDt, input, context) {
    const { activeTab } = this;
    JournalNews.read(activeTab.definition.id, context.state.game.run, context.player);
    this.followStage(realDt, context);
    activeTab.updateStage(realDt, input, this.stageArea, context);
    if (this.press(input, context) || this.turnByKey(input, context)) return;
    super.live(realDt, input, context);
  }

  get stageArea() {
    return MenuLayout.columnArea(this.place);
  }

  followStage(realDt, context) {
    const key = `${this.activeTab.definition.id}-${this.activeTab.stageKey(context)}`;
    if (key !== this.stage.key) Object.assign(this.stage, { key, age: 0 });
    this.stage.age += realDt;
    this.stage.time += realDt;
  }

  press(input, context) {
    const action = this.activeTab.action(context);
    const drop = this.activeTab.drop(context);
    const pressed = (button) => input.wasPressed('Mouse0') !== null && button.contains(input.mouse);
    if (drop && pressed(this.dropButton)) {
      this.activeTab.dropNow(context);
      return true;
    }
    if (!action || !(pressed(this.actionButton) || input.wasPressed('Enter'))) return false;
    if (action.enabled === false) UiSounds.emit('uiFail');
    else this.activeTab.act(context);
    return true;
  }

  turnByKey(input, context) {
    const across = MenuKeys.across(input);
    const down = MenuKeys.down(input);
    if (across !== 0 && this.activeTab.turn(across)) return true;
    const next = this.activeIndex + (across || down);
    if (next === this.activeIndex || next < 0 || next >= this.tabs.length) return false;
    this.turnTo(next, context);
    return true;
  }

  isHovering(mouse) {
    return super.isHovering(mouse) || (this.phase === 'open' && this.shownButtons.some((button) => button.isHovered(mouse)));
  }

  get shownButtons() {
    return [this.actionButton, this.dropButton].filter(({ shown }) => shown);
  }

  label(context) {
    const say = (button, look) => Object.assign(button, { shown: Boolean(look), label: look?.label ?? '', detail: look?.detail ?? '', enabled: look?.enabled !== false, quiet: look?.quiet === true });
    say(this.actionButton, this.activeTab.action(context));
    say(this.dropButton, this.activeTab.drop(context));
  }

  renderMiddle(ctx, context) {
    const { place } = this;
    const { y, pop } = JournalStage.look;
    const share = 1 - (1 - Math.min(1, this.stage.age / pop.time)) ** 3;
    const size = pop.from + (1 - pop.from) * share;
    ctx.save();
    ctx.globalAlpha *= share;
    ctx.translate(place.x, y);
    ctx.scale(size, size);
    ctx.translate(-place.x, -y);
    this.activeTab.renderStage(ctx, place, context, this.stage.time);
    ctx.restore();
  }

  renderTitle(ctx, { state }) {
    const { run, tutorialProgress: { simpleMode } } = state.game;
    ScreenTitle.render(ctx, TutorialText.pick(JOURNAL_TEXT.title, simpleMode), SaveLabel.name(run.slot, run.name, simpleMode));
  }

  renderTop(ctx, context) {
    this.label(context);
    this.shownButtons.forEach((button) => button.render(ctx, context.mouse));
    super.renderTop(ctx, context);
  }
}
