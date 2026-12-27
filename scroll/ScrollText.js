import { SCROLL_TEXT } from '../data/katana/scrollChapters.js';
import { MOON } from '../data/katana/moon.js';
import { KATANA_PATHS } from '../data/katana/paths.js';
import { ClassSystem } from '../systems/ClassSystem.js';
import { TutorialText } from '../tutorial/TutorialText.js';

const [PATH] = KATANA_PATHS;
const [FINAL] = PATH.finals;
const { senses } = PATH;
const number = (value) => Number(value.toFixed(2));

export class ScrollText {
  static values(player, extra = {}) {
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
      flickerExtraPct: number(flicker.chain.damage * 100),
      nightReach: night.radius,
      nightCut: night.multiplier,
      senseLead: senses.zanshin.lead,
      unseenReach: senses.unseen.reach,
      ...extra,
    };
  }

  static pick(entry, player, simple, extra = {}) {
    return TutorialText.pick(entry, simple, ScrollText.values(player, extra));
  }

  static named(id, simple) {
    return TutorialText.pick(SCROLL_TEXT[id], simple);
  }

  static title({ title }, simple) {
    return TutorialText.pick(title, simple);
  }

  static slipTime(player) {
    return (player.pathSkill?.settings ?? PATH.next.skill).invincibility;
  }

  static extras({ extra }, player) {
    if (!extra) return [];
    const owned = ClassSystem.minors(player.classDef, player.path).slice(0, player.minorRank).map(({ name }) => name);
    return [extra].flat().filter(({ minor }) => owned.includes(minor)).map(({ text }) => text);
  }

  static goal({ goal }, player, simple) {
    return ScrollText.pick(goal.text, player, simple, { count: goal.count });
  }
}
