import { ENEMY_TIERS } from '../data/enemies.js';
import { ITEM_TEXT, WHISTLE } from '../data/usableItems.js';
import { QuestSites } from '../quests/QuestSites.js';

export class WhistleSystem {
  constructor() {
    this.reset();
  }

  reset() {
    this.wait = null;
  }

  static caller(world) {
    return world.enemies.find((enemy) => enemy.alive && enemy.called) ?? null;
  }

  busy(world) {
    return this.wait !== null || WhistleSystem.caller(world) !== null;
  }

  blow(world) {
    this.wait = WHISTLE.delay;
    world.sound('whistleCall');
    world.announce(ITEM_TEXT.whistle.called);
  }

  update(dt, world) {
    if (this.wait !== null) {
      const before = this.wait;
      this.wait -= dt;
      const answer = WHISTLE.delay - WHISTLE.answerAt;
      if (before > answer && this.wait <= answer) world.sound('whistleAnswer');
      if (this.wait <= 0) this.arrive(world);
    }
    const legend = WhistleSystem.caller(world);
    if (legend && ['returning', 'idle'].includes(legend.state)) this.dismiss(legend, world);
  }

  arrive(world) {
    this.wait = null;
    const point = QuestSites.near(world, world.player, WHISTLE.distance, ENEMY_TIERS.legend.radius);
    const legend = world.spawner.createRoamingLegend(point);
    legend.roaming = false;
    WhistleSystem.mark(legend);
    legend.state = 'chasing';
    legend.faceToward(world.player);
    world.enemies.push(legend);
    world.effects.ring(point.x, point.y, WHISTLE.arrive.color, WHISTLE.arrive);
    world.camera.shake(WHISTLE.shake);
    world.sound('whistleArrival');
  }

  static mark(legend) {
    legend.called = true;
    legend.hunts = true;
    legend.pursuit = WHISTLE.pursuit;
  }

  dismiss(legend, world) {
    world.enemies = world.enemies.filter((enemy) => enemy !== legend);
    world.effects.ring(legend.x, legend.y, WHISTLE.gone.color, WHISTLE.gone);
    world.announce(ITEM_TEXT.whistle.gone);
  }
}
