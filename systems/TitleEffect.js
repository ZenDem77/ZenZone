import { DUNGEON_BOSSES } from '../data/dungeonBosses.js';
import { TITLES } from '../data/titles.js';
import { StatSystem } from './StatSystem.js';

export class TitleEffect {
  constructor(player, book) {
    this.player = player;
    this.book = book;
    this.ready = true;
    this.off = false;
  }

  static source(id) {
    return TITLES[id].name.standard;
  }

  static values(id) {
    const { amount, below = 0, goal, restAfter } = TITLES[id];
    return { amountPct: Math.round(amount * 100), belowPct: Math.round(below * 100), need: goal?.need, seconds: restAfter };
  }

  static isBoss({ tierId }) {
    return tierId === 'boss' || tierId === 'kiyo' || tierId === 'pash' || tierId === 'yori' || tierId in DUNGEON_BOSSES;
  }

  total(bonus) {
    return this.book.total(bonus);
  }

  count(deed) {
    if (!this.off) this.book.count(deed);
  }

  refresh() {
    const { player } = this;
    const full = player.hp >= player.maxHp;
    for (const [id, { stat, amount }] of Object.entries(TITLES)) {
      if (!stat) continue;
      StatSystem.removeSource(this.player, TitleEffect.source(id));
      if (this.book.wears(id)) StatSystem.addModifier(this.player, { stat, type: 'percent', value: amount, source: TitleEffect.source(id) });
    }
    player.hp = full ? player.maxHp : Math.min(player.hp, player.maxHp);
  }

  damageDealt(target) {
    const inside = this.player.blessings ? this.total('dungeon') : 0;
    const against = this.total(TitleEffect.isBoss(target) ? 'boss' : target.tierId);
    return (1 + inside) * (1 + against);
  }

  sneakScale() {
    return 1 + this.total('sneak');
  }

  healScale() {
    return 1 + this.total('heal');
  }

  waterEase() {
    return Math.min(1, this.total('water'));
  }

  noticeScale() {
    return 1 - this.total('notice');
  }

  noteCombat(clock) {
    if (!this.off && clock - this.player.lastCombatAt > TITLES.untouchable.restAfter) this.ready = true;
  }

  get canStand() {
    const { blessings } = this.player;
    return this.book.wears('lastOneStanding') && blessings !== null && !blessings.progress.standUsed;
  }

  survive(amount, clock, world) {
    if (this.off) return amount;
    this.noteCombat(clock);
    if (amount > 0 && this.ready && this.book.wears('untouchable')) return this.shrugOff(clock, world);
    if (amount < this.player.hp || !this.canStand) return amount;
    return this.stand(clock, world);
  }

  shrugOff(clock, world) {
    this.ready = false;
    this.player.lastCombatAt = clock;
    this.player.showFeedback(TitleEffect.source('untouchable'), TITLES.untouchable.color, clock);
    world?.sound('dodge');
    return 0;
  }

  stand(clock, world) {
    const { player } = this;
    const { amount, guard } = TITLES.lastOneStanding;
    player.blessings.progress.standUsed = true;
    player.hp = player.maxHp * amount;
    player.guard(clock, guard);
    if (world) world.rescue = { id: 'lastOneStanding', guard: this };
    return 0;
  }

  release(world) {
    const { player } = this;
    const { guard, color, ring } = TITLES.lastOneStanding;
    player.guard(world.game.clock, guard);
    player.showFeedback(TitleEffect.source('lastOneStanding'), color, world.game.clock);
    world.effects.ring(player.x, player.y, color, ring);
  }

  isRested(clock) {
    return this.book.wears('untouchable') && (this.ready || clock - this.player.lastCombatAt > TITLES.untouchable.restAfter);
  }

  statuses(clock) {
    if (this.off) return [];
    const active = [this.isRested(clock) && 'untouchable', this.canStand && 'lastOneStanding'].filter(Boolean);
    return active.map((id) => {
      const { glyph, name, status } = TITLES[id];
      return { id, kind: 'buff', glyph, name, text: status, values: TitleEffect.values(id) };
    });
  }
}
