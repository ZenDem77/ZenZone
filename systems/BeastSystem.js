import { BEASTS, BEAST_RULES } from '../data/beasts.js';
import { Bear } from '../entities/beasts/Bear.js';
import { Beast } from '../entities/beasts/Beast.js';
import { BeastRenderer } from '../render/BeastRenderer.js';
import { TitleEffect } from './TitleEffect.js';

const CALM_STATES = ['idle', 'returning'];
const PLAIN = { haste: 1, damage: 1, reach: 1, size: 1, merged: false };
const KINDS = { bear: Bear };
const TAU = Math.PI * 2;

export class BeastSystem {
  constructor(player) {
    this.player = player;
    this.time = 0;
    this.pace = {};
    this.bonded = false;
    this.boost = PLAIN;
    this.size = 1;
    this.clear();
  }

  clear() {
    this.list = [];
    this.leaving = [];
    this.marked = null;
    this.prey = null;
    this.attackedAt = -Infinity;
  }

  of(kind) {
    return this.list.filter((beast) => beast.kind === kind);
  }

  build(kind, options) {
    return new (KINDS[kind] ?? Beast)(kind, options);
  }

  get guardian() {
    return this.of('bear')[0] ?? null;
  }

  bond() {
    this.bonded = true;
    this.dismiss();
  }

  unbond() {
    this.bonded = false;
    this.dismiss();
  }

  call(kind, options) {
    const same = this.of(kind);
    if (same.length >= BEASTS[kind].most) this.send(same[0]);
    if (this.list.length >= BEAST_RULES.most) this.send(this.list[0]);
    const beast = this.build(kind, options);
    this.list.push(beast);
    return beast;
  }

  send(beast) {
    this.list = this.list.filter((entry) => entry !== beast);
    this.leaving.push(beast);
  }

  dismiss() {
    [...this.list].forEach((beast) => this.send(beast));
  }

  note(clock) {
    this.attackedAt = clock;
  }

  mark(enemy) {
    this.marked = enemy?.isBody ? enemy.head : enemy;
  }

  static isOpen(enemy) {
    return enemy.alive && !enemy.sheltered && !enemy.intangible && !enemy.disguised;
  }

  static isFighting(enemy) {
    return BeastSystem.isOpen(enemy) && !CALM_STATES.includes(enemy.state);
  }

  canStrike(enemy) {
    return enemy === this.marked ? BeastSystem.isOpen(enemy) : BeastSystem.isFighting(enemy);
  }

  distance({ x, y }) {
    return Math.hypot(x - this.player.x, y - this.player.y);
  }

  findPrey(world, clock) {
    const { player, marked } = this;
    if (player.sheltered || !player.alive || clock - this.attackedAt > BEAST_RULES.calmAfter) return null;
    const near = world.nearEnemies().filter((enemy) => BeastSystem.isOpen(enemy) && this.distance(enemy) <= BEAST_RULES.leash);
    if (marked && !marked.isAsleep && marked.state !== 'returning' && near.includes(marked)) return marked;
    const fighting = near.filter(BeastSystem.isFighting).sort((a, b) => this.distance(a) - this.distance(b));
    return fighting.find(TitleEffect.isBoss) ?? fighting[0] ?? null;
  }

  update(dt, clock, world) {
    this.list.filter((beast) => beast.isDone(clock)).forEach((beast) => this.send(beast));
    this.setBoost({ ...PLAIN, ...this.player.ultimate?.beastBoost(clock) }, world);
    this.prey = this.findPrey(world, clock);
    this.list.forEach((beast) => (this.boost.merged && !beast.leap ? beast.ride(this.player) : beast.update(dt, clock, world, this)));
    this.spread(world);
  }

  setBoost(boost, world) {
    const parted = this.boost.merged && !boost.merged;
    this.boost = boost;
    if (parted) this.list.filter((beast) => !beast.leap).forEach((beast) => this.recall(beast, world));
  }

  spread(world) {
    if (this.boost.merged) return;
    const { list } = this;
    list.forEach((a, index) => list.slice(index + 1).forEach((b) => {
      if (a.leap || b.leap) return;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const distance = Math.hypot(dx, dy);
      const overlap = a.radius + b.radius - distance;
      if (overlap <= 0) return;
      const [nx, ny] = distance === 0 ? [1, 0] : [dx / distance, dy / distance];
      [[a, -1], [b, 1]].forEach(([beast, side]) => {
        beast.x += nx * side * overlap * 0.25;
        beast.y += ny * side * overlap * 0.25;
        world.map.resolveCircle(beast);
      });
    }));
  }

  place(beast) {
    const { distance, spread } = BEAST_RULES.follow;
    const index = this.list.indexOf(beast);
    const side = index % 2 ? 1 : -1;
    const angle = this.player.aimAngle + Math.PI + side * spread * (Math.floor(index / 2) + (this.list.length > 1 ? 0.6 : 0));
    const far = distance + beast.radius;
    return { x: this.player.x + Math.cos(angle) * far, y: this.player.y + Math.sin(angle) * far };
  }

  freeSpot(world, radius, from, angle, distance) {
    const { tries } = BEAST_RULES.spots;
    for (let index = 0; index < tries; index++) {
      const turned = angle + (Math.ceil(index / 2) * (index % 2 ? 1 : -1) * TAU) / tries;
      const spot = { x: from.x + Math.cos(turned) * distance, y: from.y + Math.sin(turned) * distance, radius };
      if (!world.map.blocksEntity(spot)) return spot;
    }
    return { x: from.x, y: from.y };
  }

  spotBeside(world, radius, angle = this.player.aimAngle + Math.PI) {
    return this.freeSpot(world, radius, this.player, angle, this.player.radius + radius + BEAST_RULES.spots.step);
  }

  recall(beast, world) {
    beast.moveTo(this.spotBeside(world, beast.radius));
  }

  fade(realDt) {
    this.time += realDt;
    this.size += (this.boost.size - this.size) * Math.min(1, realDt * BEAST_RULES.growth);
    this.list.forEach((beast) => beast.fade(realDt, !this.boost.merged || beast.leap !== null));
    this.leaving.forEach((beast) => { beast.opacity -= realDt / BEAST_RULES.fade.out; });
    this.leaving = this.leaving.filter((beast) => beast.opacity > 0);
  }

  save(clock) {
    return this.list.filter((beast) => Number.isFinite(beast.endsAt)).map(({ kind, x, y, endsAt }) => ({ kind, x, y, left: Math.max(0, endsAt - clock) }));
  }

  restore(data, clock) {
    if (!Array.isArray(data)) return;
    data.slice(0, BEAST_RULES.most).forEach((entry) => {
      const settings = Object.hasOwn(BEASTS, entry?.kind) ? BEASTS[entry.kind] : null;
      if (!settings?.life || ![entry.x, entry.y, entry.left].every(Number.isFinite) || entry.left <= 0) return;
      this.call(entry.kind, { x: entry.x, y: entry.y, angle: this.player.aimAngle, endsAt: clock + Math.min(settings.life, entry.left) });
    });
  }

  render(ctx, clock) {
    const style = { size: this.size, trim: this.player.path.at(-1) };
    [...this.leaving, ...this.list].sort((a, b) => a.y - b.y).forEach((beast) => BeastRenderer.render(ctx, beast, clock, this.time, style));
  }
}
