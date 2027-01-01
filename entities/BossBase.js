import { CONFIG } from '../data/config.js';
import { Enemy } from './Enemy.js';
import { Projectile } from './Projectile.js';

export class BossBase extends Enemy {
  constructor(...parameters) {
    super(...parameters);
    this.hold = 0;
    this.showsHpBar = false;
    this.hazards = [];
    this.script = null;
  }

  get fearless() {
    return true;
  }

  get comesApart() {
    return false;
  }

  get controlShare() {
    return CONFIG.boss.controlShare;
  }

  get shotType() {
    return Projectile;
  }

  get shotColor() {
    return this.tier.color;
  }

  planAttack() {
    this.foresight?.drop();
    this.attackStyle = null;
    this.attackType = 'normal';
    this.brain?.resetPlan();
  }

  projectileSpeed() {
    return this.attackSettings().speed;
  }

  tooCloseForColoredProjectile() {
    return false;
  }

  styleOf(move) {
    return move.style;
  }

  perform(id, hold, world, options) {
    this.moveId = id;
    this.move = this.moves[id];
    this.hold = hold;
    this.attackType = this.move.type;
    this.attackStyle = this.styleOf(this.move, world);
    this.launch(world, options);
  }

  launch(world, options) {
    if (this.move.script) this.startScript(this.move.script, world);
    else this.beginWindup(options);
  }

  startScript(name, world) {
    this.state = 'busy';
    this.script = { name, at: this.time };
    this.onScriptStart(name, world);
  }

  onScriptStart() {}

  get scriptTime() {
    return this.time - this.script.at;
  }

  updateAction(dt, world) {
    this.runScript(dt, world.game.clock, world);
  }

  runScript() {}

  finishScript() {
    this.script = null;
    this.startRecovery();
  }

  isQuiet(world) {
    return this.hazards.every((hazard) => hazard.landed !== false) && !world.projectiles.some((projectile) => projectile.owner === this);
  }

  clearHazards() {
    this.hazards = this.hazards.filter((hazard) => hazard.landed !== false);
  }

  update(dt, clock, world) {
    const before = this.time;
    super.update(dt, clock, world);
    const step = this.time - before;
    if (!this.alive || step <= 0) return;
    this.brain.observe(world.player, step, world);
    this.hazards.forEach((hazard) => hazard.update(step, clock, world));
    this.hazards = this.hazards.filter((hazard) => hazard.alive);
  }

  pin(holder, clock, world) {
    super.pin(holder, clock, world);
    this.script = null;
    this.hazards = [];
    this.brain.interrupted();
  }

  glideTo(point, dt, duration) {
    const share = Math.min(1, dt / Math.max(dt, duration - this.scriptTime));
    this.x += (point.x - this.x) * share;
    this.y += (point.y - this.y) * share;
  }

  applyStagger(clock, duration, options) {
    super.applyStagger(clock, duration, options);
    this.brain.interrupted();
  }

  applyParryStagger(duration) {
    super.applyParryStagger(duration);
    this.brain.interrupted({ parried: true });
  }

  render(ctx, clock) {
    this.hazards.forEach((hazard) => hazard.render(ctx, clock));
    this.renderScript(ctx, clock);
    super.render(ctx, clock);
  }

  renderScript() {}

  fireProjectile(world) {
    const { count = 1, spreadDegrees = 0, speed, radius, range } = this.attackSettings();
    for (let index = 0; index < count; index++) {
      const angle = this.angle + ((index - (count - 1) / 2) * spreadDegrees * Math.PI) / 180;
      world.projectiles.push(new this.shotType({
        x: this.x + Math.cos(angle) * this.radius,
        y: this.y + Math.sin(angle) * this.radius,
        angle,
        speed,
        radius,
        lifetime: range / speed,
        owner: this,
        hits: 'player',
        color: this.shotColor,
        attackType: this.attackType,
        moveId: this.moveId,
      }));
    }
  }
}
