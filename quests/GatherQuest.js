import { CalloutText } from '../effects/CalloutText.js';
import { ENEMY_TIERS } from '../data/enemies.js';
import { QUESTS, QUEST_VIEW } from '../data/quests.js';
import { QuestKind } from './QuestKind.js';
import { QuestSites } from './QuestSites.js';

export class GatherQuest extends QuestKind {
  begin(quest) {
    quest.site = null;
  }

  needsSite({ stage }) {
    return stage === 1;
  }

  onKill(quest, enemy, world) {
    const { tier, need } = QUESTS[quest.id];
    if (quest.done || enemy.tierId !== tier || quest.count >= need) return;
    quest.count += 1;
    world.effects.add(new CalloutText({ x: enemy.x, y: enemy.y, radius: enemy.radius }, this.system.format(this.text.got, quest, world), QUEST_VIEW.callout));
    world.sound('questPart', { at: enemy });
    if (QUESTS[quest.id].notes) world.showPage(quest.count - 1);
    if (quest.twist && quest.stage === 0 && quest.count === need - 1) this.lure(quest, world);
    this.check(quest);
  }

  lure(quest, world) {
    const { radius } = ENEMY_TIERS.legend;
    this.advance(quest, 1, QuestSites.near(world, world.player, this.settings.twistDistance, radius));
    this.system.announce(quest, this.text.twist, world);
    world.sound('questTwist');
    this.spawn(quest, world);
    this.members(quest, world).forEach((enemy) => this.chase(enemy, world));
  }

  placement(quest) {
    return { ...quest.site };
  }

  cleared(quest) {
    this.advance(quest, 2, null);
    this.check(quest);
  }

  check(quest) {
    if (quest.count >= QUESTS[quest.id].need && quest.stage !== 1) this.finish(quest);
  }
}
