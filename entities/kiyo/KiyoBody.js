import { KIYO_BODY } from '../../data/kiyo/body.js';
import { KIYO_FEEL } from '../../data/kiyo/feel.js';
import { KiyoSkin } from '../../render/kiyo/KiyoSkin.js';
import { DamageSystem } from '../../systems/DamageSystem.js';
import { Enemy } from '../Enemy.js';
import { KiyoCurve } from './KiyoCurve.js';
import { KiyoNeck } from './KiyoNeck.js';
import { KiyoPart } from './KiyoPart.js';
import { KiyoPose } from './KiyoPose.js';
import { KiyoShore } from './KiyoShore.js';
import { KiyoWake } from './KiyoWake.js';

const NOWHERE = -1e5;
const FLOWS = ['sweep', 'slap', 'roam'];

export class KiyoBody extends Enemy {
  constructor(head) {
    super(head.tierId, head.tier, head.level, head.x, head.y, head.behavior);
    this.head = head;
    this.isBody = true;
    this.swims = true;
    this.state = 'coiled';
    this.neck = new KiyoNeck(head.skull, head.angle + Math.PI);
    this.wake = new KiyoWake();
    this.shown = [];
    this.deepest = { angle: head.angle + Math.PI };
    this.roamAt = KIYO_BODY.roam.every;
    this.pending = new Map();
    this.parts = [];
  }

  createBrain() {
    return null;
  }

  planAttack() {}

  get intangible() {
    return true;
  }

  get viewMargin() {
    return Infinity;
  }

  get hp() {
    return this.head?.hp ?? 1;
  }

  set hp(_) {}

  get maxHp() {
    return this.head?.maxHp ?? 1;
  }

  set maxHp(_) {}

  get vulnerableBonus() {
    return (1 + this.head.vulnerableBonus) * (1 + KIYO_BODY.hitScale) - 1;
  }

  isInvincible(clock) {
    return this.head.isInvincible(clock);
  }

  update() {}

  struck() {}

  recoil() {}

  applyStagger() {}

  applyParryStagger() {}

  applyKnockback() {}

  applySlow() {}

  applyVulnerable() {}

  take({ attacker, amount, attackType, clock, worth }) {
    const { oneHit } = KIYO_BODY;
    const recent = (at) => at !== undefined && clock - at < oneHit;
    if (this.pending.has(attackType) || recent(this.head.struckAt.get(attackType))) return 0;
    const near = this.parts.reduce((best, part) => (Math.hypot(part.x - attacker.x, part.y - attacker.y) < Math.hypot(best.x - attacker.x, best.y - attacker.y) ? part : best), this.parts[0] ?? this.head);
    this.pending.set(attackType, { attacker, amount, worth, until: clock + oneHit, spot: { x: near.x, y: near.y, radius: near.radius } });
    this.hitFlashUntil = clock + 0.08;
    return 0;
  }

  settleHits(clock, world) {
    for (const [attackType, { attacker, amount, worth, until, spot }] of this.pending) {
      const struck = this.head.struckAt.get(attackType);
      if (struck !== undefined && struck >= until - 2 * KIYO_BODY.oneHit) {
        this.pending.delete(attackType);
        continue;
      }
      if (clock < until - 1e-6) continue;
      this.pending.delete(attackType);
      const dealt = DamageSystem.deal(attacker, this.head, { flat: amount, attackType, clock, world: null });
      if (worth > 0) attacker.ultimate?.gain(worth, this.head, clock);
      if (dealt > 0) world.damageNumbers?.spawn({ attacker, target: spot, amount: dealt, attackType, player: world.player });
    }
  }

  move(dt, clock, world) {
    this.settleHits(clock, world);
    const { head, neck, wake } = this;
    const { lake } = head.lair;
    const { skull, motion, speed } = head;
    neck.update(dt, { skull, rise: skull.rise, pull: motion.pull / KIYO_BODY.motion.back, speed, sink: this.sinkLength(lake), home: this.depths, lake, trace: head.slidesAlong, over: 1 - (head.retreat?.lowering ?? 0) });
    wake.update(dt, skull, speed, { width: skull.radius * 0.7, on: skull.rise > -1 && lake.contains(skull) });
    this.arrange(head.shownPart, dt, world);
    this.findParts(world);
  }

  get depths() {
    const { lake } = this.head.lair;
    const { deepest } = this;
    const away = Math.hypot(this.head.x - lake.x, this.head.y - lake.y);
    if (away > lake.minRadius * 0.4) deepest.angle = Math.atan2(lake.y - this.head.y, lake.x - this.head.x);
    const reach = Math.max(0, lake.minRadius * 0.45 - away);
    return { x: lake.x + Math.cos(deepest.angle) * reach, y: lake.y + Math.sin(deepest.angle) * reach };
  }

  sinkLength(lake) {
    const { calm, beyond, most } = KIYO_BODY.neck.sink;
    const { x, y } = this.head;
    if (lake.contains(this.head)) return calm;
    const ashore = Math.hypot(x - lake.x, y - lake.y) - lake.radiusAt(Math.atan2(y - lake.y, x - lake.x));
    return Math.min(most, calm + beyond + Math.max(0, ashore));
  }

  arrange(cue, dt, world) {
    const { head } = this;
    const { lake } = head.lair;
    for (const part of this.shown) part.wanted = part.cue === cue || (part.cue.kind === 'roam' && head.time < part.cue.until && !head.intangible);
    if (cue && !this.shown.some((part) => part.cue === cue)) this.show(cue, lake);
    if (!cue && !head.collapsed && !head.intangible && !head.held && head.time >= this.roamAt) this.roam(lake, world);
    this.shown.forEach((part) => part.update(dt, head.time));
    this.shown = this.shown.filter(({ alive }) => alive);
  }

  tightensAgain(cue) {
    const part = this.shown.find((shown) => shown.cue === cue);
    return part !== undefined && cue.kind === 'ring' && part.raise > 0.5 && KiyoShore.land(this.head.lair.lake, cue.mark) === 1;
  }

  show(cue, lake) {
    const last = cue.again && this.shown.findLast((part) => part.cue.kind === 'ring');
    if (last) {
      Object.assign(last, { wanted: true });
      last.take(cue);
      return;
    }
    this.shown.push(new KiyoPart(cue, (now, time, raise) => KiyoPose[cue.kind](now, time, lake, raise), { lake, flows: FLOWS.includes(cue.kind) }));
  }

  roam(lake, world) {
    const { every, time, ring, apart } = KIYO_BODY.roam;
    const { head } = this;
    this.roamAt = head.time + every;
    const angle = Math.atan2(head.y - lake.y, head.x - lake.x);
    const way = Math.random() < 0.5 ? -1 : 1;
    const away = angle + Math.PI + (Math.random() - 0.5) * 1.6;
    const spot = { x: lake.x + Math.cos(away) * lake.minRadius * ring, y: lake.y + Math.sin(away) * lake.minRadius * ring };
    if (Math.hypot(spot.x - head.x, spot.y - head.y) < apart) return;
    this.show({ kind: 'roam', from: head.time, until: head.time + time, away, way }, lake);
    world.sound('kiyoHump', { at: spot });
  }

  get lines() {
    return [this.neck.stations, ...this.shown.map(({ stations }) => stations)];
  }

  get spots() {
    return this.lines.flat();
  }

  findParts({ player }) {
    const { above, napeSafe } = KIYO_BODY;
    const seen = this.lines.flatMap((line, index) => line.filter(({ z, along }) => z > above && (index > 0 || along >= napeSafe)));
    this.parts = seen.map(({ x, y, radius, z }) => ({ x, y, radius: KiyoCurve.half(radius, z) }));
    const gap = (part) => Math.hypot(part.x - player.x, part.y - player.y) - part.radius;
    const near = this.parts.reduce((best, part) => (best === null || gap(part) < gap(best) ? part : best), null);
    Object.assign(this, near ?? { x: NOWHERE, y: NOWHERE, radius: 1 });
  }

  get front() {
    const { grip } = this.head;
    if (!grip) return [];
    return this.shown.filter(({ cue }) => KIYO_FEEL.coil.wraps.includes(cue.kind)).flatMap(({ stations }) => KiyoSkin.runs(stations).flatMap((run) => KiyoCurve.runs(run, ({ y }) => y > grip.player.y)));
  }

  paintBody(ctx, _, __, clock) {
    this.render(ctx, clock);
  }

  renderFace() {}

  renderOver(ctx, clock) {
    KiyoSkin.wrap(ctx, this.front, { flash: clock < this.hitFlashUntil });
  }

  render(ctx, clock) {
    const { lake } = this.head.lair;
    const { time } = this.head;
    const flash = clock < this.hitFlashUntil;
    [...this.lines].reverse().forEach((line) => KiyoSkin.draw(ctx, line, { flash, time, lake }));
  }
}
