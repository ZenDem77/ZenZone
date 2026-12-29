import { JOURNAL_VIEW } from '../../data/journalView.js';
import { UiSounds } from '../UiSounds.js';
import { Choice } from '../settings/Choice.js';
import { PanelTab } from './PanelTab.js';

export class PartsTab extends PanelTab {
  constructor(definition, parts) {
    super(definition);
    this.parts = parts.map((Part) => new Part(this));
    this.choice = new Choice({ options: this.parts.map(({ id, name }) => ({ value: id, name })) });
    this.partId = this.parts[0].id;
  }

  get part() {
    return this.parts.find(({ id }) => id === this.partId);
  }

  onOpen(context) {
    this.partId = this.parts[0].id;
    this.parts.forEach((part) => part.onOpen(context));
  }

  show(id) {
    this.partId = id;
  }

  turn(side) {
    const next = this.parts[this.parts.indexOf(this.part) + side];
    if (!next) return false;
    UiSounds.emit('uiToggle');
    this.show(next.id);
    return true;
  }

  choiceBox(rect) {
    const { lift, height, each } = JOURNAL_VIEW.parts;
    const width = each * this.parts.length;
    return { x: rect.x + rect.width - width, y: rect.y - lift, width, height };
  }

  update(input, rect, context, realDt) {
    this.choice.place(this.choiceBox(rect));
    const { partId } = this;
    this.choice.handleInput(input, partId, (id) => this.show(id));
    if (this.partId === partId) this.part.update(input, rect, context, realDt);
  }

  isHovering(mouse) {
    return this.choice.contains(mouse) || this.part.isHovering(mouse);
  }

  action(context) {
    return this.part.action(context);
  }

  act(context) {
    this.part.act(context);
  }

  drop(context) {
    return this.part.drop(context);
  }

  dropNow(context) {
    this.part.dropNow(context);
  }

  stageKey(context) {
    return `${this.partId}-${this.part.stageKey(context)}`;
  }

  render(ctx, rect, context) {
    const { simpleMode } = context.state.game.tutorialProgress;
    this.heading(ctx, rect);
    this.choice.draw(ctx, this.choiceBox(rect), { value: this.partId, mouse: context.mouse, simple: simpleMode, fontSize: JOURNAL_VIEW.parts.fontSize });
    this.part.render(ctx, rect, context);
  }

  renderStage(ctx, place, context, time) {
    this.part.renderStage(ctx, place, context, time);
  }
}
