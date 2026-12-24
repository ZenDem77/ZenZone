import { CAMPFIRE, ITEM_TEXT, WAYSTONE } from '../data/usableItems.js';
import { Campfire } from '../entities/Campfire.js';
import { BondSystem } from './BondSystem.js';

const { blocked } = ITEM_TEXT;
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export class ItemUseSystem {
  static reason({ id }, state) {
    if (id === 'fateCoin') return blocked.picker;
    if (state.itemPlace === 'dungeon') return blocked.dungeon;
    if (state.itemPlace !== 'map') return blocked.here;
    if (state.isFighting()) return blocked.fighting;
    return ItemUseSystem.checks[id](state);
  }

  static checks = {
    waystoneShard: (state) => ItemUseSystem.waystoneReason(state),
    campfireKit: (state) => ItemUseSystem.campfireReason(state),
    huntersWhistle: (state) => {
      if (state.settlements?.at(state.player)) return blocked.town;
      return state.whistle.busy(state) ? blocked.called : null;
    },
  };

  static actions = {
    waystoneShard: (state) => ItemUseSystem.placeWaystone(state),
    campfireKit: (state) => ItemUseSystem.lightCampfire(state),
    huntersWhistle: (state) => state.whistle.blow(state),
  };

  static asksFirst({ id }, state) {
    return id === 'waystoneShard' && Boolean(state.game.run.waystone);
  }

  static nearGate(state, point) {
    return [state.entrance, ...state.game.run.gates.open].some((gate) => distance(gate, point) < WAYSTONE.gateGap);
  }

  static waystoneReason(state) {
    const { player } = state;
    if (state.water.inWater(player)) return blocked.water;
    if (state.settlements?.at(player)) return blocked.town;
    if (state.landmarks.camps.some((camp) => distance(camp, player) < WAYSTONE.campGap)) return blocked.camp;
    return ItemUseSystem.nearGate(state, player) ? blocked.gate : null;
  }

  static campfireReason(state) {
    if (state.water.inWater(state.player)) return blocked.water;
    if (state.campfire?.lit) return blocked.burning;
    return ItemUseSystem.campfireSpot(state) ? null : blocked.room;
  }

  static campfireSpot(state) {
    const { player, map, water } = state;
    for (const turn of CAMPFIRE.tries) {
      const angle = player.aimAngle + turn;
      const point = { x: player.x + Math.cos(angle) * CAMPFIRE.distance, y: player.y + Math.sin(angle) * CAMPFIRE.distance, radius: CAMPFIRE.clearance };
      if (!map.blocksEntity(point) && !water.inWater(point) && !ItemUseSystem.nearGate(state, point)) return point;
    }
    return null;
  }

  static use(item, state) {
    const { inventory } = state.player;
    if (inventory.count(item.id) === 0 || ItemUseSystem.reason(item, state)) return false;
    ItemUseSystem.actions[item.id](state);
    inventory.remove(item.id);
    state.game.saveRun();
    return true;
  }

  static placeWaystone(state) {
    const { player, area, game } = state;
    game.run.waystone = { area: area.id, x: Math.round(player.x), y: Math.round(player.y) };
    state.sound('waystoneSet');
    state.effects.ring(player.x, player.y, WAYSTONE.ring.color, WAYSTONE.ring);
    state.announce(ITEM_TEXT.waystone.set);
  }

  static lightCampfire(state) {
    const spot = ItemUseSystem.campfireSpot(state);
    state.campfire = new Campfire(spot, BondSystem.campfireShare(state.game.run));
    state.sound('campfireBuild', { at: spot });
    state.effects.ring(spot.x, spot.y, CAMPFIRE.ring.color, CAMPFIRE.ring);
    state.announce(ITEM_TEXT.campfire.lit);
  }
}
