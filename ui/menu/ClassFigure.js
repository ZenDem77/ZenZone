import { CHARACTER_VIEW } from '../../data/characterScreen.js';
import { CONFIG } from '../../data/config.js';
import { CLASS_SELECT_TEXT } from '../../data/menuText.js';
import { CLASS_VIEW } from '../../data/menuScreens.js';
import { ClassSystem } from '../../systems/ClassSystem.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { ScreenTitle } from '../ScreenTitle.js';
import { MenuFigure } from './MenuFigure.js';

export class ClassFigure extends MenuFigure {
  constructor() {
    super();
    this.greeted = false;
  }

  show(player) {
    super.show(player);
    this.greeted = false;
  }

  update(realDt, input, context, area) {
    super.update(realDt, input, context, area);
    if (this.greeted || this.age < CLASS_VIEW.swingAfter) return;
    this.greeted = true;
    this.swing();
  }

  renderName(ctx, { classDef }) {
    const { nameY, noteY, name, note, color } = CLASS_VIEW.preview;
    const { title } = CHARACTER_VIEW;
    const stage = classDef.paths.flatMap(ClassSystem.branchStages).find(({ id }) => id === this.lookId);
    if (!stage) return;
    const place = { width: this.room, align: 'center' };
    ScreenTitle.write(ctx, stage.name, this.x, { ...title, y: nameY, size: name }, { ...place, bold: true });
    ScreenTitle.write(ctx, ClassFigure.levelText(ClassFigure.tierOf(classDef, stage)), this.x, { ...title, ...title.note, y: noteY, size: note, color }, place);
  }

  static tierOf({ paths }, stage) {
    const branch = paths.find((path) => ClassSystem.branchStages(path).includes(stage));
    const tier = [branch, branch.next].indexOf(stage);
    return tier === -1 ? CONFIG.classUpgrades.levels.length : tier;
  }

  static levelText(tier) {
    const { levels, final } = CONFIG.classUpgrades;
    return TutorialText.pick(CLASS_SELECT_TEXT.level, false, { level: [...levels, final.level][tier] });
  }
}
