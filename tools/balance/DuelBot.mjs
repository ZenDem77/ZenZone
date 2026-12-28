import { CombatSystem } from '../../systems/CombatSystem.js';

export const SKILLS = {
  badly: { answers: 0.25, perfect: 0.1, wants: 1, pause: 0.12, away: 0.05, late: 0.45, skillDelay: 5, ultimateDelay: 6, slips: false, spendsFirst: false },
  decently: { answers: 0.6, perfect: 0.4, wants: 2, pause: 0.05, away: 0.02, late: 0.15, skillDelay: 1.5, ultimateDelay: 2, slips: false, spendsFirst: false },
  mastered: { answers: 0.95, perfect: 0.85, wants: 3, pause: 0.01, away: 0, late: 0, skillDelay: 0, ultimateDelay: 0, slips: true, spendsFirst: true },
};

export const AWAY = { seconds: 1.35, every: 0.5 };

const ATTACK = { first: 2, every: 6, cue: 0.8, dodgeAt: 0.09, perfectAt: 0.09, parryAt: 0.26 };

export class DuelBot {
  constructor(setup, skill, random) {
    Object.assign(this, setup, { skill, random });
    this.nextAttackAt = ATTACK.first;
    this.attack = null;
    this.plan = null;
    this.faced = 0;
    this.nextTapAt = 0;
    this.awayUntil = 0;
    this.nextStepAt = 0;
    this.holds = false;
    this.readySince = { skill: null, ultimate: null };
  }

  get clock() {
    return this.game.clock;
  }

  get hold() {
    return this.game.input.mouse.buttons;
  }

  get hitIn() {
    return this.attack ? this.attack.landsAt - this.clock : Infinity;
  }

  press(code) {
    this.game.input.pressed.push({ code, time: this.clock });
  }

  tick() {
    this.face();
    this.sendAttack();
    this.answer();
    if (this.isAway()) return;
    if (this.useUltimate() || this.useSkill()) return;
    this.fight();
  }

  isAway() {
    const { clock, skill, random, player } = this;
    if (clock < this.awayUntil) return true;
    if (clock < this.nextStepAt || player.heavy.charging) return false;
    this.nextStepAt = clock + AWAY.every;
    if (random() >= skill.away) return false;
    this.awayUntil = clock + AWAY.seconds;
    this.hold.delete('Mouse0');
    this.holds = false;
    return true;
  }

  sendAttack() {
    const { player, clock, dummy, state } = this;
    if (this.attack && clock >= this.attack.landsAt) {
      CombatSystem.resolveHit(dummy, player, { attackType: this.attack.type, clock, world: state });
      this.attack = null;
    }
    if (clock < this.nextAttackAt) return;
    const type = this.faced % 2 === 0 ? 'red' : 'gold';
    this.faced++;
    this.attack = { type, landsAt: clock + ATTACK.cue };
    this.nextAttackAt = clock + ATTACK.every;
    const { answers, perfect, slips } = this.skill;
    const slip = slips && player.classDef.id === 'katana' && Boolean(player.pathSkill) && player.pathSkill.cooldownRemaining(clock) < ATTACK.cue - 0.2;
    const parryAt = this.random() < perfect ? ATTACK.perfectAt : ATTACK.parryAt;
    this.plan = this.random() < answers ? { type, slip, at: type === 'gold' && !slip ? parryAt : ATTACK.dodgeAt } : null;
  }

  answer() {
    const { plan } = this;
    if (!plan || !this.attack || this.hitIn > plan.at) return;
    this.plan = null;
    if (plan.slip && this.player.pathSkill.isReady(this.clock)) this.press('KeyE');
    else this.press(plan.type === 'red' ? 'Mouse2' : 'Space');
  }

  waited(kind, ready, delay) {
    if (!ready) {
      this.readySince[kind] = null;
      return false;
    }
    this.readySince[kind] ??= this.clock;
    return this.clock - this.readySince[kind] >= delay;
  }

  useUltimate() {
    const { player, skill } = this;
    if (!this.waited('ultimate', Boolean(player.ultimate?.isReady(this.clock)), skill.ultimateDelay)) return false;
    if (player.heavy.holding || (skill.spendsFirst && (player.moon?.points ?? 0) >= 4)) return false;
    this.press('KeyQ');
    return true;
  }

  useSkill() {
    const { player, skill } = this;
    if (!this.waited('skill', Boolean(player.pathSkill?.isReady(this.clock)), skill.skillDelay)) return false;
    const extra = player.pathSkill.extraUses(this.clock);
    if (extra) {
      if (player.heavy.holding || (player.moon.full && extra.left < extra.count && !extra.drawn && extra.time > 1.2)) return false;
      this.press('KeyE');
      return true;
    }
    const saved = skill.slips && player.classDef.id === 'katana' && (this.attack !== null || this.nextAttackAt - this.clock < 3);
    if (player.heavy.holding || saved) return false;
    this.press('KeyE');
    return true;
  }

  fight() {
    const { player, clock, skill, random } = this;
    if (!player.heavy.isFull(clock)) {
      this.releaseAt = null;
      if (clock >= this.nextTapAt) this.hold.add('Mouse0');
      return;
    }
    this.releaseAt ??= clock + skill.late * random() * 2;
    if (clock < this.releaseAt) return;
    this.hold.delete('Mouse0');
    this.releaseAt = null;
    this.nextTapAt = clock + skill.pause * random() * 2;
  }
}
