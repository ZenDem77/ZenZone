import { QUEST_RULES } from '../data/quests.js';
import { QuestKind } from './QuestKind.js';
import { QuestSites } from './QuestSites.js';

export class HuntQuest extends QuestKind {
  pack(quest) {
    return quest.stage === 1 && quest.twist ? this.settings.twistPack : super.pack(quest);
  }

  prey(quest, world) {
    return this.members(quest, world).find((enemy) => enemy.quest.index === 0 && enemy.alive) ?? null;
  }

  outfit(enemy, quest, index) {
    super.outfit(enemy, quest);
    if (index === 0 && quest.stage === 1) enemy.hp = enemy.maxHp * this.settings.returnHp;
  }

  onFallen(quest, index) {
    super.onFallen(quest, index);
    if (index === 0) this.finish(quest);
  }

  update(dt, quest, world) {
    super.update(dt, quest, world);
    if (quest.done || quest.stage > 0) return;
    const prey = this.prey(quest, world);
    if (prey && prey.hp <= prey.maxHp * this.settings.fleeBelow) this.flee(quest, prey, world);
  }

  flee(quest, prey, world) {
    world.enemies = world.enemies.filter((enemy) => enemy !== prey);
    this.smoke(prey, world);
    world.sound('questFlee', { at: prey });
    this.advance(quest, 1, QuestSites.far(world, prey, QUEST_RULES.site.hop));
    this.system.announce(quest, quest.twist ? this.text.twist : this.text.fled, world);
    world.game.saveRun();
  }
}
