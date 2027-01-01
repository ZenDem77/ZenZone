import { CONFIG } from '../data/config.js';
import { getItem, materialsFor } from '../data/items.js';
import { MaterialWorth } from './MaterialWorth.js';

export class LevelPlanner {
  static levelCost(level) {
    const { early, lateCurve: { startLevel, firstStep } } = CONFIG.leveling;
    if (level <= early.upTo) return Math.round(LevelPlanner.baseCost(level) * early.share);
    const steps = level + 1 - startLevel;
    if (steps <= 0) return LevelPlanner.baseCost(level);
    const rate = LevelPlanner.lateRate();
    return Math.round(LevelPlanner.baseCost(startLevel - 1) + firstStep * (rate ** steps - 1) / (rate - 1));
  }

  static baseCost(level) {
    const { costBase, costExponent } = CONFIG.leveling;
    return Math.round(costBase * level ** costExponent);
  }

  static lateRate() {
    if (LevelPlanner.cachedRate) return LevelPlanner.cachedRate;
    const { startLevel, endLevel, endCost, firstStep } = CONFIG.leveling.lateCurve;
    const steps = endLevel - startLevel;
    const target = endCost - LevelPlanner.baseCost(startLevel - 1);
    const total = (rate) => firstStep * (rate ** steps - 1) / (rate - 1);
    let low = 1 + Number.EPSILON * 1e6;
    let high = 2;
    for (let i = 0; i < 100; i++) {
      const mid = (low + high) / 2;
      if (total(mid) < target) low = mid;
      else high = mid;
    }
    LevelPlanner.cachedRate = (low + high) / 2;
    return LevelPlanner.cachedRate;
  }

  static expToReach(level, progress, target) {
    let total = -progress;
    for (let current = level; current < target; current++) total += LevelPlanner.levelCost(current);
    return total;
  }

  static stacksOf(source, difficulty) {
    const stacks = typeof source?.serialize === 'function' ? source.serialize() : source ?? {};
    return Object.entries(stacks)
      .map(([id, count]) => ({ item: getItem(id), count }))
      .filter(({ item, count }) => item?.type === 'material' && count > 0)
      .map(({ item, count }) => ({ item, count, exp: MaterialWorth.of(item, difficulty) }))
      .sort((a, b) => b.exp - a.exp);
  }

  static expOf(materials, difficulty) {
    return LevelPlanner.stacksOf(materials, difficulty).reduce((sum, { exp, count }) => sum + exp * count, 0);
  }

  static totalExp(inventory, difficulty) {
    return LevelPlanner.expOf(inventory, difficulty);
  }

  static reachedWith(level, progress, cap, exp) {
    let reached = level;
    let left = progress + exp;
    while (reached < cap && left >= LevelPlanner.levelCost(reached)) {
      left -= LevelPlanner.levelCost(reached);
      reached++;
    }
    return { level: reached, progress: left };
  }

  static highestReachable({ level, levelProgress, levelCap, inventory, difficulty }) {
    return LevelPlanner.reachedWith(level, levelProgress, levelCap, LevelPlanner.totalExp(inventory, difficulty)).level;
  }

  static pick(inventory, need, difficulty) {
    const stacks = LevelPlanner.stacksOf(inventory, difficulty);
    const picked = {};
    let remaining = need;
    for (const { item, count, exp } of stacks) {
      const take = Math.min(count, Math.floor(remaining / exp));
      if (take <= 0) continue;
      picked[item.id] = take;
      remaining -= take * exp;
    }
    if (remaining > 0) {
      const cover = [...stacks].reverse().find(({ item, count, exp }) => exp >= remaining && count > (picked[item.id] ?? 0));
      if (!cover) return null;
      picked[cover.item.id] = (picked[cover.item.id] ?? 0) + 1;
    }
    return picked;
  }

  static plan(player, target) {
    const { level, levelProgress, levelCap, inventory, difficulty } = player;
    if (level >= levelCap) return LevelPlanner.emptyPlan(level, levelProgress);
    const reachable = LevelPlanner.highestReachable(player);
    const goal = Math.min(Math.max(target, level + 1), levelCap, Math.max(reachable, level + 1));
    const affordable = reachable > level;
    const need = LevelPlanner.expToReach(level, levelProgress, goal);
    const materials = affordable ? LevelPlanner.pick(inventory, need, difficulty) ?? {} : {};
    return { ...LevelPlanner.outcome(player, materials), target: goal, affordable, need };
  }

  static outcome({ level, levelProgress, levelCap, difficulty }, materials) {
    const spent = LevelPlanner.expOf(materials, difficulty);
    const reached = LevelPlanner.reachedWith(level, levelProgress, levelCap, spent);
    const atCap = reached.level >= levelCap;
    const refund = atCap ? LevelPlanner.refund(reached.progress, difficulty) : {};
    return { materials, spent, level: reached.level, progress: atCap ? 0 : reached.progress, refund };
  }

  static emptyPlan(level, progress) {
    return { materials: {}, spent: 0, level, progress, refund: {}, target: level, affordable: false, need: 0 };
  }

  static refund(exp, difficulty) {
    const materials = {};
    let left = exp;
    for (const item of materialsFor(difficulty)) {
      const count = Math.floor(left / item.exp);
      if (count <= 0) continue;
      materials[item.id] = count;
      left -= count * item.exp;
    }
    return materials;
  }
}
