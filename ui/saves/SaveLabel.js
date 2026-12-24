import { CONFIG } from '../../data/config.js';
import { areaFor } from '../../data/areas.js';
import { getClass } from '../../data/classes.js';
import { JOURNEY_TEXT, SAVE_TEXT, TIME_TEXT } from '../../data/menuText.js';
import { ClassSystem } from '../../systems/ClassSystem.js';
import { TutorialText } from '../../tutorial/TutorialText.js';

const MINUTE = 60000;
const HOUR = MINUTE * 60;
const DAY = HOUR * 24;

export class SaveLabel {
  static name(slot, name, simple) {
    return name || TutorialText.pick(SAVE_TEXT.unnamed, simple, { slot });
  }

  static className(classId, classPath) {
    return ClassSystem.nameFor(getClass(classId), classPath);
  }

  static build({ classId, classPath, level }) {
    return `${SaveLabel.className(classId, classPath)} · Lv ${level}`;
  }

  static ago(savedAt, now, simple) {
    if (!savedAt) return TutorialText.pick(JOURNEY_TEXT.longAgo, simple);
    const age = Math.max(0, now - savedAt);
    const pick = (entry, unit = 1) => TutorialText.pick(entry, simple, { amount: Math.floor(age / unit) });
    if (age < MINUTE) return pick(TIME_TEXT.now);
    if (age < HOUR) return pick(TIME_TEXT.minutes, MINUTE);
    if (age < DAY) return pick(TIME_TEXT.hours, HOUR);
    if (age < DAY * 2) return pick(TIME_TEXT.yesterday);
    return pick(TIME_TEXT.days, DAY);
  }

  static place({ snapshot, difficulty }, simple) {
    if (snapshot?.area === 'bossRoom') return TutorialText.pick(JOURNEY_TEXT.bossRoom, simple, { bossName: CONFIG.boss.name });
    return areaFor(difficulty).name;
  }
}
