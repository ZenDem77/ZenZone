import { DUNGEON_RANKS } from '../data/dungeons.js';
import { QUESTS } from '../data/quests.js';
import { QuestKind } from './QuestKind.js';

const RANKS = Object.keys(DUNGEON_RANKS);

export class DungeonQuest extends QuestKind {
  constructor(id, system) {
    super(id, system);
    this.warned = new Set();
  }

  reset() {
    this.warned.clear();
  }

  begin(quest) {
    quest.site = null;
  }

  needsSite({ stage }) {
    return stage > 0;
  }

  target(quest, world) {
    if (quest.stage > 0) return quest.site;
    const wanted = RANKS.indexOf(QUESTS[quest.id].rank);
    const { player } = world;
    const gap = (gate) => Math.hypot(gate.x - player.x, gate.y - player.y);
    return world.game.run.gates.open.filter(({ rank }) => RANKS.indexOf(rank) >= wanted).sort((a, b) => gap(a) - gap(b))[0] ?? null;
  }

  update(dt, quest, world) {
    super.update(dt, quest, world);
    if (quest.done || quest.stage === 0 || this.warned.has(quest.id) || this.members(quest, world).length === 0) return;
    this.warned.add(quest.id);
    this.system.announce(quest, this.text.twist, world);
    world.sound('questTwist');
  }

  cleared(quest) {
    this.finish(quest);
  }
}
