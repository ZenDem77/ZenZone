import { QUEST_RULES } from '../data/quests.js';
import { STORY_QUEST_TEXT } from '../data/storyQuest.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { QuestText } from './QuestText.js';

const FRESH = { stage: 0, count: 0, fallen: [] };

export class StoryText {
  static words({ id }) {
    return STORY_QUEST_TEXT.chapters[id] ?? STORY_QUEST_TEXT.steps[id];
  }

  static title(step, simple) {
    return TutorialText.pick(StoryText.words(step).title, simple);
  }

  static line(step, simple) {
    return TutorialText.pick(StoryText.words(step).line, simple);
  }

  static label({ id, chapter }, simple) {
    if (chapter === null) return TutorialText.pick(STORY_QUEST_TEXT.after, simple);
    const label = TutorialText.pick(STORY_QUEST_TEXT.chapter, simple, { number: chapter + 1 });
    return QuestText.format(STORY_QUEST_TEXT.from, { id, ...FRESH }, simple, { label });
  }

  static goal({ id, chapter, quest, text, values = {} }, simple) {
    if (quest) return QuestText.goal(quest, simple);
    if (chapter === null) return TutorialText.pick(text, simple, TutorialText.values());
    return QuestText.format(text, { id, ...FRESH }, simple, { maxQuests: QUEST_RULES.maxActive, ...values });
  }
}
