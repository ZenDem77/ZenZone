import { QUEST_RULES, QUEST_VIEW } from '../data/quests.js';
import { QuestKind } from './QuestKind.js';
import { QuestSites } from './QuestSites.js';

const AMBUSH = 2;

export class RescueQuest extends QuestKind {
  constructor(id, system) {
    super(id, system);
    this.freed = [];
  }

  reset() {
    this.freed = [];
  }

  isOpen(quest) {
    return !quest.done && this.pack(quest).length === 0;
  }

  placement(quest, world, index, radius) {
    if (quest.stage !== AMBUSH) return super.placement(quest, world, index, radius);
    const { length } = this.pack(quest);
    return QuestSites.near(world, quest.site, QUEST_RULES.ambushRadius, radius, (index / length) * Math.PI * 2, Math.PI / length);
  }

  cleared(quest, world) {
    this.advance(quest, quest.stage + 1);
    world.sound('campCleared');
    world.game.saveRun();
  }

  update(dt, quest, world) {
    super.update(dt, quest, world);
    if (!this.isOpen(quest) || this.distance(quest, world) > QUEST_RULES.touch) return;
    if (quest.twist && quest.stage < AMBUSH) this.spring(quest, world);
    else this.free(quest, world);
  }

  spring(quest, world) {
    this.advance(quest, AMBUSH);
    this.system.announce(quest, this.text.twist, world);
    world.sound('questTwist');
    this.spawn(quest, world);
    for (const enemy of this.members(quest, world)) {
      this.smoke(enemy, world);
      this.chase(enemy, world);
    }
  }

  free(quest, world) {
    const { ring } = QUEST_VIEW;
    this.freed.push({ ...quest.site, age: 0 });
    world.effects.ring(quest.site.x, quest.site.y, ring.color, ring);
    this.finish(quest);
  }

  tickFreed(dt) {
    this.freed.forEach((captive) => { captive.age += dt; });
    this.freed = this.freed.filter(({ age }) => age < QUEST_VIEW.freed);
  }
}
