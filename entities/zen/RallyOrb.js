import { CONFIG } from '../../data/config.js';
import { OrbArt } from '../../render/zen/OrbArt.js';
import { CombatSystem } from '../../systems/CombatSystem.js';
import { CueRing } from '../../ui/CueRing.js';
import { Projectile } from '../Projectile.js';

const TRAIL = 12;

export class RallyOrb extends Projectile {
  constructor(skill, player) {
    const { boss, settings } = skill;
    const { angle, radius: reach } = boss;
    super({ x: boss.x + Math.cos(angle) * reach, y: boss.y + Math.sin(angle) * reach, angle, speed: settings.past, radius: settings.radius, lifetime: Infinity, owner: boss, hits: 'player', color: CONFIG.theme.telegraph.gold, attackType: 'gold' });
    this.skill = skill;
    this.exchanges = 0;
    this.side = Math.random() < 0.5 ? 1 : -1;
    this.loose = false;
    this.trail = [];
    this.flyTo(player);
  }

  get settings() {
    return this.skill.settings;
  }

  get pitch() {
    return 1 + this.exchanges * 0.08;
  }

  get remaining() {
    return this.flight.time - this.flight.age;
  }

  flyTo(target) {
    const { arc, back, flights } = this.settings;
    const home = target === this.owner;
    const { speed, least } = home ? back : flights[Math.min(this.exchanges, flights.length - 1)];
    const distance = Math.hypot(target.x - this.x, target.y - this.y);
    if (!home) this.exchanges++;
    this.side = -this.side;
    this.hits = home ? 'enemies' : 'player';
    this.cueShown = false;
    this.flashing = false;
    this.flight = { target, from: { x: this.x, y: this.y }, age: 0, time: Math.max(least, distance / speed), bend: this.side * (arc.base + Math.max(0, arc.room - distance) * arc.share) };
  }

  timeToReach(target) {
    return target === this.flight.target && !this.loose ? this.remaining : Infinity;
  }

  update(dt, clock, world) {
    const step = dt * world.timeScale(clock);
    this.age += step;
    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > TRAIL) this.trail.shift();
    if (this.loose) this.drift(step, world);
    else this.home(step, clock, world);
  }

  home(step, clock, world) {
    const { flight } = this;
    flight.age += step;
    this.place(flight);
    this.cueRemaining = this.timeToReach(world.player);
    this.flashing = world.player.alive && this.cueRemaining <= CONFIG.combat.flashDuration + CONFIG.loop.timeEpsilon;
    if (this.flashing && !this.cueShown) {
      this.cueShown = true;
      world.sound('goldCue', { at: this });
      world.onCueStart?.(this);
    }
    if (this.remaining > CONFIG.loop.timeEpsilon) return;
    if (flight.target === this.owner) this.skill.meet(clock, world);
    else this.reachPlayer(clock, world);
  }

  place({ target, from, age, time, bend }) {
    const share = Math.min(1, age / time);
    const direction = CombatSystem.directionBetween(target, from);
    const reach = target.radius + this.radius * 0.6;
    const side = Math.sin(Math.PI * share) * bend;
    this.x = from.x + (target.x + direction.x * reach - from.x) * share - direction.y * side;
    this.y = from.y + (target.y + direction.y * reach - from.y) * share + direction.x * side;
  }

  reachPlayer(clock, world) {
    const { player } = world;
    if (player.alive && player.isDefending() && !player.isStaggered(clock) && !player.isInvincible(clock)) {
      this.knockBack(player, clock, world);
      return;
    }
    const direction = CombatSystem.directionBetween(this, player);
    const { outcome } = CombatSystem.resolveHit(this.owner, player, { attackType: this.attackType, clock, world, direction });
    if (outcome === 'hit') this.burst(world);
    else this.letPass(direction);
  }

  knockBack(player, clock, world) {
    const { x, y } = this.owner;
    player.rewardDefense(clock, world);
    player.guard(clock, this.settings.guard);
    player.swat(clock, Math.atan2(y - player.y, x - player.x));
    player.showFeedback('Sent back!', this.color, clock);
    world.sound('orbSwat', { at: player, pitch: this.pitch });
    world.playDefenseFeedback(player, false);
    this.flyTo(this.owner);
  }

  letPass({ x, y }) {
    const { past } = this.settings;
    this.loose = true;
    this.flashing = false;
    this.vx = x * past;
    this.vy = y * past;
  }

  drift(step, world) {
    this.x += this.vx * step;
    this.y += this.vy * step;
    if (world.map.blocksCircle(this)) this.burst(world);
  }

  burst(world) {
    this.alive = false;
    world.sound('orbBurst', { at: this });
    world.effects.ring(this.x, this.y, this.color, CONFIG.feel.goldImpact.shockwave);
    world.effects.sparks(this.x, this.y, this.color, CONFIG.feel.sparks);
  }

  render(ctx) {
    OrbArt.orb(ctx, this);
    if (this.flashing) CueRing.render(ctx, this.x, this.y, this.radius, this.color, this.cueRemaining);
  }
}
