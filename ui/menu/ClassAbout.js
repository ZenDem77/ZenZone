import { CLASS_SELECT_TEXT } from '../../data/menuText.js';
import { CLASS_VIEW } from '../../data/menuScreens.js';
import { PanelTab } from '../character/PanelTab.js';
import { TextFit } from '../TextFit.js';
import { ClassList } from './ClassList.js';
import { StatBars } from './StatBars.js';

export class ClassAbout extends PanelTab {
  constructor() {
    super({ id: 'about' });
    this.bars = new StatBars();
  }

  onOpen() {
    this.bars.clear();
  }

  update(input, rect, { classDef }, realDt) {
    this.bars.update(realDt, classDef);
  }

  render(ctx, rect, { classDef, state }) {
    const { roleY, text: body } = CLASS_VIEW.about;
    const { words } = this;
    const { role, text } = classDef.focus;
    this.heading(ctx, rect, classDef.name, ClassList.reach(classDef));
    ctx.fillStyle = words.accent;
    ctx.textAlign = 'left';
    TextFit.fillLine(ctx, this.pick(role, state), rect.x, rect.y + roleY, rect.width, words.heading, { bold: true, family: this.font });
    this.wrap(ctx, this.pick(text, state), rect.width).forEach((line, index) => this.text(ctx, line, rect.x, rect.y + body.y + index * body.line));
    this.renderSkill(ctx, rect, classDef.spaceSkill, state);
    this.bars.render(ctx, this, rect, classDef, state.game.tutorialProgress.simpleMode);
  }

  renderSkill(ctx, rect, { name, description }, state) {
    const { y, height, padding } = CLASS_VIEW.about.skill;
    const middle = rect.y + y + height / 2 + 1;
    const title = this.pick(CLASS_SELECT_TEXT.defense, state, { skill: name });
    this.plate(ctx, { x: rect.x, y: rect.y + y, width: rect.width, height });
    this.text(ctx, title, rect.x + padding, middle, { bold: true, baseline: 'middle' });
    ctx.fillStyle = this.words.muted;
    ctx.textAlign = 'right';
    TextFit.fillLine(ctx, description, rect.x + rect.width - padding, middle, rect.width - padding * 3 - this.measure(title, this.words.body), this.words.small, { family: this.font });
  }
}
