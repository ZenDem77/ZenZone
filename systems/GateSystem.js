import { CONFIG } from '../data/config.js';
import { AREA_THEMES, DUNGEON_RANKS, GATE_RULES } from '../data/dungeons.js';
import { QUEST_RULES } from '../data/quests.js';
import { PathHint } from './PathHint.js';
import { GateBoard } from '../world/GateBoard.js';
import { SETTLEMENT_RULES } from '../data/settlements.js';
import { GATE_KEY } from '../data/usableItems.js';
import { KeyGates } from './KeyGates.js';

export class GateSystem {
  constructor() {
    this.reset();
  }

  reset() {
    this.leave();
    this.turning = null;
  }

  leave() {
    this.inside = { id: null, time: 0 };
  }

  turnKey({ id }) {
    this.turning = { id, age: 0 };
  }

  turningAge({ id }) {
    return this.turning?.id === id ? this.turning.age : null;
  }

  updateKey(dt, gates, world) {
    const { turning } = this;
    if (!turning) return;
    const before = turning.age;
    turning.age += dt;
    const { crack, time } = GATE_KEY.turning;
    const gate = gates.find(turning.id);
    if (gate && before < crack && turning.age >= crack) KeyGates.crack(gate, world);
    if (!gate || turning.age >= time) this.turning = null;
  }

  static distance(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  static pickRank(board, { ranks: all, always, from = {} }, playerLevel) {
    if (always && playerLevel >= (from[always] ?? 1) && !board.open.some((gate) => gate.rank === always && !gate.extra)) return always;
    const ranks = Object.fromEntries(Object.entries(all).filter(([rank]) => playerLevel >= (from[rank] ?? 1)));
    let roll = Math.random() * Object.values(ranks).reduce((sum, weight) => sum + weight, 0);
    return Object.keys(ranks).find((rank) => (roll -= ranks[rank]) < 0) ?? Object.keys(ranks)[0];
  }

  static nearest(board, player) {
    const near = board.open.filter((gate) => GateSystem.distance(gate, player) < GATE_RULES.cardReach);
    return near.sort((a, b) => GateSystem.distance(a, player) - GateSystem.distance(b, player))[0] ?? null;
  }

  progress(gate) {
    return this.inside.id === gate.id ? Math.min(1, this.inside.time / GATE_RULES.dwell.time) : 0;
  }

  update(dt, world) {
    const { run } = world.game;
    const { gates, settings } = run;
    const { player } = world;
    if (PathHint.waitsForGate(run)) gates.hurry(GATE_RULES.retry);
    gates.tick(dt);
    gates.refreshLevels(player.level, settings.levelCap, GATE_RULES.difficulties[run.difficulty]?.from);
    if (gates.isDue) this.openGate(world);
    this.updateKey(dt, gates, world);
    const { reach, time } = GATE_RULES.dwell;
    const gate = gates.open.find((entry) => GateSystem.distance(entry, player) < reach && this.turningAge(entry) === null) ?? null;
    if (!gate) {
      this.leave();
      return null;
    }
    if (this.inside.id !== gate.id) this.inside = { id: gate.id, time: 0 };
    this.inside.time += dt;
    return this.inside.time >= time ? gate : null;
  }

  static isHidden(point, props) {
    const { side, above, below } = GATE_RULES.scenery;
    return props.some((prop) => {
      const { half, height, foot } = CONFIG.landscape.view[prop.kind];
      return Math.abs(prop.x - point.x) < half + side && prop.y - height < point.y + below && prop.y + foot > point.y - above;
    });
  }

  static nearQuest(world, point) {
    return world.game.run.quests.active.some(({ site }) => site && GateSystem.distance(site, point) < QUEST_RULES.gateSiteGap);
  }

  static findSpot(world, others) {
    const extras = others.filter(({ extra }) => extra);
    const nearExtra = (point) => extras.some((gate) => GateSystem.distance(gate, point) < GATE_KEY.gaps.gate);
    const avoid = { points: others.filter(({ extra }) => !extra), distance: GATE_RULES.gateDistance, settlementMargin: SETTLEMENT_RULES.gateMargin, hidden: (point) => nearExtra(point) || GateSystem.nearQuest(world, point) || GateSystem.isHidden(point, world.map.landscape?.props ?? []) };
    return world.spawner.findOpenPosition({ radius: GATE_RULES.clearance }, world.player, GATE_RULES.playerDistance, avoid);
  }

  static freeBlocked(world) {
    const { open } = world.game.run.gates;
    for (const gate of open) {
      if (!world.map.blocksCircle({ x: gate.x, y: gate.y, radius: world.player.radius }) && !world.settlements?.at(gate) && !world.map.landscape?.moonglass?.contains(gate)) continue;
      Object.assign(gate, GateSystem.findSpot(world, open.filter((other) => other !== gate)) ?? {});
    }
  }

  openGate(world) {
    const { run } = world.game;
    const rules = GATE_RULES.difficulties[run.difficulty];
    const spot = GateSystem.findSpot(world, run.gates.open);
    if (!spot) {
      run.gates.postpone(GATE_RULES.retry);
      return;
    }
    const rank = GateSystem.pickRank(run.gates, rules, world.player.level);
    const gate = run.gates.add({
      ...spot,
      rank,
      theme: AREA_THEMES[world.map.biomeAt(spot)?.id ?? world.area.id],
      seed: Math.floor(Math.random() * 2 ** 31),
      level: GateBoard.levelFor(rank, world.player.level, run.settings.levelCap),
    });
    world.onGateOpened(gate, DUNGEON_RANKS[rank]);
  }
}
