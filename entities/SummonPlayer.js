import { BEASTS } from '../data/beasts.js';
import { BeastSystem } from '../systems/BeastSystem.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { BellBolt } from './BellBolt.js';
import { CasterPlayer } from './CasterPlayer.js';
import { ClawWave } from './ClawWave.js';
import { Staff } from './Staff.js';

export class SummonPlayer extends CasterPlayer {
  constructor(classDef, x, y) {
    super(classDef, x, y);
    this.staff = new Staff();
    this.beasts = new BeastSystem(this);
    this.clawSide = 1;
  }

  get claws() {
    return this.beasts.boost.claws ?? null;
  }

  wearWeapon(style) {
    this.staff.wear(style);
  }

  update(dt, clock, input, aimPoint, world) {
    super.update(dt, clock, input, aimPoint, world);
    this.beasts.update(dt, clock, world);
  }

  updateWeapon(clock) {
    this.staff.charge = this.heavy.charging ? this.heavy.fraction(clock) : 0;
  }

  fireAttack(clock, world) {
    super.fireAttack(clock, world);
    if (this.claws) this.nextAttackAt = clock + (this.stat('attackSpeed') / this.classDef.stats.attackSpeed) * this.claws.every;
  }

  attack(clock, world) {
    this.beasts.note(clock);
    this.staff.strike(clock);
    if (this.claws) {
      world.sound('clawWave');
      world.projectiles.push(new ClawWave({ ...this.boltSpawn(), angle: this.aimAngle, owner: this, color: this.accent, settings: this.claws, flip: this.clawSide *= -1 }));
      return;
    }
    world.sound('bellBolt');
    const { bolt } = this.attackConfig;
    world.projectiles.push(new BellBolt({ ...this.boltSpawn(), angle: this.aimAngle, owner: this, color: this.accent, settings: this.captor ? { ...bolt, range: bolt.heldRange } : bolt }));
  }

  onBoltHit(target, outcome, clock, world) {
    if (target.alive) this.beasts.mark(target);
    if (outcome === 'hit') this.passive?.onBoltHit(target, clock, world);
  }

  onHeavyRelease(clock, world, release) {
    const heavy = this.heavy.settings;
    this.beasts.note(clock);
    this.staff.strike(clock);
    this.nextAttackAt = Math.max(this.nextAttackAt, clock + heavy.heavyRecovery);
    world.camera.kick({ x: Math.cos(this.aimAngle), y: Math.sin(this.aimAngle) }, heavy.kick);
    world.sound('beastCall', CombatSystem.strengthSound(release.fraction));
    const { landing } = this;
    this.sendBeast(clock, release, world).leapTo(landing, clock, heavy.leap, (now, area) => this.pounce(landing, release, now, area));
  }

  sendBeast(clock, { fraction }, world) {
    if (this.beasts.bonded) return this.beasts.guardian ?? this.callGuardian(world);
    const { life, leap } = this.heavy.settings;
    const side = this.aimAngle + Math.PI / 2;
    const spot = this.beasts.freeSpot(world, 0, this, side, leap.from);
    return this.beasts.call('wolf', { x: spot.x, y: spot.y, angle: this.aimAngle, endsAt: clock + leap.time + life.min + (life.max - life.min) * fraction });
  }

  callGuardian(world) {
    return this.beasts.call('bear', { ...this.beasts.spotBeside(world, BEASTS.bear.radius), angle: this.aimAngle });
  }

  pounce(point, { fraction, multiplier }, clock, world) {
    const { radius, landing } = this.heavy.settings;
    const hit = this.strikeCircle(point, radius, { attackType: 'heavy', multiplier }, clock, world);
    this.markFrom(hit);
    this.playLanding(point, landing, 0.55 + 0.45 * fraction, hit.length > 0, world);
    world.sound(this.beasts.bonded ? 'bearSlam' : 'beastLand', { at: point, ...CombatSystem.strengthSound(fraction) });
  }

  markFrom(hit) {
    if (hit.length > 0 && !this.beasts.marked?.alive) this.beasts.mark(hit.find((enemy) => enemy.alive) ?? null);
  }

  resetMotion({ fade = false } = {}) {
    super.resetMotion();
    this.staff.reset();
    if (fade) this.beasts.dismiss();
    else this.beasts.clear();
  }

  renderBeasts(ctx, clock) {
    this.beasts.render(ctx, clock);
  }

  previewAttack(clock) {
    this.staff.strike(clock);
  }

  renderWeaponFront(ctx, clock) {
    this.staff.render(ctx, this, clock);
  }
}
