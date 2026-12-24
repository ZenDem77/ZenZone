import { FIRE_SPOTS } from '../data/friends.js';
import { FRIENDS } from '../data/song.js';
import { QuestKind } from './QuestKind.js';

export class FiresQuest extends QuestKind {
  needsSite() {
    return false;
  }

  begin(quest, world) {
    quest.site = null;
    this.count(quest, world);
  }

  static left({ story }) {
    return FRIENDS.filter((id) => !story.fires.includes(id));
  }

  targets(quest, { game }) {
    return FiresQuest.left(game.run).map((fire) => ({ ...FIRE_SPOTS[fire], fire }));
  }

  target(quest, world) {
    const { x, y } = world.player;
    return this.targets(quest, world).reduce((best, spot) => (!best || Math.hypot(spot.x - x, spot.y - y) < Math.hypot(best.x - x, best.y - y) ? spot : best), null);
  }

  count(quest, { game }) {
    quest.count = FRIENDS.length - FiresQuest.left(game.run).length;
    if (quest.count >= FRIENDS.length) this.finish(quest);
  }

  update(dt, quest, world) {
    if (!quest.done) this.count(quest, world);
  }
}
