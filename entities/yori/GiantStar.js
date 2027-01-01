import { CONFIG } from '../../data/config.js';
import { YORI, YORI_VIEW } from '../../data/yori/fight.js';
import { YORI_STAR } from '../../data/yori/ultimate.js';
import { StarSand } from '../../render/arena/StarSand.js';
import { StarArt } from '../../render/bosses/StarArt.js';
import { CueRing } from '../../ui/CueRing.js';
import { Projectile } from '../Projectile.js';

export class GiantStar extends Projectile {
  constructor(owner) {
    super({ x: owner.x, y: owner.y, angle: 0, speed: 0, radius: YORI_STAR.size.first, lifetime: Infinity, owner, hits: 'player', color: CONFIG.theme.telegraph.gold, attackType: 'gold', moveId: 'star' });
    this.stage = 'growing';
    this.stageAge = 0;
    this.turn = 0;
    this.angle = owner.angle;
    this.goal = null;
    this.judged = false;
    Object.assign(this, { squash: 1, heat: 1, blur: 0, thick: 0, edge: undefined });
  }

  enter(stage) {
    this.stage = stage;
    this.stageAge = 0;
  }

  targetsIn(world) {
    return this.stage === 'flying' ? super.targetsIn(world) : [];
  }

  isBlocked() {
    return false;
  }

  update(dt, clock, world) {
    this.goal = world.player;
    super.update(dt, clock, world);
  }

  launch({ x, y, radius }) {
    const { owner } = this;
    this.angle = Math.atan2(y - owner.y, x - owner.x);
    this.from = { x: owner.x, y: owner.y };
    this.range = Math.max(1, Math.hypot(x - owner.x, y - owner.y) - radius);
    Object.assign(this, { radius: YORI.star.radius, squash: 1, thick: 0, blur: 1, edge: CONFIG.theme.telegraph.gold });
    this.enter('flying');
    this.place();
  }

  get front() {
    const { flight, ease } = YORI.star;
    const share = this.stageAge / flight;
    return share <= 1 ? this.range * share ** ease : this.range * (1 + ease * (share - 1));
  }

  place() {
    const { angle, from, radius } = this;
    const along = this.front - radius;
    this.x = from.x + Math.cos(angle) * along;
    this.y = from.y + Math.sin(angle) * along;
    const speed = (this.range * YORI.star.ease) / YORI.star.flight;
    Object.assign(this, { vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed });
  }

  timeToReach(target) {
    if (this.stage !== 'flying' || this.passedThrough.has(target)) return Infinity;
    const { flight, ease, radius } = YORI.star;
    const [cos, sin] = [Math.cos(this.angle), Math.sin(this.angle)];
    const [dx, dy] = [target.x - this.from.x, target.y - this.from.y];
    const aside = dy * cos - dx * sin;
    const touch = radius + target.radius;
    if (Math.abs(aside) >= touch) return Infinity;
    const needed = dx * cos + dy * sin + radius - Math.sqrt(touch * touch - aside * aside);
    const share = Math.max(0, needed) / this.range;
    return Math.max(0, flight * (share <= 1 ? share ** (1 / ease) : 1 + (share - 1) / ease) - this.stageAge);
  }

  advance(dt) {
    const { flight, gone } = YORI.star;
    this.age += dt;
    this.stageAge += dt;
    if (this.stage !== 'flying') return;
    this.turn += dt * YORI_STAR.spin.flying;
    this.place();
    if (this.stageAge >= flight + gone) this.alive = false;
  }

  judge(answered, world) {
    if (this.judged) return;
    this.judged = true;
    world.noteAnswer?.(answered);
  }

  multiplierFor() {
    return (YORI.star.hits * CONFIG.damage.multipliers.normal) / YORI.multipliers.gold;
  }

  leavesFor({ hp, maxHp }) {
    return hp > maxHp * YORI.star.spares ? 1 : 0;
  }

  onDefended(clock, world) {
    this.enter('locked');
    this.judge(true, world);
    world.sound('yoriStarHeld', { at: world.player });
    world.camera.shake(YORI_VIEW.slam);
  }

  onHit(world, target, { outcome }, clock) {
    if (outcome === 'hit') {
      this.judge(false, world);
      target.guard(clock, YORI.star.guard);
      if (target.alive) this.enter('cut');
      else world.sound('yoriStarHit', { at: target });
      world.camera.shake(YORI_VIEW.struck);
    }
    return true;
  }

  render(ctx) {
    StarSand.wall(ctx, this, Math.min(1, this.stageAge / 0.25));
    StarArt.draw(ctx, this);
  }

  renderRing(ctx, zoom) {
    if (!this.flashing || !this.goal) return;
    const { x, y, radius } = this.goal;
    CueRing.render(ctx, x, y, Math.max(radius, YORI_VIEW.ring.least, YORI_STAR.ring / zoom), CONFIG.theme.telegraph.gold, this.cueRemaining);
  }
}
