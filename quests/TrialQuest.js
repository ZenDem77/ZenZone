import { STORY_GATE } from '../data/dungeons.js';
import { GateBoard } from '../world/GateBoard.js';
import { QuestKind } from './QuestKind.js';
import { QuestSites } from './QuestSites.js';

export class TrialQuest extends QuestKind {
  needsSite() {
    return false;
  }

  begin(quest, world) {
    quest.site = null;
    this.open(quest, world);
  }

  target(quest, world) {
    return world.game.run.gates.story;
  }

  open(quest, world) {
    const { gates, settings, player } = world.game.run;
    if (gates.story) return;
    const { rank, themes, distance } = STORY_GATE;
    const spot = QuestSites.far(world, this.system.giver(quest, world), distance);
    gates.addStory({ ...spot, rank, theme: themes[0], seed: Math.floor(Math.random() * 2 ** 31), level: GateBoard.levelFor(rank, player.level, settings.levelCap) });
    world.sound('portalOpen');
  }

  update(dt, quest, world) {
    if (!quest.done) this.open(quest, world);
  }

  sweep({ game: { run } }) {
    const { gates, quests } = run;
    if (gates.story && !quests.active.some((quest) => this.system.kindOf(quest) === this && !quest.done)) gates.removeStory();
  }
}
