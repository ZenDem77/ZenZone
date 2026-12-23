import { CONFIG } from '../data/config.js';
import { AREA_THEMES, DUNGEON_RANKS, GATE_RULES } from '../data/dungeons.js';
import { GateBoard } from '../world/GateBoard.js';

export class GateSystem {
  constructor() {
    this.reset();
  }

  reset() {
    this.inside = { id: null, time: 0 };
  }

  static distance(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  static pickRank(board, { ranks, always }) {
    if (always && !board.open.some((gate) => gate.rank === always)) return always;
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
    gates.tick(dt);
    gates.refreshLevels(player.level, settings.levelCap);
    if (gates.isDue) this.openGate(world);
    const { reach, time } = GATE_RULES.dwell;
    const gate = gates.open.find((entry) => GateSystem.distance(entry, player) < reach) ?? null;
    if (!gate) {
      this.reset();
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

  openGate(world) {
    const { run } = world.game;
    const rules = GATE_RULES.difficulties[run.difficulty];
    const avoid = { points: run.gates.open, distance: GATE_RULES.gateDistance, hidden: (point) => GateSystem.isHidden(point, world.map.landscape?.props ?? []) };
    const spot = world.spawner.findOpenPosition({ radius: GATE_RULES.clearance }, world.player, GATE_RULES.playerDistance, avoid);
    if (!spot) {
      run.gates.postpone(GATE_RULES.retry);
      return;
    }
    const rank = GateSystem.pickRank(run.gates, rules);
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
