import { CONFIG } from '../../data/config.js';
import { CombatSystem } from '../../systems/CombatSystem.js';

export class HeavyDodgeBehavior {
  constructor(brain) {
    this.brain = brain;
    this.name = 'dodge';
    this.seenRelease = null;
    this.pendingAt = null;
    this.move = null;
    this.cooldownUntil = -Infinity;
    this.textAt = -Infinity;
  }

  get settings() {
    return this.brain.settings.heavyDodge;
  }

  get active() {
    return this.move !== null;
  }

  eligible() {
    const { enemy, mode, profile } = this.brain;
    const { eligibleStates, eligibleModes, unawareStates } = this.settings;
    if (unawareStates.includes(enemy.state)) return false;
    if (enemy.state === 'staggered') return false;
    if (enemy.state === 'windup') return (profile.dodgesMidAttack ?? []).includes(enemy.attackType);
    if (profile.dodgesInAnyMode) return true;
    if (eligibleStates.includes(enemy.state)) return true;
    return enemy.state === 'chasing' && eligibleModes.includes(mode);
  }

  update(dt, clock, world) {
    if (!this.brain.profile.dodgesHeavy) return false;
    if (this.move) return this.step(dt, world);
    this.watch(clock, world);
    if (this.pendingAt === null || this.brain.enemy.time < this.pendingAt - CONFIG.loop.timeEpsilon) return false;
    this.pendingAt = null;
    if (!this.eligible()) return false;
    return this.start(clock, world) && this.step(dt, world);
  }

  watch(clock, world) {
    const release = world.player.heavyRelease;
    if (!release || release === this.seenRelease) return;
    this.seenRelease = release;
    if (clock - release.time > this.settings.releaseWindow) return;
    const { enemy } = this.brain;
    if (!this.eligible() || !this.lane(release) || enemy.time < this.cooldownUntil) return;
    if (Math.random() >= this.settings.heavyDodgeChance) return;
    this.pendingAt = enemy.time + this.settings.reaction;
  }

  lane(release) {
    const { enemy } = this.brain;
    const direction = { x: Math.cos(release.angle), y: Math.sin(release.angle) };
    const halfWidth = this.halfWidth(release);
    const along = (enemy.x - release.x) * direction.x + (enemy.y - release.y) * direction.y;
    const across = (enemy.x - release.x) * -direction.y + (enemy.y - release.y) * direction.x;
    const lane = { direction, across };
    if (along >= -enemy.radius && along <= release.length + enemy.radius && Math.abs(across) <= halfWidth + enemy.radius) return lane;
    if (!release.melee) return null;
    const center = { x: release.x + direction.x * release.length, y: release.y + direction.y * release.length };
    return CombatSystem.circleInArc(center, release.angle, release.reach, this.settings.fanArcDegrees, enemy) ? lane : null;
  }

  halfWidth(release) {
    if (release.melee) return (release.radius * 2 + CONFIG.heavyAttack.meleePreview.lane.padding) / 2;
    return CONFIG.classAttacks.ranged.arrow.radius * CONFIG.classHeavy.ranged.arrow.maxScale;
  }

  start(clock, world) {
    const { enemy } = this.brain;
    const lane = this.lane(this.seenRelease);
    if (!lane) return false;
    const normal = { x: -lane.direction.y, y: lane.direction.x };
    const preferred = lane.across >= 0 ? 1 : -1;
    const options = [preferred, -preferred].map((side) => ({ side, distance: this.freeDistance(side, normal, world) }));
    const best = options[0].distance >= options[1].distance ? options[0] : options[1];
    if (best.distance <= 0) return false;
    if (enemy.state === 'windup') enemy.cancelAttack();
    const { distance, duration, invincibility, cooldown, flash, afterimages } = this.settings;
    this.move = {
      direction: { x: normal.x * best.side, y: normal.y * best.side },
      speed: distance / duration,
      total: best.distance,
      traveled: 0,
      imagesLeft: afterimages.count,
    };
    this.cooldownUntil = enemy.time + cooldown;
    enemy.invincibleUntil = clock + invincibility;
    enemy.hitFlashUntil = clock + flash;
    this.textAt = enemy.time;
    this.brain.mode = this.name;
    this.dropImage(world);
    enemy.voice('enemyDash', world);
    return true;
  }

  freeDistance(side, normal, world) {
    const { enemy } = this.brain;
    const { distance, probeStep } = this.settings;
    let free = 0;
    while (free < distance) {
      const next = Math.min(distance, free + probeStep);
      const point = { x: enemy.x + normal.x * side * next, y: enemy.y + normal.y * side * next, radius: enemy.radius };
      if (world.map.blocksEntity(point)) break;
      if (world.water?.ponds.some((pond) => pond.contains(point, enemy.radius))) break;
      free = next;
    }
    return free;
  }

  step(dt, world) {
    const { brain } = this;
    const { enemy } = brain;
    const move = this.move;
    brain.mode = this.name;
    const travel = Math.min(move.speed * dt, move.total - move.traveled);
    enemy.x += move.direction.x * travel;
    enemy.y += move.direction.y * travel;
    move.traveled += travel;
    const { count } = this.settings.afterimages;
    if (move.imagesLeft > 0 && move.traveled >= (count - move.imagesLeft) * (move.total / count)) this.dropImage(world);
    if (move.traveled >= move.total - CONFIG.loop.timeEpsilon) this.finish();
    return true;
  }

  dropImage(world) {
    const { enemy } = this.brain;
    const { afterimages } = this.settings;
    if (this.move.imagesLeft <= 0) return;
    this.move.imagesLeft--;
    world.effects.afterimage(enemy.x, enemy.y, enemy.radius, enemy.tier.color, { duration: afterimages.duration, opacity: afterimages.opacity });
  }

  finish() {
    const { brain } = this;
    this.move = null;
    brain.heading = brain.enemy.angle;
    if (brain.enemy.state === 'chasing') brain.mode = 'approach';
  }

  cancel() {
    this.move = null;
    this.pendingAt = null;
  }

  renderText(ctx) {
    const { enemy } = this.brain;
    const text = this.settings.text;
    const age = enemy.time - this.textAt;
    if (age < 0 || age > text.duration) return;
    const progress = age / text.duration;
    ctx.save();
    ctx.globalAlpha = 1 - progress;
    ctx.font = `bold ${text.size}px ${CONFIG.theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3;
    ctx.strokeStyle = text.outline;
    ctx.fillStyle = text.color;
    const y = enemy.y - enemy.radius - text.offset - text.rise * progress;
    ctx.strokeText(text.label, enemy.x, y);
    ctx.fillText(text.label, enemy.x, y);
    ctx.restore();
  }
}
