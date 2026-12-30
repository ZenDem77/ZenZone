import { DUNGEON_RANKS } from '../data/dungeons.js';
import { QUESTS, QUEST_RULES, QUEST_TYPES, TRUST } from '../data/quests.js';
import { RESIDENTS } from '../data/residents.js';
import { SETTLEMENTS } from '../data/settlements.js';

const isWhole = (value, min = 0, max = Infinity) => Number.isInteger(value) && value >= min && value <= max;
const isObject = (value) => Boolean(value) && typeof value === 'object';

export class QuestLog {
  constructor(data = null) {
    const active = (Array.isArray(data?.active) ? data.active : []).filter((quest) => Object.hasOwn(QUESTS, quest?.id));
    const once = active.filter((quest, index) => active.findIndex(({ id }) => id === quest.id) === index);
    this.active = once.slice(0, QUEST_RULES.maxActive).map(QuestLog.clean);
    this.level = Infinity;
    this.tracked = this.find(data?.tracked) ? data.tracked : this.active[0]?.id ?? null;
    this.trust = Object.fromEntries(Object.keys(SETTLEMENTS).map((place) => [place, isWhole(data?.trust?.[place]) ? data.trust[place] : 0]));
    this.rests = Object.fromEntries(Object.entries(isObject(data?.rests) ? data.rests : {}).filter(([id, left]) => Object.hasOwn(QUESTS, id) && Number.isFinite(left) && left > 0));
    this.finished = (Array.isArray(data?.finished) ? data.finished : []).filter((id) => QUESTS[id]?.once);
    this.helped = (Array.isArray(data?.helped) ? data.helped : []).filter((id) => RESIDENTS.some((resident) => resident.id === id));
    this.talks = Object.fromEntries(Object.entries(isObject(data?.talks) ? data.talks : {}).filter(([, count]) => isWhole(count, 1)));
    this.tally = Object.fromEntries(Object.keys(QUEST_TYPES).map((type) => [type, isWhole(data?.tally?.[type]) ? data.tally[type] : 0]));
  }

  static clean({ id, twist, stage, count, fallen, site, done, told }) {
    const { packs } = QUEST_TYPES[QUESTS[id].type];
    const hasSite = Number.isFinite(site?.x) && Number.isFinite(site?.y);
    return {
      id,
      twist: twist === true,
      stage: isWhole(stage, 0, packs.length) ? stage : 0,
      count: isWhole(count) ? count : 0,
      fallen: (Array.isArray(fallen) ? fallen : []).filter((index) => isWhole(index)),
      site: hasSite ? { x: site.x, y: site.y } : null,
      done: done === true,
      told: told === true,
    };
  }

  static place(id) {
    return RESIDENTS.find((resident) => resident.id === QUESTS[id].giver).home;
  }

  find(id) {
    return this.active.find((quest) => quest.id === id) ?? null;
  }

  rank(place) {
    return TRUST.ranks.findLastIndex(({ at }) => this.trust[place] >= at);
  }

  get isFull() {
    return this.active.length >= QUEST_RULES.maxActive;
  }

  get completed() {
    return Object.values(this.tally).reduce((sum, count) => sum + count, 0);
  }

  get friends() {
    const trusted = RESIDENTS.filter(({ id, home }) => this.rank(home) > 0 && Object.values(QUESTS).some(({ giver }) => giver === id)).map(({ id }) => id);
    return [...new Set([...this.helped, ...Object.keys(this.rests).map((id) => QUESTS[id].giver), ...(this.helped.length ? [] : trusted)])];
  }

  isOffered(id) {
    const { trust, after, talks = 0, giver, from = 1 } = QUESTS[id];
    if (this.level < from) return false;
    if (this.find(id) || this.rests[id] || this.finished.includes(id)) return false;
    if (after && !this.finished.includes(after)) return false;
    return (this.talks[giver] ?? 0) >= talks && this.rank(QuestLog.place(id)) >= trust;
  }

  countTalk(giver) {
    this.talks[giver] = (this.talks[giver] ?? 0) + 1;
  }

  get nextStory() {
    return this.finished.length > 0 ? Object.keys(QUESTS).find((id) => QUESTS[id].story > 1 && this.isOffered(id)) ?? null : null;
  }

  offerFrom(giver) {
    return Object.keys(QUESTS).find((id) => QUESTS[id].giver === giver && this.isOffered(id)) ?? null;
  }

  activeFrom(giver) {
    return this.active.find(({ id }) => QUESTS[id].giver === giver) ?? null;
  }

  asking(place) {
    return Object.keys(QUESTS).filter((id) => QuestLog.place(id) === place && !QUESTS[id].hidden && this.isOffered(id)).length;
  }

  accept(id, twist) {
    const quest = QuestLog.clean({ id, twist });
    this.active.push(quest);
    this.tracked = id;
    return quest;
  }

  advance(quest, stage, site = quest.site) {
    Object.assign(quest, { stage, site, fallen: [] });
  }

  remove(id) {
    this.active = this.active.filter((quest) => quest.id !== id);
    if (this.tracked === id) this.tracked = this.active[0]?.id ?? null;
  }

  abandon(id) {
    this.remove(id);
    this.rests[id] = QUEST_RULES.abandonRest;
  }

  finish(id) {
    const { twist } = this.find(id);
    const { type, points, giver } = QUESTS[id];
    const place = QuestLog.place(id);
    const before = this.rank(place);
    this.remove(id);
    if (QUESTS[id].once) this.finished.push(id);
    else this.rests[id] = QUEST_RULES.rest;
    if (!this.helped.includes(giver)) this.helped.push(giver);
    this.tally[type] += 1;
    this.trust[place] += points + (twist ? 1 : 0);
    return { place, rankedUp: this.rank(place) > before };
  }

  gateBeaten({ rank, x, y, story = false }) {
    const ranks = Object.keys(DUNGEON_RANKS);
    if (story) this.active.filter(({ id }) => QUESTS[id].type === 'trial').forEach((quest) => { quest.done = true; });
    for (const quest of this.active) {
      const wanted = QUESTS[quest.id].rank;
      if (!wanted || quest.done || quest.stage > 0 || ranks.indexOf(rank) < ranks.indexOf(wanted)) continue;
      if (quest.twist) this.advance(quest, 1, { x, y });
      else quest.done = true;
    }
  }

  tick(dt) {
    for (const id of Object.keys(this.rests)) {
      this.rests[id] -= dt;
      if (this.rests[id] <= 0) delete this.rests[id];
    }
  }

  serialize() {
    return {
      active: this.active.map(QuestLog.clean),
      tracked: this.tracked,
      trust: { ...this.trust },
      rests: { ...this.rests },
      tally: { ...this.tally },
      finished: [...this.finished],
      helped: [...this.helped],
      talks: { ...this.talks },
    };
  }
}
