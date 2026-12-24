import { ENEMY_TIERS } from '../data/enemies.js';
import { QUESTS, QUEST_RULES, QUEST_TYPES, TRUST } from '../data/quests.js';
import { QUEST_STORIES, QUEST_TEXT } from '../data/questText.js';
import { getItem } from '../data/items.js';
import { ITEM_DROPS } from '../data/usableItems.js';
import { RESIDENTS } from '../data/residents.js';
import { SETTLEMENTS } from '../data/settlements.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { QuestLog } from '../world/QuestLog.js';

export class QuestText {
  static home({ id }) {
    return QuestLog.place(id);
  }

  static values(quest, simple) {
    const { giver, need, rank, tier } = QUESTS[quest.id];
    const story = QUEST_STORIES[quest.id];
    const pick = (entry) => TutorialText.pick(entry, simple);
    const pack = QUEST_TYPES[QUESTS[quest.id].type].packs[quest.stage] ?? [];
    return {
      ...TutorialText.values(),
      quest: pick(story.name),
      giver: RESIDENTS.find(({ id }) => id === giver).name,
      place: SETTLEMENTS[QuestLog.place(quest.id)].name,
      prey: pick(story.prey),
      part: pick(story.part),
      captive: pick(story.captive),
      tier: ENEMY_TIERS[tier]?.name ?? '',
      count: Math.min(quest.count, need ?? 0),
      need,
      rank,
      wave: quest.stage,
      left: Math.max(0, pack.length - quest.fallen.length),
    };
  }

  static format(entry, quest, simple, extra = {}) {
    return TutorialText.pick(entry, simple, { ...QuestText.values(quest, simple), ...extra });
  }

  static goalEntry({ id, stage, done, twist }) {
    if (done) return QUEST_TEXT.back;
    const { type } = QUESTS[id];
    const text = QUEST_TEXT[type];
    if (stage === 0) return text.goal;
    if (type === 'hunt') return text.chase;
    if (type === 'gather') return stage === 1 ? text.stalked : text.goal;
    if (type === 'rescue') return stage === 2 && twist ? text.trapped : text.open;
    if (type === 'escort') return stage === 1 ? text.open : text.walk;
    if (type === 'dungeon') return text.leaked;
    return text.wave;
  }

  static goal(quest, simple) {
    return QuestText.format(QuestText.goalEntry(quest), quest, simple);
  }

  static reward(quest, exp, simple) {
    const { crystals, points, title, totem, type } = QUESTS[quest.id];
    const gift = getItem(ITEM_DROPS.quests[type]);
    const pay = QuestText.format(crystals ? QUEST_TEXT.rewardCrystal : QUEST_TEXT.reward, quest, simple, { exp: exp.toLocaleString('en-US'), crystals, points });
    const extras = [gift && QUEST_TEXT.rewardItem, totem && QUEST_TEXT.rewardTotem, title && QUEST_TEXT.rewardTitle].filter(Boolean);
    return pay + extras.map((entry) => TutorialText.pick(entry, simple, { itemName: gift?.name })).join('');
  }

  static trustName(rank, simple) {
    return TutorialText.pick(TRUST.ranks[rank].name, simple);
  }

  static page(entry, simple, extra = {}) {
    return TutorialText.pick(entry, simple, { ...TutorialText.values(), maxQuests: QUEST_RULES.maxActive, ...extra });
  }
}
