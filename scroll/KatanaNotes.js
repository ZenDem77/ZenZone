import { KATANA_COMBO } from '../data/katana/comboPage.js';
import { MOON } from '../data/katana/moon.js';
import { KATANA_PATHS } from '../data/katana/paths.js';
import { YARD } from '../data/katana/yard.js';

const [PATH] = KATANA_PATHS;
const [FINAL] = PATH.finals;
const { senses } = PATH;
const number = (value) => Number(value.toFixed(2));

export class KatanaNotes {
  static values(player) {
    const { attack, skill } = player.classDef;
    const { heavy } = player;
    const passive = player.passive?.settings ?? PATH.passive;
    const flicker = player.pathSkill?.settings ?? PATH.next.skill;
    const night = player.ultimate?.settings ?? FINAL.ultimate;
    return {
      restart: attack.restart,
      crescentCut: number(heavy.multiplierOf(1)),
      halfCut: number(heavy.multiplierOf(2)),
      fullCut: number(heavy.multiplierOf(MOON.phases.length - 1)),
      lungeWindow: attack.lunge.window,
      lungeReach: attack.lunge.distance,
      perfectWindow: skill.perfect,
      perfectStun: skill.stun.perfect,
      threadPct: number(passive.share * 100),
      threadMost: passive.most,
      threadTime: passive.lasts,
      flickerReach: flicker.distance,
      flickerCut: number(flicker.multiplier),
      flickerUses: flicker.chain.uses,
      flickerWindow: flicker.chain.window,
      flickerSlipCut: number(flicker.multiplier * flicker.slip),
      flickerAdded: flicker.chain.added,
      nightReach: night.radius,
      nightCut: night.multiplier,
      senseLead: senses.zanshin.lead,
      unseenReach: senses.unseen.reach,
    };
  }

  static comboTotal(player) {
    const { multiplier, slip } = player.pathSkill?.settings ?? PATH.next.skill;
    const cuts = { slip: multiplier * slip, skill: multiplier, draw: player.heavy.multiplierOf(MOON.phases.length - 1) };
    return KATANA_COMBO.keys.reduce((sum, { act }) => sum + cuts[act], 0);
  }

  static slipTime(player) {
    return (player.pathSkill?.settings ?? PATH.next.skill).invincibility;
  }

  static readyStage({ player, clock }, { moon = 0, threads }) {
    player.moon.set(moon);
    if (player.passive && threads) Object.assign(player.passive, { stacks: threads, until: clock + player.passive.settings.lasts });
  }

  static readyYard(player, { moon = 0 }) {
    player.moon.set(moon);
  }

  static keepYard(state, { moon = 0 }, clock) {
    const { player } = state;
    if (player.moon.points >= moon || player.heavy.charging) {
      state.emptySince = null;
      return;
    }
    state.emptySince ??= clock;
    if (clock - state.emptySince >= YARD.refill) player.gainMoon(moon - player.moon.points, clock, state);
  }
}
