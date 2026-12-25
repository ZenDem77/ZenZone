import { QUESTS, QUEST_RULES } from '../data/quests.js';
import { QuestLog } from '../world/QuestLog.js';
import { QuestKind } from './QuestKind.js';
import { QuestSites } from './QuestSites.js';

const SIDES = { north: [0, -1], south: [0, 1], west: [-1, 0], east: [1, 0] };

export class DefendQuest extends QuestKind {
  constructor(id, system) {
    super(id, system);
    this.banners = new Map();
  }

  reset() {
    this.banners.clear();
    this.system.log.active.filter((quest) => this.system.kindOf(quest) === this && quest.stage > 0).forEach((quest) => this.advance(quest, 0));
  }

  banner(quest) {
    if (!this.banners.has(quest.id)) this.banners.set(quest.id, { hp: 1, wait: 0, ring: 0 });
    return this.banners.get(quest.id);
  }

  begin(quest, world) {
    const place = world.settlements.settlements.find(({ id }) => id === QuestLog.place(quest.id));
    const [dx, dy] = SIDES[QUESTS[quest.id].gate];
    const { outside, step, tries } = this.settings.banner;
    const spots = Array.from({ length: tries }, (_, index) => outside + index * step)
      .map((reach) => ({ x: place.x + dx * (place.halfWidth + reach), y: place.y + dy * (place.halfHeight + reach) }));
    quest.site = spots.find((spot) => QuestSites.isClear(world, spot)) ?? spots[0];
  }

  waves(quest) {
    return this.settings.waves + (quest.twist ? 1 : 0);
  }

  approach(quest) {
    const [dx, dy] = SIDES[QUESTS[quest.id].gate];
    return Math.atan2(dy, dx) + (quest.stage > this.settings.waves ? Math.PI / 2 : 0);
  }

  placement(quest, world, index, radius) {
    const { startDistance, spread } = this.settings;
    return QuestSites.near(world, quest.site, startDistance, radius, this.approach(quest), spread);
  }

  outfit(enemy, quest) {
    enemy.home = { ...quest.site };
    enemy.hunts = true;
    enemy.state = 'returning';
  }

  update(dt, quest, world) {
    if (quest.done) return;
    const banner = this.banner(quest);
    if (quest.stage === 0) {
      this.await(dt, quest, banner, world);
      return;
    }
    if (this.distance(quest, world) > this.settings.quitDistance) {
      this.fail(quest, this.text.quit, world);
      return;
    }
    this.drain(dt, quest, banner, world);
    if (banner.hp <= 0) this.fail(quest, this.text.failed, world);
    else super.update(dt, quest, world);
  }

  await(dt, quest, banner, world) {
    banner.wait = Math.max(0, banner.wait - dt);
    if (banner.wait > 0 || this.distance(quest, world) > QUEST_RULES.touch) {
      banner.ring = 0;
      return;
    }
    banner.ring += dt;
    if (banner.ring < this.settings.ringTime) return;
    Object.assign(banner, { hp: 1, ring: 0 });
    this.advance(quest, 1);
    this.system.announce(quest, this.text.start, world);
    world.sound('questTwist');
  }

  drain(dt, quest, banner, world) {
    const { reach, perSecond, states } = this.settings.drain;
    const { x, y } = quest.site;
    const attackers = this.members(quest, world).filter((enemy) => enemy.alive && states.includes(enemy.state) && Math.hypot(enemy.x - x, enemy.y - y) < reach);
    banner.hp = Math.max(0, banner.hp - attackers.length * perSecond * dt);
  }

  cleared(quest, world) {
    if (quest.stage >= this.waves(quest)) {
      this.finish(quest);
      return;
    }
    this.advance(quest, quest.stage + 1);
    this.system.announce(quest, quest.stage > this.settings.waves ? this.text.twist : this.text.next, world);
    world.sound('questTwist');
  }

  fail(quest, entry, world) {
    world.enemies = world.enemies.filter((enemy) => enemy.quest?.id !== quest.id);
    this.advance(quest, 0);
    Object.assign(this.banner(quest), { hp: 1, ring: 0, wait: this.settings.failWait });
    this.system.announce(quest, entry, world);
    world.sound('questFlee');
  }
}
