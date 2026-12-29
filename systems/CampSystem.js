import { ACTIVITIES, CAMP_RULES, CAMP_TYPES } from '../data/camps.js';
import { BAIT } from '../data/usableItems.js';
import { EnemyActivity } from '../ai/EnemyActivity.js';

const CALM = ['idle', 'returning'];

export class CampSystem {
  constructor(spots) {
    this.camps = spots.map((spot) => ({ ...spot, settings: CAMP_TYPES[spot.type] }));
    this.reset();
  }

  reset() {
    this.camps.forEach((camp) => Object.assign(camp, { status: 'held', exp: 0, timer: 0, alarm: null, litAt: 0, noticed: false }));
  }

  static chest(camp) {
    return { x: camp.x + CAMP_RULES.chest.x, y: camp.y + CAMP_RULES.chest.y };
  }

  static members(camp, enemies) {
    return enemies.filter((enemy) => enemy.alive && enemy.camp === camp.id);
  }

  static isOut(enemy, camp) {
    return enemy.strayed && Math.hypot(enemy.x - camp.x, enemy.y - camp.y) > BAIT.campAlarm;
  }

  spawn(camp, spawner) {
    return camp.settings.posts.map(({ x, y, activity, tier, faces }) => {
      const enemy = spawner.createEnemy(tier, { x: camp.x + x, y: camp.y + y });
      const target = faces ?? { x: 0, y: 0 };
      const outward = activity === 'guard' ? Math.PI : 0;
      enemy.camp = camp.id;
      enemy.activity = new EnemyActivity(activity, Math.atan2(target.y - y, target.x - x) + outward);
      enemy.angle = enemy.activity.facing;
      return enemy;
    });
  }

  spawnAll(spawner) {
    this.reset();
    return this.camps.flatMap((camp) => this.spawn(camp, spawner));
  }

  snapshot() {
    return this.camps.map(({ id, status, exp, timer, noticed }) => ({ id, status, exp, timer, noticed }));
  }

  restore(saved, enemies) {
    this.reset();
    for (const camp of this.camps) {
      const data = Array.isArray(saved) ? saved.find((entry) => entry?.id === camp.id) : null;
      const has = CampSystem.members(camp, enemies).length > 0;
      const status = ['held', 'cleared', 'opened'].includes(data?.status) ? data.status : 'opened';
      camp.status = status === 'held' && !has ? 'opened' : status;
      camp.exp = Number.isFinite(data?.exp) ? Math.max(0, data.exp) : 0;
      camp.timer = Number.isFinite(data?.timer) ? Math.max(0, data.timer) : 0;
      camp.noticed = data?.noticed === true;
    }
  }

  onDefeated(enemy) {
    const camp = this.camps.find(({ id }) => id === enemy.camp);
    if (camp) camp.exp += enemy.exp;
  }

  update(dt, world) {
    for (const camp of this.camps) {
      const distance = Math.hypot(world.player.x - camp.x, world.player.y - camp.y);
      if (distance <= CAMP_RULES.discoverRadius) world.onCampFound(camp);
      if (camp.status === 'held') this.updateHeld(dt, camp, world);
      else if (camp.status === 'cleared') this.updateChest(camp, world);
      else this.updateEmpty(dt, camp, distance, world);
    }
  }

  updateHeld(dt, camp, world) {
    const members = CampSystem.members(camp, world.enemies);
    if (members.length === 0) {
      camp.status = 'cleared';
      camp.alarm = null;
      world.onCampCleared(camp, CampSystem.chest(camp));
      return;
    }
    if (members.some((enemy) => enemy.state === 'windup')) camp.noticed = true;
    const awake = members.find((enemy) => !CALM.includes(enemy.state) && !CampSystem.isOut(enemy, camp));
    if (!awake) {
      camp.alarm = null;
      return;
    }
    if (!camp.alarm) this.raiseAlarm(camp, awake, members, world);
    camp.alarm.time += dt;
    for (const enemy of members) {
      const at = camp.alarm.wakeAt.get(enemy);
      if (at === undefined || camp.alarm.time < at) continue;
      camp.alarm.wakeAt.delete(enemy);
      if (enemy.state === 'idle' && world.player.alive && !world.player.unseen?.hides(enemy) && !world.player.dread?.holds(enemy)) enemy.startAlert(world.player, world);
    }
  }

  raiseAlarm(camp, source, members, world) {
    const { baseDelay, speed, sleepExtra } = CAMP_RULES.alarm;
    const wakeAt = new Map(members.filter((enemy) => enemy !== source).map((enemy) => [
      enemy,
      baseDelay + Math.hypot(enemy.x - source.x, enemy.y - source.y) / speed + (enemy.isAsleep ? sleepExtra : 0),
    ]));
    camp.alarm = { time: 0, wakeAt };
    if (camp.type === 'lookout') world.sound('campHorn', { at: camp });
  }

  updateChest(camp, world) {
    const chest = CampSystem.chest(camp);
    const { player } = world;
    if (Math.hypot(player.x - chest.x, player.y - chest.y) > CAMP_RULES.chest.touchRadius + player.radius) return;
    camp.status = 'opened';
    camp.timer = 0;
    const exp = camp.exp * CAMP_RULES.chest.expShare;
    camp.exp = 0;
    world.onChestOpened(camp, chest, exp);
  }

  updateEmpty(dt, camp, distance, world) {
    camp.timer += dt;
    if (camp.timer < CAMP_RULES.refillTime || distance < CAMP_RULES.refillDistance) return;
    Object.assign(camp, { status: 'held', exp: 0, timer: 0, alarm: null, noticed: false });
    world.enemies.push(...this.spawn(camp, world.spawner));
  }

  static activityFrom(data) {
    return Object.hasOwn(ACTIVITIES, data?.id) && Number.isFinite(data.facing) ? new EnemyActivity(data.id, data.facing) : null;
  }
}
