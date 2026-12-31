import { AREA_THEMES, DUNGEON_RANKS, DUNGEON_THEMES } from '../data/dungeons.js';
import { QUEST_RULES } from '../data/quests.js';
import { SETTLEMENT_RULES } from '../data/settlements.js';
import { GATE_KEY, ITEM_TEXT } from '../data/usableItems.js';
import { GateBoard } from '../world/GateBoard.js';
import { GateSystem } from './GateSystem.js';

const { blocked } = ITEM_TEXT;
const APEX = 3;

export class KeyGates {
  static fit(rank, level) {
    return level >= (GATE_KEY.from[rank] ?? 1) ? rank : KeyGates.fit(GATE_KEY.instead[rank], level);
  }

  static reason({ rank }, state) {
    const { run } = state.game;
    if (run.difficulty !== APEX) return blocked.apex;
    if (run.gates.extra) return blocked.opened;
    if (KeyGates.fit(rank, state.player.level) !== rank) return blocked.heavy[rank];
    return KeyGates.search(state).reason;
  }

  static points({ x, y, aimAngle }) {
    return GATE_KEY.tries.map((turn) => ({ x: x + Math.cos(aimAngle + turn) * GATE_KEY.distance, y: y + Math.sin(aimAngle + turn) * GATE_KEY.distance }));
  }

  static search(state) {
    const spots = KeyGates.points(state.player).map((point) => ({ point, reason: KeyGates.refuses(point, state) }));
    const free = spots.filter(({ reason }) => reason === null);
    const props = state.map.landscape?.props ?? [];
    return free.find(({ point }) => !GateSystem.isHidden(point, props)) ?? free[0] ?? spots[0];
  }

  static refuses(point, state) {
    const { map, water, landmarks, lair, settlements, entrance, game } = state;
    const { camp, gate, lake } = GATE_KEY.gaps;
    const near = (places, gap) => places.some((place) => GateSystem.distance(place, point) < gap);
    if (settlements?.settlements.some((town) => town.contains(point, SETTLEMENT_RULES.gateMargin))) return blocked.nearTown;
    if (lair?.lake.contains(point, lake)) return blocked.lake;
    if (map.ponds.some((pond) => pond.contains(point, GATE_KEY.clearance)) || water.inWater(point)) return blocked.water;
    if (map.landscape?.moonglass?.contains(point, GATE_KEY.clearance)) return blocked.spot;
    if (near(landmarks.camps, camp)) return blocked.camp;
    if (near([entrance, ...game.run.gates.open], gate)) return blocked.gate;
    if (near(game.run.quests.active.map(({ site }) => site).filter(Boolean), QUEST_RULES.gateSiteGap)) return blocked.quest;
    return map.blocksEntity({ ...point, radius: GATE_KEY.clearance }) ? blocked.spot : null;
  }

  static plan({ rank }, state) {
    const { run } = state.game;
    const { point } = KeyGates.search(state);
    return {
      ...point,
      rank,
      theme: AREA_THEMES[state.map.biomeAt(point)?.id ?? state.area.id],
      level: GateBoard.levelFor(rank, state.player.level, run.settings.levelCap),
    };
  }

  static preview(item, state) {
    const { theme, level, rank } = KeyGates.plan(item, state);
    return { place: DUNGEON_THEMES[theme].name, level, rank };
  }

  static open(item, state) {
    const gate = state.game.run.gates.addExtra({ ...KeyGates.plan(item, state), seed: Math.floor(Math.random() * 2 ** 31) });
    state.gates.turnKey(gate);
    state.sound('keyTurn', { at: gate });
    state.announce(ITEM_TEXT.gateKey.opened, '', { rank: gate.rank });
  }

  static crack(gate, state) {
    state.sound('gateCrack', { at: gate });
    state.camera.shake(GATE_KEY.shake);
    state.effects.ring(gate.x, gate.y, DUNGEON_RANKS[gate.rank].color, GATE_KEY.ring);
  }
}
