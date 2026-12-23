import { CalloutText } from '../effects/CalloutText.js';
import { QUEST_VIEW } from '../data/quests.js';
import { FEATS, TITLE_TEXT } from '../data/titles.js';
import { TutorialText } from '../tutorial/TutorialText.js';

const TAU = Math.PI * 2;

export class FountainRace {
  constructor() {
    this.reset();
  }

  get settings() {
    return FEATS.laps;
  }

  reset() {
    this.turned = 0;
    this.angle = null;
    this.laps = 0;
    this.idle = 0;
  }

  update(dt, world) {
    const { place, center, reach, patience } = this.settings;
    const town = world.settlements.current;
    const dx = town ? world.player.x - town.x - center.x : 0;
    const dy = town ? world.player.y - town.y - center.y : 0;
    const distance = Math.hypot(dx, dy);
    if (town?.id !== place || distance < reach[0] || distance > reach[1]) {
      this.reset();
      return;
    }
    const angle = Math.atan2(dy, dx);
    const step = this.angle === null ? 0 : Math.atan2(Math.sin(angle - this.angle), Math.cos(angle - this.angle));
    this.angle = angle;
    this.turned += step;
    this.idle = step === 0 ? this.idle + dt : 0;
    if (this.idle > patience) {
      this.reset();
      return;
    }
    const laps = Math.floor(Math.abs(this.turned) / TAU);
    if (laps > this.laps) this.finishLap(laps, world);
  }

  finishLap(laps, world) {
    const { tellFrom, need, title } = this.settings;
    this.laps = laps;
    if (laps < tellFrom) return;
    const simple = world.game.tutorialProgress.simpleMode;
    world.effects.add(new CalloutText(world.player, TutorialText.pick(TITLE_TEXT.lap, simple, { count: laps }), QUEST_VIEW.callout));
    world.sound('questPart');
    if (laps === tellFrom) world.areaNotice.show(TutorialText.pick(TITLE_TEXT.laps, simple, { count: laps }));
    if (laps >= need) world.awardTitle(title);
  }
}
