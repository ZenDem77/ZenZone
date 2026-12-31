import { getItem } from '../data/items.js';
import { ElementSystem } from './ElementSystem.js';
import { WoundSystem } from './WoundSystem.js';
import { CampSystem } from './CampSystem.js';
import { WhistleSystem } from './WhistleSystem.js';
import { ItemDrop } from '../entities/ItemDrop.js';
import { CONFIG } from '../data/config.js';

const CALM_STATES = ['idle', 'returning'];
const BUFF_SOURCES = ['passive', 'pathSkill', 'ultimate'];


export class SnapshotSystem {
  static remaining(value, clock) {
    return Number.isFinite(value) ? Math.max(0, value - clock) : 0;
  }

  static isNumber(value) {
    return typeof value === 'number' && Number.isFinite(value);
  }

  static place(value) {
    return Object.fromEntries(Object.entries(value ?? {}).filter(([, amount]) => SnapshotSystem.isNumber(amount)));
  }

  static capturePlayer(player, clock, position = player) {
    return {
      x: position.x,
      y: position.y,
      hp: player.hp,
      dashCharges: player.dashCharges,
      dashCooldown: player.dashCooldownEndsAt === null ? null : SnapshotSystem.remaining(player.dashCooldownEndsAt, clock),
      attackCooldown: SnapshotSystem.remaining(player.nextAttackAt, clock),
      heavyCooldown: SnapshotSystem.remaining(player.heavy.cooldownEndsAt, clock),
      healCooldown: SnapshotSystem.remaining(player.healSkill.readyAt, clock),
      skillCooldown: player.pathSkill ? SnapshotSystem.remaining(player.pathSkill.readyAt, clock) : 0,
      ultimateCooldown: player.ultimate ? SnapshotSystem.remaining(player.ultimate.readyAt, clock) : 0,
      ultimateCharge: player.ultimate?.charge ?? 0,
      buffs: Object.fromEntries(BUFF_SOURCES.map((source) => [source, player[source]?.saveBuff(clock) ?? null])),
      ...(player.beasts ? { beasts: player.beasts.save(clock) } : {}),
      ...(player.moon ? { moon: player.moon.points } : {}),
      ...(player.saveOwn ? { own: player.saveOwn(clock) } : {}),
      totemRest: SnapshotSystem.remaining(player.totem?.readyAt, clock),
      healLeft: SnapshotSystem.remaining(player.healSkill.endsAt, clock),
      sinceCombat: Number.isFinite(player.lastCombatAt) ? clock - player.lastCombatAt : null,
    };
  }

  static restorePlayer(player, data, clock) {
    const number = (value) => (SnapshotSystem.isNumber(value) ? Math.max(0, value) : 0);
    player.x = data.x;
    player.y = data.y;
    player.hp = Math.min(player.maxHp, Math.max(1, number(data.hp)));
    player.dashCharges = Math.min(CONFIG.dash.charges, Math.floor(number(data.dashCharges)));
    player.dashCooldownEndsAt = SnapshotSystem.isNumber(data.dashCooldown) ? clock + number(data.dashCooldown) : null;
    if (player.dashCooldownEndsAt === null && player.dashCharges < CONFIG.dash.charges) player.dashCooldownEndsAt = clock;
    player.nextAttackAt = clock + number(data.attackCooldown);
    player.heavy.cooldownEndsAt = clock + number(data.heavyCooldown);
    player.healSkill.readyAt = clock + number(data.healCooldown);
    if (player.pathSkill) player.pathSkill.readyAt = clock + number(data.skillCooldown);
    player.ultimate?.resume({ charge: Math.min(1, number(data.ultimateCharge)), readyAt: clock + number(data.ultimateCooldown) });
    for (const source of BUFF_SOURCES) {
      const buff = data.buffs?.[source];
      if (buff) player[source]?.restoreBuff({ left: number(buff.left), shield: number(buff.shield), stacks: number(buff.stacks), spent: buff.spent === true, place: SnapshotSystem.place(buff.place) }, clock);
    }
    player.beasts?.restore(data.beasts, clock);
    player.moon?.set(number(data.moon));
    player.restoreOwn?.(data.own, clock);
    if (player.totem) player.totem.readyAt = clock + number(data.totemRest);
    player.healSkill.endsAt = clock + number(data.healLeft);
    player.lastCombatAt = SnapshotSystem.isNumber(data.sinceCombat) ? clock - number(data.sinceCombat) : -Infinity;
  }

  static captureEnemy(enemy) {
    return {
      tierId: enemy.tierId,
      level: enemy.level,
      x: enemy.x,
      y: enemy.y,
      home: { x: enemy.home.x, y: enemy.home.y },
      hp: enemy.hp,
      roaming: Boolean(enemy.roaming),
      ...(enemy.called ? { called: true } : {}),
      ...(enemy.eased ? { eased: true } : {}),
      aggro: !CALM_STATES.includes(enemy.state),
      ...ElementSystem.save(enemy),
      ...(WoundSystem.isOpen(enemy) ? { wound: WoundSystem.save(enemy) } : {}),
      ...(enemy.camp ? { camp: enemy.camp } : {}),
      ...(enemy.strayed ? { strayed: true } : {}),
      ...SnapshotSystem.captureActivity(enemy.meal ? enemy.meal.before : enemy.activity),
    };
  }

  static captureActivity(activity) {
    return activity ? { activity: { id: activity.id, facing: activity.facing } } : {};
  }

  static restoreEnemy(enemy, data) {
    enemy.home = { x: data.home.x, y: data.home.y };
    enemy.hp = Math.min(enemy.maxHp, Math.max(1, data.hp));
    enemy.roaming = data.roaming === true;
    if (data.called === true) WhistleSystem.mark(enemy);
    enemy.camp = typeof data.camp === 'string' ? data.camp : null;
    enemy.activity = CampSystem.activityFrom(data.activity);
    enemy.strayed = data.strayed === true;
    enemy.state = data.aggro === true ? 'chasing' : enemy.strayed ? 'returning' : 'idle';
    ElementSystem.load(enemy, data.element);
    WoundSystem.load(enemy, data.wound);
    return enemy;
  }

  static isEnemyData(data) {
    const { isNumber } = SnapshotSystem;
    return Boolean(data) && Number.isInteger(data.level) && data.level >= 1
      && isNumber(data.x) && isNumber(data.y) && isNumber(data.hp) && data.hp > 0
      && isNumber(data.home?.x) && isNumber(data.home?.y);
  }

  static captureDrop(drop) {
    const landing = drop.popping ? drop.to : drop;
    return { itemId: drop.item.id, count: drop.count, x: landing.x, y: landing.y, age: Math.max(drop.age, CONFIG.itemDrops.popDuration) };
  }

  static restoreDrop(data) {
    const item = getItem(data?.itemId);
    const { isNumber } = SnapshotSystem;
    if (!item || !Number.isInteger(data.count) || data.count < 1 || !isNumber(data.x) || !isNumber(data.y) || !isNumber(data.age)) return null;
    const drop = new ItemDrop(item, data.x, data.y, data.count);
    drop.from = { x: data.x, y: data.y };
    drop.to = { x: data.x, y: data.y };
    drop.age = data.age;
    return drop.alive ? drop : null;
  }

  static isPendingData(entry) {
    return Boolean(entry) && typeof entry.tierId === 'string' && SnapshotSystem.isNumber(entry.remaining);
  }

  static capturePending({ tierId, roaming, remaining, fixedPosition }) {
    const { isNumber } = SnapshotSystem;
    const placed = isNumber(fixedPosition?.x) && isNumber(fixedPosition?.y);
    return {
      tierId,
      roaming: roaming === true,
      remaining: Math.max(0, remaining),
      fixedPosition: placed ? { x: fixedPosition.x, y: fixedPosition.y } : null,
    };
  }

  static captureBoss(boss) {
    return {
      x: boss.x,
      y: boss.y,
      hp: boss.hp,
      ...ElementSystem.save(boss),
      ...(WoundSystem.isOpen(boss) ? { wound: WoundSystem.save(boss) } : {}),
      ...(boss.totemSpent ? { totemSpent: true } : {}),
      lastAttackKey: boss.lastAttackKey,
      normalsSinceRed: boss.normalsSinceRed,
      redsSinceGold: boss.redsSinceGold,
      ...(boss.skills?.allFour?.used ? { allFour: true } : {}),
      ultimate: boss.ultimate ? { charge: boss.ultimate.charge, used: boss.ultimate.used } : null,
    };
  }

  static restoreBoss(boss, data) {
    const { isNumber } = SnapshotSystem;
    if (isNumber(data.x) && isNumber(data.y)) {
      boss.x = data.x;
      boss.y = data.y;
    }
    if (isNumber(data.hp)) boss.hp = Math.min(boss.maxHp, Math.max(1, data.hp));
    ElementSystem.load(boss, data.element);
    WoundSystem.load(boss, data.wound);
    boss.totemSpent = data.totemSpent === true;
    boss.lastAttackKey = typeof data.lastAttackKey === 'string' ? data.lastAttackKey : null;
    boss.normalsSinceRed = Number.isInteger(data.normalsSinceRed) ? data.normalsSinceRed : 0;
    boss.redsSinceGold = Number.isInteger(data.redsSinceGold) ? data.redsSinceGold : 0;
    if (!boss.ultimate) return;
    const { charge, used } = data.ultimate ?? {};
    boss.ultimate.charge = isNumber(charge) ? Math.min(1, Math.max(0, charge)) : 0;
    boss.ultimate.used = used === true;
    if (boss.skills.allFour) boss.skills.allFour.used = data.allFour === true;
  }

  static isValid(snapshot) {
    const { isNumber } = SnapshotSystem;
    if (!snapshot || typeof snapshot !== 'object') return false;
    if (!['map', 'bossRoom', 'dungeon'].includes(snapshot.area)) return false;
    if (!isNumber(snapshot.player?.x) || !isNumber(snapshot.player?.y)) return false;
    const map = snapshot.map;
    if (!map || !Array.isArray(map.enemies) || !Array.isArray(map.pending) || !Array.isArray(map.drops)) return false;
    if (snapshot.area === 'dungeon') return Number.isInteger(snapshot.dungeon?.gateId) && Array.isArray(snapshot.dungeon.enemies) && Array.isArray(snapshot.dungeon.drops);
    return snapshot.area === 'map' || Boolean(snapshot.boss && typeof snapshot.boss === 'object');
  }
}
