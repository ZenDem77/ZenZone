import { CHARACTER_VIEW } from '../../data/characterScreen.js';
import { JOURNAL_VIEW } from '../../data/journalView.js';
import { HeroFigure } from './HeroFigure.js';

export class JournalHero extends HeroFigure {
  get look() {
    return { ...CHARACTER_VIEW.figure, y: JOURNAL_VIEW.titles.hero.y };
  }

  get share() {
    return super.share * JOURNAL_VIEW.titles.hero.share;
  }

  renderName() {}
}
