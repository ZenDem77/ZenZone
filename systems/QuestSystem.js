import { ENEMY_TIERS } from '../data/enemies.js';
import { TOTEM, UPGRADE_CRYSTAL } from '../data/items.js';
import { QUESTS, QUEST_RULES, QUEST_TYPES, QUEST_VIEW, TRUST } from '../data/quests.js';
import { QUEST_STORIES, QUEST_TEXT } from '../data/questText.js';
import { QuestGifts } from './QuestGifts.js';
import { CAMP_RULES } from '../data/camps.js';
import { ItemDrop } from '../entities/ItemDrop.js';
import { DefendQuest } from '../quests/DefendQuest.js';
import { EscortQuest } from '../quests/EscortQuest.js';
import { FiresQuest } from '../quests/FiresQuest.js';
import { DungeonQuest } from '../quests/DungeonQuest.js';
import { GatherQuest } from '../quests/GatherQuest.js';
import { HuntQuest } from '../quests/HuntQuest.js';
import { QuestText } from '../quests/QuestText.js';
import { FountainRace } from '../quests/FountainRace.js';
import { StillWater } from '../quests/StillWater.js';
import { TrialQuest } from '../quests/TrialQuest.js';
import { StoryProgress } from './StoryProgress.js';
import { StoryText } from '../quests/StoryText.js';
import { STORY_TALKS } from '../data/storyText.js';
import { FEATS } from '../data/titles.js';
import { RescueQuest } from '../quests/RescueQuest.js';

const KINDS = { hunt: HuntQuest, gather: GatherQuest, rescue: RescueQuest, escort: EscortQuest, fires: FiresQuest, dungeon: DungeonQuest, defend: DefendQuest, trial: TrialQuest };

export class QuestSystem {
  constructor(run) {
    this.run = run;
    this.kinds = Object.fromEntries(Object.entries(KINDS).map(([id, Kind]) => [id, new Kind(id, this)]));
    this.feats = { laps: new FountainRace(), still: new StillWater() };
  }

  get log() {
    return this.run.quests;
  }

  kindOf({ id }) {
    return this.kinds[QUESTS[id].type];
  }

  reset() {
    Object.values(this.kinds).forEach((kind) => kind.reset());
  }

  format(entry, quest, world, extra) {
    return QuestText.format(entry, quest, world.game.tutorialProgress.simpleMode, extra);
  }

  announce(quest, entry, world, extra = {}) {
    world.areaNotice.show(this.format(entry, quest, world, extra));
  }

  exp(quest, world) {
    return QuestSystem.expFor(quest, world.game.run);
  }

  static expFor(quest, run) {
    const { player, settings, quests } = run;
    const { exp, expPerLevel } = ENEMY_TIERS.legend;
    const legend = exp * settings.expMultiplier * (1 + expPerLevel * (player.level - 1));
    const { bonus } = TRUST.ranks[quests.rank(QuestText.home(quest))];
    const { type, story } = QUESTS[quest.id];
    const { exp: share } = QUEST_RULES;
    return Math.round(QUEST_TYPES[type].worth * (story ? share.story : share.other) * legend * (1 + bonus) * (quest.twist && quest.done ? QUEST_RULES.twistBonus : 1) * (1 + run.titles.total('questExp')));
  }

  conversation(resident, world) {
    const active = this.log.activeFrom(resident.id);
    if (active?.done && STORY_TALKS[active.id]) return { scene: this.storyReturn(active.id), finish: active.id };
    if (active?.done) return { pages: [QUEST_STORIES[active.id].done], finish: active.id };
    if (active) return { pages: [QUEST_TEXT.waiting], values: { goal: QuestText.goal(active, world.game.tutorialProgress.simpleMode) } };
    const id = this.log.offerFrom(resident.id);
    if (!id) return null;
    if (this.log.isFull) return { pages: [QUEST_TEXT.full], values: { maxQuests: QUEST_RULES.maxActive } };
    if (STORY_TALKS[id]) return { scene: STORY_TALKS[id].offer, offer: id };
    return { pages: [QUEST_STORIES[id].offer], offer: id };
  }

  storyReturn(id) {
    const { done, early } = STORY_TALKS[id];
    if (id === 'campfires' && this.log.finished.includes('echoes')) return STORY_TALKS.book;
    return id === 'echoes' && !this.run.story.door ? early : done;
  }

  offerNote(id, simple) {
    const quest = { id, stage: 0, count: 0, fallen: [], twist: false };
    return QuestText.reward(quest, QuestSystem.expFor(quest, this.run), simple);
  }

  accept(id, resident, world) {
    const { twist, once } = QUESTS[id];
    const quest = this.log.accept(id, twist ?? (!once && Math.random() < QUEST_RULES.twistChance));
    this.kindOf(quest).begin(quest, world, resident);
    if (QUESTS[id].story) world.openChapter(quest);
    else {
      this.announce(quest, QUEST_TEXT.accepted, world, { goal: QuestText.goal(quest, world.game.tutorialProgress.simpleMode) });
      world.sound('questAccept');
    }
    world.game.saveRun();
  }

  finish(id, resident, world) {
    const quest = this.log.find(id);
    const { ring } = QUEST_VIEW;
    const { crystals = 0, totem = false } = QUESTS[id];
    world.drops.scatter(this.exp(quest, world), resident, this.run.difficulty, CAMP_RULES.chest.maxPieces);
    for (let index = 0; index < crystals; index++) world.drops.add(new ItemDrop(UPGRADE_CRYSTAL, resident.x, resident.y));
    QuestGifts.drop(id, resident, world);
    if (totem) world.drops.add(new ItemDrop(TOTEM, resident.x, resident.y));
    world.effects.ring(resident.x, resident.y, ring.color, ring);
    const { place, rankedUp } = this.log.finish(id);
    const rank = this.log.rank(place);
    const extra = { trust: QuestText.trustName(rank, world.game.tutorialProgress.simpleMode), bonusPct: Math.round(TRUST.ranks[rank].bonus * 100) };
    this.announce(quest, rankedUp ? QUEST_TEXT.rankUp : QUEST_TEXT.paid, world, extra);
    world.sound('questDone');
    world.strengthenBond('quest');
    if (QUESTS[id].title) world.awardTitle(QUESTS[id].title);
    world.game.saveRun();
  }

  onKill(enemy, world) {
    this.log.active.forEach((quest) => this.kindOf(quest).onKill(quest, enemy, world));
  }

  onFallen({ quest: tag }) {
    const quest = this.log.find(tag.id);
    if (quest && !quest.done && quest.stage === tag.stage) this.kindOf(quest).onFallen(quest, tag.index);
  }

  giver({ id }, world) {
    return world.settlements.residents.find((resident) => resident.id === QUESTS[id].giver);
  }

  restart(quest, world) {
    this.log.advance(quest, 0, null);
    this.kindOf(quest).begin(quest, world, this.giver(quest, world));
  }

  belongs({ quest: tag }) {
    return !tag || this.log.find(tag.id)?.stage === tag.stage;
  }

  update(dt, world) {
    this.log.tick(dt);
    this.log.level = world.player.level;
    if (world.enemies.some((enemy) => !this.belongs(enemy))) world.enemies = world.enemies.filter((enemy) => this.belongs(enemy));
    this.kinds.rescue.tickFreed(dt);
    this.kinds.escort.tick(dt);
    this.kinds.trial.sweep(world);
    Object.entries(this.feats).filter(([feat]) => !this.run.titles.has(FEATS[feat].title)).forEach(([, feat]) => feat.update(dt, world));
    for (const quest of this.log.active) {
      if (!quest.done && !quest.site && this.kindOf(quest).needsSite(quest)) this.restart(quest, world);
      this.kindOf(quest).update(dt, quest, world);
      if (!quest.done || quest.told) continue;
      quest.told = true;
      this.announce(quest, QUEST_TEXT.ready, world);
      world.sound('questReady');
      world.game.saveRun();
    }
  }

  target(quest, world) {
    if (!quest.done) return this.kindOf(quest).target(quest, world);
    return this.giver(quest, world);
  }

  markers(world) {
    const spots = this.log.active.flatMap((quest) => (quest.done ? [this.giver(quest, world)] : this.kindOf(quest).targets(quest, world)).map((at) => ({ quest, at }))).filter(({ at }) => at);
    const petals = StoryProgress.petals(this.run);
    const marks = spots.map(({ quest, at }) => {
      const beside = at.rank ? QUEST_VIEW.gateOffset : 0;
      return {
        type: 'quest',
        id: at.fire ? `${quest.id}-${at.fire}` : quest.id,
        x: at.x + beside,
        y: at.y - beside,
        ready: quest.done,
        tracked: this.log.tracked === quest.id,
        quest,
        story: Boolean(QUESTS[quest.id].story),
        petals,
      };
    });
    return [...marks, ...this.storyMarkers(world, petals)];
  }

  storyMarkers(world, petals) {
    const step = StoryProgress.step(this.run);
    const resident = step.quest ? null : world.settlements.residents.find(({ id }) => id === step.at);
    if (!resident) return [];
    const { simpleMode } = world.game.tutorialProgress;
    const note = {
      get name() { return StoryText.title(step, simpleMode); },
      get label() { return StoryText.label(step, simpleMode); },
      get text() { return StoryText.goal(step, simpleMode); },
    };
    return [{ type: 'quest', id: 'story', x: resident.x, y: resident.y, ready: false, tracked: this.log.tracked === null, story: true, petals, note }];
  }

  storyMark(resident) {
    const active = this.log.activeFrom(resident.id);
    if (active && QUESTS[active.id].story) return active.done ? 'ready' : 'waiting';
    const step = StoryProgress.step(this.run);
    if (step.at !== resident.id || step.quest) return null;
    if (step.chapter === null) return 'ready';
    if (active) return null;
    if (step.offered) return 'offer';
    return this.markFor(resident) ? null : 'waiting';
  }

  markFor(resident) {
    const active = this.log.activeFrom(resident.id);
    if (active) return active.done ? 'ready' : 'waiting';
    const offer = this.log.offerFrom(resident.id);
    if (!offer || QUESTS[offer].hidden) return null;
    return QUESTS[offer].story ? 'story' : 'offer';
  }
}
