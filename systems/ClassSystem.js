import { CLASSES } from '../data/classes.js';
import { CONFIG } from '../data/config.js';
import { CLASS_CRYSTAL, UPGRADE_CRYSTAL, getItem } from '../data/items.js';
import { Device } from './Device.js';
import { LevelSystem } from './LevelSystem.js';

export class ClassSystem {
  static shown(released = Device.released) {
    return CLASSES.filter(({ finished = true }) => finished || !released);
  }

  static stages(classDef, path) {
    const first = classDef.paths.find((branch) => branch.id === path?.[0]);
    if (!first) return [];
    if (path[1] !== first.next.id) return [first];
    return [first, first.next, first.finals.find((stage) => stage.id === path[2])].filter(Boolean);
  }

  static cleanPath(classDef, path) {
    return ClassSystem.stages(classDef, Array.isArray(path) ? path : []).map((stage) => stage.id);
  }

  static minors(classDef, path) {
    return ClassSystem.stages(classDef, path)[0]?.minors ?? [];
  }

  static cleanMinorRank(classDef, path, rank) {
    const open = ClassSystem.minors(classDef, path).filter((minor) => minor.after <= path.length).length;
    return Number.isInteger(rank) ? Math.max(0, Math.min(open, rank)) : 0;
  }

  static improved(settings, branch, target, rank) {
    const changes = (branch?.minors ?? []).slice(0, rank).filter((minor) => minor.target === target).map((minor) => minor.changes);
    return Object.assign({}, settings, ...changes);
  }

  static nextMinor(player) {
    const minor = ClassSystem.minors(player.classDef, player.path)[player.minorRank];
    return minor && minor.after <= player.path.length ? minor : null;
  }

  static minorCrystals(player) {
    return player.inventory.count(UPGRADE_CRYSTAL.id);
  }

  static minorRequirement(player) {
    const minor = ClassSystem.nextMinor(player);
    if (!minor) return { reason: 'none', label: 'No minor upgrade is open.' };
    return ClassSystem.needs(player, minor.level, UPGRADE_CRYSTAL, CONFIG.classUpgrades.minorCost);
  }

  static minorLock(player, world, clock) {
    return ClassSystem.minorRequirement(player) ?? LevelSystem.battleLock(player, world, clock);
  }

  static upgradeMinor(player, world, clock) {
    if (ClassSystem.minorLock(player, world, clock)) return false;
    player.inventory.remove(UPGRADE_CRYSTAL.id, CONFIG.classUpgrades.minorCost);
    player.setPath(player.path, player.minorRank + 1);
    return true;
  }

  static hasUpgrade(player) {
    return ClassSystem.canUpgrade(player) || ClassSystem.minorRequirement(player) === null;
  }

  static nameFor(classDef, path) {
    return ClassSystem.stages(classDef, path).at(-1)?.name ?? classDef.name;
  }

  static branchStages(branch) {
    return [branch, branch.next, ...branch.finals];
  }

  static fullPath(branch, length, final = branch.finals[0]) {
    return [branch, branch.next, final].slice(0, length).map((stage) => stage.id);
  }

  static fullPaths(branch, length) {
    const finals = length < ClassSystem.finalStage ? branch.finals.slice(0, 1) : branch.finals;
    return finals.map((final) => ClassSystem.fullPath(branch, length, final));
  }

  static canSwitch(player) {
    return player.path.length >= CONFIG.classUpgrades.levels.length;
  }

  static isSwitch(player, path) {
    return Boolean(path) && player.path.some((id, index) => id !== path[index]);
  }

  static price(player, path) {
    const { cost, switchCost, final } = CONFIG.classUpgrades;
    if (ClassSystem.isFinalStep(player, path)) return final && { item: getItem(final.item), cost: final.cost };
    return ClassSystem.isSwitch(player, path) ? { item: UPGRADE_CRYSTAL, cost: switchCost } : { item: CLASS_CRYSTAL, cost };
  }

  static priceName({ item, cost }) {
    return `${cost} ${item.name}${cost === 1 ? '' : 's'}`;
  }

  static isFinalStep(player, path) {
    return path?.length === ClassSystem.finalStage && player.path.length < path.length;
  }

  static get finalStage() {
    return CONFIG.classUpgrades.levels.length + 1;
  }

  static ownPath(player) {
    return ClassSystem.nextPaths(player)[0] ?? null;
  }

  static nextPaths(player) {
    return ClassSystem.options(player).filter((path) => path.length > player.path.length);
  }

  static options(player) {
    const { paths } = player.classDef;
    if (player.path.length === 0) return paths.map((branch) => [branch.id]);
    const { length } = player.path;
    const own = paths.find((branch) => branch.id === player.path[0]);
    const next = length < ClassSystem.finalStage ? ClassSystem.fullPaths(own, length + 1) : [];
    if (!ClassSystem.canSwitch(player)) return next;
    const others = paths.flatMap((branch) => ClassSystem.fullPaths(branch, length)).filter((path) => path.at(-1) !== player.path.at(-1));
    return [...next, ...others];
  }

  static optionFor(player, id) {
    const options = ClassSystem.options(player);
    return options.find((path) => path.at(-1) === id) ?? options.find((path) => path.includes(id)) ?? null;
  }

  static crystals(player) {
    return player.inventory.count(CLASS_CRYSTAL.id);
  }

  static requirement(player, path = ClassSystem.ownPath(player)) {
    const { levels, final } = CONFIG.classUpgrades;
    const price = ClassSystem.price(player, path);
    if (!price) return { reason: 'closed', label: 'This final class cannot be unlocked yet.' };
    const level = ClassSystem.isFinalStep(player, path) ? final.level : levels[Math.min(player.path.length, levels.length - 1)];
    return ClassSystem.needs(player, level, price.item, price.cost);
  }

  static needs(player, level, crystal, cost) {
    const needs = [];
    if (player.level < level) needs.push(`level ${level}`);
    if (player.inventory.count(crystal.id) < cost) needs.push(ClassSystem.priceName({ item: crystal, cost }));
    return needs.length > 0 ? { reason: 'needs', label: `Needs ${needs.join(' and ')}` } : null;
  }

  static lock(player, world, clock, path) {
    return ClassSystem.requirement(player, path) ?? LevelSystem.battleLock(player, world, clock);
  }

  static canUpgrade(player) {
    const path = ClassSystem.ownPath(player);
    return path !== null && ClassSystem.requirement(player, path) === null;
  }

  static upgrade(player, id, world, clock) {
    const path = ClassSystem.optionFor(player, id);
    if (!path || ClassSystem.lock(player, world, clock, path)) return false;
    const { item, cost } = ClassSystem.price(player, path);
    player.inventory.remove(item.id, cost);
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
