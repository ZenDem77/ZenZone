import { CONFIG } from '../../data/config.js';
import { CombatSystem } from '../../systems/CombatSystem.js';
import { RootArt } from '../../render/bosses/RootArt.js';
import { DungeonBoss } from './DungeonBoss.js';
import { GroundHazard } from './GroundHazard.js';

const DEGREES = Math.PI / 180;

export class Matt extends DungeonBoss {
  constructor(...parameters) {
    super(...parameters);
    this.bark = this.kit.bark.health;
    this.barkBrokenUntil = -Infinity;
    this.barkHitAt = -Infinity;
    this.playerAngle = 0;
  }

  get barkUp() {
    return this.time >= this.barkBrokenUntil && this.state !== 'staggered' && !this.surge;
  }

  frontFaces(angle) {
    const turn = angle - this.angle;
    return Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) <= (this.kit.bark.arcDegrees / 2) * DEGREES;
  }

  get vulnerableBonus() {
    return super.vulnerableBonus + (this.frontFaces(this.playerAngle) ? 0 : this.kit.back.bonus);
  }

  update(dt, clock, world) {
    this.playerAngle = Math.atan2(world.player.y - this.y, world.player.x - this.x);
    super.update(dt, clock, world);
  }

  blocksHit(attacker, attackType, world) {
    if (!attacker || !this.barkUp || !this.frontFaces(Math.atan2(attacker.y - this.y, attacker.x - this.x))) return false;
    const { chips, face, sparks } = this.kit.bark;
    if (!chips[attackType]) return false;
    const direction = CombatSystem.directionBetween(this, attacker);
    this.bark -= chips[attackType];
    this.barkHitAt = this.time;
    if (this.bark <= 0) this.breakBark(world);
    if (attackType === 'heavy') return false;
    world.sound('barkBlock', { at: this });
    world.effects.fanSparks(this.x + direction.x * this.radius, this.y + direction.y * this.radius, Math.atan2(direction.y, direction.x), face, sparks);
    return true;
  }

  breakBark(world) {
    const { broken, health, face, shatter } = this.kit.bark;
    this.bark = health;
    this.barkBrokenUntil = this.time + broken;
    world.sound('barkBreak', { at: this });
    world.effects.sparks(this.x, this.y, face, shatter);
  }

  get rushProbe() {
    return CONFIG.feel.forcedMoveProbeStep;
  }

  advanceLunge(world, clock) {
    super.advanceLunge(world, clock);
    if (this.state === 'staggered') return;
    const body = { x: this.x, y: this.y, radius: this.radius };
    if (world.map.obstacles.some((rect) => Matt.touches(body, rect))) this.crash(world);
  }

  static touches({ x, y, radius }, rect) {
    const dx = x - Math.min(Math.max(x, rect.x), rect.x + rect.width);
    const dy = y - Math.min(Math.max(y, rect.y), rect.y + rect.height);
    return Math.hypot(dx, dy) < radius;
  }

  crash(world) {
    const { stun, shake } = this.kit.crash;
    this.breakBark(world);
    this.gauge.add('crash', this.time);
    this.startStun(stun);
    this.planAttack();
    this.brain.interrupted();
    world.sound('mattCrash', { at: this });
    world.camera.shake(shake);
  }

  root(world, settings) {
    this.hazards.push(new GroundHazard(this, { type: 'red', sound: 'rootErupt', drawLanded: RootArt.lane, ...settings }));
  }

  roots(world) {
    const { fan, length, width, delay, gap } = this.kit.roots;
    const volley = {};
    fan.forEach((turn, index) => this.root(world, { x: this.x, y: this.y, angle: this.angle + turn * DEGREES, length, width, delay: delay + index * gap, volley }));
  }

  thicket(world) {
    const { width, thicket } = this.kit.roots;
    const { width: roomWidth, height } = world.map;
    const volley = {};
    const offset = Math.random() * 0.5;
    for (let row = 0; row < thicket.rows; row++) {
      const y = ((row + 0.25 + offset) / thicket.rows) * height;
      this.root(world, { x: 0, y, length: roomWidth, width, delay: thicket.delay + row * thicket.gap, volley });
    }
  }
}
