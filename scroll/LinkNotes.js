import { DAGGER_FOLLOW, DAGGER_GUARD, DAGGER_SHADOWS } from '../data/dagger/combat.js';
import { DOMAIN_ROWS } from '../data/dagger/domain.js';
import { DAGGER_CHAIN_EXTRAS, DAGGER_WIRE_EXTRAS } from '../data/dagger/extras.js';
import { DAGGER_FINAL } from '../data/dagger/final.js';
import { DAGGER_PATHS } from '../data/dagger/paths.js';
import { YARD } from '../data/katana/yard.js';
import { StageLastLink } from './StageLastLink.js';
import { StageNowhere } from './StageNowhere.js';

const percent = (share) => Number((share * 100).toFixed(1));
const rowOf = (id) => DOMAIN_ROWS.find((row) => row.id === id);

export class LinkNotes {
  static values(player) {
    const [path] = DAGGER_PATHS;
    const { settings: heavy } = player.heavy;
    const passive = player.passive?.settings ?? path.passive;
    const skill = player.pathSkill?.settings ?? path.next.skill;
    const ultimate = player.ultimate?.settings ?? DAGGER_FINAL.ultimate;
    const [lastCut, lastCut1, lastCut2, lastCut3, lastCut4] = ultimate.last.multipliers;
    return {
      restart: player.classDef.attack.restart,
      shadowPct: percent(DAGGER_SHADOWS.share),
      sparkCut: heavy.phases[1].multiplier,
      surgeCut: heavy.phases[2].multiplier,
      blackCut: heavy.maxMultiplier,
      perfectWindow: DAGGER_GUARD.perfect,
      followTime: DAGGER_FOLLOW.window,
      followPerfect: DAGGER_FOLLOW.perfect,
      followPlain: DAGGER_FOLLOW.second,
      doubleTime: passive.lasts,
      doubleStun: passive.vanish.stun,
      doubleRest: passive.rest,
      doubles: passive.clones,
      echoPct: percent(passive.echo.share),
      chainTime: skill.lasts,
      slipCut: skill.slipped,
      snapCut: skill.snap,
      lateCut: skill.late,
      lateTime: skill.lateFor,
      chainWait: DAGGER_CHAIN_EXTRAS.longChain.wait,
      wireHold: DAGGER_WIRE_EXTRAS.liveWire.hold,
      wireBonus: DAGGER_WIRE_EXTRAS.liveWire.bonus,
      wireFade: DAGGER_WIRE_EXTRAS.liveWire.fade.lasts,
      wireTime: DAGGER_WIRE_EXTRAS.liveWire.lasts,
      missTime: DAGGER_WIRE_EXTRAS.neverThere.lasts,
      missRest: DAGGER_WIRE_EXTRAS.neverThere.bossRest,
      domainTime: ultimate.lasts,
      domainBonusPct: percent(ultimate.bonus),
      gallowsTime: rowOf('gallows').extend,
      executionPct: percent(rowOf('execution').low),
      lastCut,
      lastCut1,
      lastCut2,
      lastCut3,
      lastCut4,
    };
  }

  static fill(player, current) {
    player.current.set(current);
    player.linked = player.current.phase;
  }

  static readyStage(stage, { current = 0, open = false }) {
    const { player, clock } = stage;
    LinkNotes.fill(player, current);
    if (!player.ultimate) return;
    Object.assign(player.ultimate, { charge: 1, readyAt: -Infinity });
    if (!open) return;
    player.ultimate.land(clock, stage);
    player.place.begin(player.domain);
    player.place.fill();
  }

  static ultimateScene(stage, ultimate) {
    return new (ultimate.opener ? StageLastLink : StageNowhere)(stage, ultimate);
  }

  static readyYard(player, { current = 0 }) {
    LinkNotes.fill(player, current);
  }

  static keepYard(state, { current = 0 }, clock) {
    const { player } = state;
    if (player.current.share >= current || player.heavy.charging || player.rush) {
      state.emptySince = null;
      return;
    }
    state.emptySince ??= clock;
    if (clock - state.emptySince >= YARD.refill) player.current.set(current);
  }
}
