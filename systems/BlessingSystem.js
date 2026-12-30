import { CONFIG } from '../data/config.js';
import { BLESSINGS, BLESSING_VIEW } from '../data/blessings.js';
import { SeededRandom } from '../render/SeededRandom.js';
import { CombatSystem } from './CombatSystem.js';
import { StatSystem } from './StatSystem.js';

export class BlessingSystem {
  constructor(player, progress) {
    this.player = player;
    this.progress = progress;
  }

  static source(id) {
    return BLESSINGS[id].name.standard;
  }

  attach() {
    this.player.blessings = this;
    this.refresh();
  }

  detach() {
    Object.keys(BLESSINGS).forEach((id) => StatSystem.removeSource(this.player, BlessingSystem.source(id)));
    this.player.blessings = null;
    this.player.hp = Math.min(this.player.hp, this.player.maxHp);
  }

  refresh() {
    for (const [id, { stat, amount }] of Object.entries(BLESSINGS)) {
      if (!stat) continue;
      StatSystem.removeSource(this.player, BlessingSystem.source(id));
      if (this.count(id) > 0) StatSystem.addModifier(this.player, { stat, type: 'percent', value: amount * this.count(id), source: BlessingSystem.source(id) });
    }
  }

  count(id) {
    return this.progress.held[id] ?? 0;
  }

  total(id) {
    return BLESSINGS[id].amount * this.count(id);
  }

  add(id) {
    const { player } = this;
    const before = player.maxHp;
    this.progress.held[id] = Math.min(BLESSINGS[id].max, this.count(id) + 1);
    this.refresh();
    if (player.maxHp > before) player.heal(player.maxHp - before);
  }

  offer(seed) {
    const { offers: round, tossed } = this.progress;
    const random = new SeededRandom(seed).fork(500 + round);
    const open = Object.keys(BLESSINGS).filter((id) => this.count(id) < BLESSINGS[id].max && (!BLESSINGS[id].needs || this.player[BLESSINGS[id].needs]) && !(id === 'secondDawn' && this.progress.dawnUsed));
    const offers = [];
    while (offers.length < BLESSING_VIEW.offers && open.length > 0) offers.push(open.splice(Math.floor(random.next() * open.length), 1)[0]);
    if (tossed !== round) return offers;
    const fresh = [];
    while (fresh.length < BLESSING_VIEW.offers && open.length > 0) fresh.push(open.splice(Math.floor(random.next() * open.length), 1)[0]);
    return [...fresh, ...offers].slice(0, offers.length);
  }

  damageDealt(attackType, target) {
    const share = target.hp / target.maxHp;
    const heavy = attackType === 'heavy' ? this.total('giantsWeight') : 0;
    const finishing = share < BLESSINGS.executioner.below ? this.total('executioner') : 0;
    const first = share >= 1 ? this.total('firstStrike') : 0;
    return (1 + heavy) * (1 + finishing) * (1 + first);
  }

  cooldownScale() {
    return 1 - this.total('deepFocus');
  }

  chargeScale() {
    return 1 + this.total('overflow');
  }

  onKill() {
    if (this.count('bloodPact') > 0) this.player.heal(this.player.maxHp * this.total('bloodPact'));
  }

  onDefense(clock, world) {
    if (this.count('thunderAnswer') === 0) return;
    const { player } = this;
    const { radius, color, ring, sparks } = BLESSINGS.thunderAnswer;
    world.sound('thunderAnswer');
    world.effects.ring(player.x, player.y, color, ring);
    for (const enemy of world.enemies) {
      if (!enemy.alive || !CombatSystem.circlesOverlap({ x: player.x, y: player.y, radius }, enemy)) continue;
      const { outcome } = CombatSystem.resolveHit(player, enemy, { attackType: 'skill', clock, world, multiplier: this.total('thunderAnswer') });
      if (outcome === 'hit') world.effects.sparks(enemy.x, enemy.y, color, sparks);
    }
  }

  survive(amount, clock, world) {
    const { player, progress } = this;
    if (amount < player.hp || this.count('secondDawn') === 0 || progress.dawnUsed) return amount;
    const { amount: share, guard } = BLESSINGS.secondDawn;
    progress.dawnUsed = true;
    delete progress.held.secondDawn;
    player.hp = player.maxHp * share;
    player.guard(clock, guard);
    if (world) world.rescue = { id: 'secondDawn', guard: this };
    return 0;
  }

  release(world) {
    const { player } = this;
    const { guard, color, ring } = BLESSINGS.secondDawn;
    player.guard(world.game.clock, guard);
    player.showFeedback(BlessingSystem.source('secondDawn'), color, world.game.clock);
    world.effects.ring(player.x, player.y, color, ring);
  }

  static values(id, count = 1) {
    const { amount, below = 0 } = BLESSINGS[id];
    return { amount: amount * count, amountPct: Math.round(Math.abs(amount) * count * 100), belowPct: Math.round(below * 100) };
  }

  statuses() {
    return Object.keys(BLESSINGS).filter((id) => this.count(id) > 0).map((id) => {
      const { glyph, name, text } = BLESSINGS[id];
      return { id, kind: 'blessing', glyph, name, text, count: this.count(id), values: BlessingSystem.values(id, this.count(id)) };
    });
  }

  static get barPosition() {
    const { x, bottom } = BLESSING_VIEW.bar;
    return { x, y: CONFIG.canvas.height - bottom + CONFIG.hud.statusBar.lift };
  }
}
