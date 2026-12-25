import { EnemyActivity } from '../ai/EnemyActivity.js';
import { ENEMY_TIERS } from '../data/enemies.js';
import { QUEST_RULES, QUEST_TYPES, QUEST_VIEW } from '../data/quests.js';
import { QUEST_TEXT } from '../data/questText.js';
import { QuestSites } from './QuestSites.js';

export class QuestKind {
  constructor(id, system) {
    this.id = id;
    this.system = system;
  }

  get settings() {
    return QUEST_TYPES[this.id];
  }

  get text() {
    return QUEST_TEXT[this.id];
  }

  pack(quest) {
    return this.settings.packs[quest.stage] ?? [];
  }

  begin(quest, world, giver) {
    quest.site = QuestSites.far(world, giver);
  }

  needsSite() {
    return true;
  }

  reset() {}

  onKill() {}

  onFallen(quest, index) {
    if (!quest.fallen.includes(index)) quest.fallen.push(index);
  }

  target(quest) {
    return quest.site;
  }

  targets(quest, world) {
    return [this.target(quest, world)];
  }

  distance(quest, { player }) {
    return Math.hypot(quest.site.x - player.x, quest.site.y - player.y);
  }

  members(quest, world) {
    return world.enemies.filter((enemy) => enemy.quest?.id === quest.id && enemy.quest.stage === quest.stage);
  }

  placement(quest, world, index, radius) {
    const { length } = this.pack(quest);
    return QuestSites.near(world, quest.site, QUEST_RULES.packRadius, radius, (index / length) * Math.PI * 2, Math.PI / length);
  }

  outfit(enemy, quest) {
    const facing = Math.atan2(enemy.y - quest.site.y, enemy.x - quest.site.x);
    enemy.activity = new EnemyActivity('guard', facing);
    enemy.angle = facing;
  }

  spawn(quest, world) {
    const present = new Set(this.members(quest, world).map((enemy) => enemy.quest.index));
    this.pack(quest).forEach((tier, index) => {
      if (present.has(index) || quest.fallen.includes(index)) return;
      const level = Math.min(world.spawner.levelCap, Math.max(world.player.level, world.spawner.randomLevel(tier, ENEMY_TIERS[tier])));
      const point = this.placement(quest, world, index, ENEMY_TIERS[tier].radius);
      const enemy = world.spawner.createEnemy(tier, point, level);
      enemy.quest = { id: quest.id, stage: quest.stage, index };
      this.outfit(enemy, quest, index);
      world.enemies.push(enemy);
    });
  }

  chase(enemy, world) {
    enemy.hunts = true;
    enemy.state = 'chasing';
    enemy.faceToward(world.player);
  }

  update(dt, quest, world) {
    const pack = this.pack(quest);
    if (quest.done || pack.length === 0) return;
    if (quest.fallen.length >= pack.length) this.cleared(quest, world);
    else if (this.distance(quest, world) < QUEST_RULES.spawnRange) this.spawn(quest, world);
  }

  advance(quest, stage, site = quest.site) {
    this.system.log.advance(quest, stage, site);
  }

  smoke(point, world) {
    const { smoke } = QUEST_VIEW;
    world.effects.ring(point.x, point.y, smoke.color, smoke);
    world.effects.dodgeBurst(point.x, point.y, smoke.color);
  }

  finish(quest) {
    quest.done = true;
    quest.site = null;
  }
}
