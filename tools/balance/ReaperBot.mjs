import { WoundSystem } from '../../systems/WoundSystem.js';
import { DuelBot } from './DuelBot.mjs';

const ROUTES = { swings: 'LLL', wound: 'LLEE', butchery: 'LLLEEE', next: 'LLEEE', carve: 'LELLEEE', payback: 'EE', encore: 'EEE' };
const DROPS = { badly: 0.12, decently: 0.02, mastered: 0 };
const REOPEN = 2.5;

export class ReaperBot extends DuelBot {
  constructor(...setup) {
    super(...setup);
    this.keys = [];
    this.played = [];
    this.clever = this.skill.answers > 0.5;
    this.wants = this.skill.answers < 0.5 ? 2 : 3;
    this.drops = this.skill.answers < 0.5 ? DROPS.badly : this.skill.answers < 0.9 ? DROPS.decently : DROPS.mastered;
  }

  regain(count) {
    if (!this.clever) return;
    for (let left = count; left > 0 && this.played.length > 0; left--) this.keys.unshift(this.played.pop());
    this.keptUntil = this.clock + 2.5;
  }

  answer() {
    const { plan, player } = this;
    const cut = Boolean(player.unlanded);
    super.answer();
    if (plan && !this.plan && cut) this.regain(1);
  }

  sendAttack() {
    const { attack, player } = this;
    const { wounds } = player.counters;
    super.sendAttack();
    if (attack && !this.attack && player.counters.wounds > wounds) this.regain(player.attackConfig.slips[attack.type]);
  }

  useSkill() {
    return false;
  }

  fight() {
    if (this.holds) this.drink();
    else this.chain();
  }

  route() {
    const { player, dummy, clock, skill } = this;
    if (player.path.length === 0) return ROUTES.swings;
    const clever = skill.answers > 0.5;
    const { chain } = player;
    if (clever && clock <= chain.encoreUntil) return ROUTES.encore;
    const wounded = WoundSystem.left(dummy) > REOPEN;
    if (clever && clock <= chain.paybackUntil && !wounded) return ROUTES.payback;
    if (clever ? !wounded : this.random() < 0.5) return ROUTES.wound;
    if (chain.clicks === 1 && !chain.swung) return ROUTES.next;
    return this.skill.answers > 0.9 ? ROUTES.carve : ROUTES.butchery;
  }

  chain() {
    const { player, skill, clock, random } = this;
    if (clock < this.nextTapAt || player.isStaggered(clock) || player.drinking) return;
    if (this.keys.length > 0 && clock > this.keptUntil) this.keys = [];
    if (this.keys.length === 0) {
      if (player.blood.phase >= this.wants && clock > player.chain.encoreUntil) {
        this.holds = true;
        this.releaseAt = null;
        this.hold.add('Mouse0');
        this.press('Mouse0');
        return;
      }
      this.keys = [...this.route()];
      this.played = [];
    }
    if (clock < player.nextAttackAt - 0.03) return;
    if (this.clever && player.chain.gift && player.chain.clicks >= 2 && this.keys[0] === 'E' && this.keys.length > 1) this.played.push(this.keys.shift());
    const key = this.keys.shift();
    this.played.push(key);
    if (random() < this.drops) this.keys = [];
    this.press(key === 'L' ? 'Mouse0' : 'KeyE');
    this.keptUntil = clock + 1.6;
    this.nextTapAt = clock + 0.2 + skill.pause * random() * 2;
  }

  drink() {
    const { player, clock, skill, random } = this;
    const { heavy } = player;
    if (heavy.holding && (!heavy.charging || !heavy.isFull(clock))) return;
    if (heavy.charging) {
      this.releaseAt ??= clock + skill.late * random();
      if (clock < this.releaseAt) return;
    }
    this.hold.delete('Mouse0');
    this.holds = false;
    this.nextTapAt = clock + 0.05;
  }
}
