import { CONFIG } from '../data/config.js';
import { CLASS_CRYSTAL } from '../data/items.js';
import { LevelSystem } from './LevelSystem.js';

export class ClassSystem {
  static stages(classDef, path) {
    const first = classDef.paths.find((branch) => branch.id === path?.[0]);
    if (!first) return [];
    return path[1] === first.next.id ? [first, first.next] : [first];
  }

  static cleanPath(classDef, path) {
    return ClassSystem.stages(classDef, Array.isArray(path) ? path : []).map((stage) => stage.id);
  }

  static nameFor(classDef, path) {
    return ClassSystem.stages(classDef, path).at(-1)?.name ?? classDef.name;
  }

  static fullyUpgraded(player) {
    return player.path.length === CONFIG.classUpgrades.levels.length;
  }

  static options(player) {
    const { paths } = player.classDef;
    if (player.path.length === 0) return paths.map((branch) => [branch.id]);
    const [current] = player.path;
    if (!ClassSystem.fullyUpgraded(player)) return paths.filter((branch) => branch.id === current).map((branch) => [branch.id, branch.next.id]);
    return paths.filter((branch) => branch.id !== current).map((branch) => [branch.id, branch.next.id]);
  }

  static optionFor(player, branchId) {
    return ClassSystem.options(player).find(([id]) => id === branchId) ?? null;
  }

  static crystals(player) {
    return player.inventory.count(CLASS_CRYSTAL.id);
  }

  static requirement(player) {
    const { levels, cost } = CONFIG.classUpgrades;
    const level = levels[Math.min(player.path.length, levels.length - 1)];
    const needs = [];
    if (player.level < level) needs.push(`level ${level}`);
    if (ClassSystem.crystals(player) < cost) needs.push(`${cost} ${CLASS_CRYSTAL.name}`);
    return needs.length > 0 ? { reason: 'needs', label: `Needs ${needs.join(' and ')}` } : null;
  }

  static lock(player, world, clock) {
    return ClassSystem.requirement(player) ?? LevelSystem.battleLock(player, world, clock);
  }

  static canUpgrade(player) {
    return !ClassSystem.fullyUpgraded(player) && ClassSystem.requirement(player) === null;
  }

  static upgrade(player, branchId, world, clock) {
    const path = ClassSystem.optionFor(player, branchId);
    if (!path || ClassSystem.lock(player, world, clock)) return false;
    player.inventory.remove(CLASS_CRYSTAL.id, CONFIG.classUpgrades.cost);
    player.setPath(path);
    return true;
  }

  static claimCrystals(run, player) {
    const earned = run.bossesDefeated.filter((difficulty) => !run.crystalsClaimed.includes(difficulty));
    earned.forEach((difficulty) => {
      run.crystalsClaimed.push(difficulty);
      player.inventory.add(CLASS_CRYSTAL.id);
    });
    return earned.length;
  }
}
