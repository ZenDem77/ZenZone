import { NIGHT } from '../data/memories.js';
import { QUESTS, TRUST } from '../data/quests.js';
import { QUEST_TEXT } from '../data/questText.js';
import { FRIENDS } from '../data/song.js';
import { STORY_QUEST_TEXT } from '../data/storyQuest.js';
import { STORY_POINTERS } from '../data/storyText.js';
import { QuestLog } from '../world/QuestLog.js';
import { BondSystem } from './BondSystem.js';

const CHAPTERS = Object.keys(QUESTS).filter((id) => QUESTS[id].story).sort((a, b) => QUESTS[a].story - QUESTS[b].story);

export class StoryProgress {
  static get chapters() {
    return CHAPTERS;
  }

  static petals({ quests }) {
    return CHAPTERS.filter((id) => quests.finished.includes(id)).length;
  }

  static begun({ quests }) {
    return CHAPTERS.some((id) => quests.finished.includes(id) || quests.find(id));
  }

  static step(run) {
    const { quests, story, companion } = run;
    const quest = quests.active.find(({ id }) => QUESTS[id].story);
    if (quest) return { id: quest.id, chapter: CHAPTERS.indexOf(quest.id), quest, at: QUESTS[quest.id].giver };
    const { steps } = STORY_QUEST_TEXT;
    if (story.laidDown) return { id: 'told', chapter: null, text: steps.told.text, at: null };
    if (quests.finished.includes('witness') && companion.found && !companion.named) return { id: 'naming', chapter: null, text: steps.naming.text, at: 'ebba' };
    if (StoryProgress.doorWaitsInBook(run)) return { id: 'door', chapter: null, text: STORY_POINTERS.book, at: 'ysolde' };
    if (StoryProgress.nightWaits(run)) return { id: 'night', chapter: null, text: STORY_POINTERS.night, at: null };
    if (StoryProgress.lastFight(run)) return { id: 'last', chapter: null, text: STORY_POINTERS.last, at: null };
    const id = CHAPTERS.find((chapter) => !quests.finished.includes(chapter));
    return id ? StoryProgress.nextChapter(quests, id) : { id: 'told', chapter: null, text: steps.told.text, at: null };
  }

  static nextChapter(quests, id) {
    const { giver, trust } = QUESTS[id];
    const step = { id, chapter: CHAPTERS.indexOf(id), at: giver };
    const place = QuestLog.place(id);
    if (quests.isOffered(id)) return { ...step, offered: true, text: quests.isFull ? STORY_QUEST_TEXT.full : QUEST_TEXT.page.next };
    const need = TRUST.ranks[trust].at;
    if (quests.trust[place] < need) return { ...step, text: STORY_QUEST_TEXT.trust, values: { count: quests.trust[place], need } };
    return { ...step, text: STORY_QUEST_TEXT.soon };
  }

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
