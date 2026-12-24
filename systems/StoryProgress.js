import { NIGHT } from '../data/memories.js';
import { FRIENDS } from '../data/song.js';
import { STORY_POINTERS } from '../data/storyText.js';
import { BondSystem } from './BondSystem.js';

export class StoryProgress {
  static campfiresDone({ story }) {
    return FRIENDS.every((id) => story.fires.includes(id));
  }

  static doorOpensAtGate(run) {
    return !run.story.door && StoryProgress.campfiresDone(run) && run.quests.find('echoes')?.done === true;
  }

  static doorWaitsInBook({ quests, story }) {
    return !story.door && ['campfires', 'echoes'].every((id) => quests.finished.includes(id));
  }

  static nightWaits(run) {
    const { quests, story, difficulty, maxDifficulty } = run;
    return difficulty >= maxDifficulty && story.door && !story.night && quests.finished.includes('echoes');
  }

  static guests({ quests }) {
    const { order, special, extra } = NIGHT;
    const helped = quests.friends.filter((id) => !order.includes(id));
    const ranked = [...special.filter((id) => helped.includes(id)), ...helped.filter((id) => !special.includes(id))];
    return [...order, ...ranked.slice(0, extra)];
  }

  static lastFight(run) {
    return run.difficulty >= run.maxDifficulty && !run.story.laidDown && BondSystem.trueEndingReady(run);
  }

  static pointer(run) {
    if (StoryProgress.doorWaitsInBook(run)) return STORY_POINTERS.book;
    if (StoryProgress.nightWaits(run)) return STORY_POINTERS.night;
    return StoryProgress.lastFight(run) ? STORY_POINTERS.last : null;
  }
}
