import { BLOOD } from '../data/reaper/blood.js';
import { SCYTHE_HOOK } from '../data/reaper/combat.js';
import { REAPER_EXTRAS } from '../data/reaper/extras.js';
import { REAPER_PATHS } from '../data/reaper/paths.js';
import { YARD } from '../data/katana/yard.js';

const [PATH] = REAPER_PATHS;
const [FINAL] = PATH.finals;
const percent = (share) => Number((share * 100).toFixed(1));

export class ReaperNotes {
  static values(player) {
    const { attack } = player.classDef;
    const { settings: heavy } = player.heavy;
    const skill = player.pathSkill?.settings ?? PATH.skill;
    const passive = player.passive?.settings ?? PATH.passive;
    const ultimate = player.ultimate?.settings ?? FINAL.ultimate;
    const { burst, encore } = heavy.burst ? heavy : PATH.next.heavy;
    return {
      restart: attack.restart,
      grace: attack.grace,
      costPct: percent(BLOOD.cost),
      tiredPct: percent(1 - attack.tired.share),
      lowPct: percent(BLOOD.marks[0].share),
      halfPct: percent(BLOOD.marks[1].share),
      fullPct: percent(BLOOD.marks.at(-1).share),
      floorPct: percent(BLOOD.floor),
      lowHits: heavy.phases[1].hits,
      halfHits: heavy.phases[2].hits,
      fullHits: heavy.hits,
      healPct: percent(heavy.heal),
      perfectWindow: SCYTHE_HOOK.perfect,
      perfectStun: SCYTHE_HOOK.stun.perfect,
      hookStun: SCYTHE_HOOK.stun.normal,
      woundTime: skill.lasts,
      woundPct: percent(skill.bonus),
      lastCut: skill.lastCut,
      hastePct: percent(passive.share),
      hasteMost: passive.most,
      burst,
      encoreTime: encore,
      streakPct: percent(REAPER_EXTRAS.worseAndWorse.share),
      streakMost: REAPER_EXTRAS.worseAndWorse.most,
      streakTime: REAPER_EXTRAS.worseAndWorse.lasts,
      agonyTime: ultimate.duration,
      agonyReductionPct: percent(ultimate.reduction),
      agonyStunPct: percent(ultimate.stunCut),
      agonyDamagePct: percent(ultimate.damage),
    };
  }

  static readyStage({ player, clock }, { blood = 0, hp, wild = false }) {
    player.blood.set(blood);
    if (hp !== undefined) player.hp = player.maxHp * hp;
    if (wild && player.ultimate) player.ultimate.until = clock + player.ultimate.settings.duration;
  }

  static readyYard(player, { blood = 0, hp }) {
    player.blood.set(blood);
    if (hp !== undefined) player.hp = player.maxHp * hp;
  }

  static keepYard(state, { blood = 0 }, clock) {
    const { player } = state;
    if (player.blood.share >= blood || player.heavy.charging || player.drinking) {
      state.emptySince = null;
      return;
    }
    state.emptySince ??= clock;
    if (clock - state.emptySince >= YARD.refill) player.blood.set(blood);
  }
}
