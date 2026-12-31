import { CONFIG } from '../../data/config.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { CombatSystem } from '../../systems/CombatSystem.js';
import { FistArt } from '../../render/bosses/FistArt.js';

export class Storm {
  constructor(boss, settings, world) {
    this.boss = boss;
    this.settings = settings;
    this.age = 0;
    this.hitAt = -Infinity;
    this.cued = false;
    this.loosed = false;
    this.angle = this.toward(world);
    this.length = world.map.edgeDistance(boss, this.angle);
    const random = new SeededRandom(settings.seed);
    this.fists = Array.from({ length: settings.fists }, (_, index) => ({ delay: index / settings.fists, side: random.range(-0.5, 0.5), size: random.range(0.7, 1.15) }));
  }

  toward(world) {
    const { boss } = this;
    const { x, y } = boss.quarry(world);
    return Math.atan2(y - boss.y, x - boss.x);
  }

  get live() {
    return this.age >= this.settings.warn && !this.finished;
  }

  get finished() {
    return this.age >= this.settings.warn + this.settings.time;
  }

  get landsIn() {
    return Math.max(0, this.settings.warn - this.age);
  }

  update(dt, clock, world) {
    const { boss, settings } = this;
    this.age += dt;
    if (!this.cued && this.landsIn <= CONFIG.combat.flashDuration) {
      this.cued = true;
      world.sound('redCue', { at: boss });
    }
    if (this.live) {
      if (!this.loosed) world.sound('pashStormLet', { at: boss });
      this.loosed = true;
      const wanted = this.toward(world);
      const away = Math.atan2(Math.sin(wanted - this.angle), Math.cos(wanted - this.angle));
      this.angle += Math.max(-settings.turn * dt, Math.min(settings.turn * dt, away));
      this.touch(clock, world);
    }
    boss.angle = this.angle;
    this.length = world.map.edgeDistance(boss, this.angle);
  }

  touch(clock, world) {
    const { boss, settings, length } = this;
    const { player } = world;
    if (!player.alive || this.age < this.hitAt + settings.hitGap - CONFIG.loop.timeEpsilon) return;
    if (!CombatSystem.circleInLane(boss, this.angle, { length, width: settings.width }, player)) return;
    const direction = { x: Math.cos(this.angle), y: Math.sin(this.angle) };
    const { outcome } = CombatSystem.resolveHit(boss, player, { attackType: 'red', multiplier: settings.share, moveId: 'storm', clock, world, direction, effects: { stagger: 0, knockback: false } });
    if (outcome !== 'ignored') this.hitAt = this.age;
  }

  render(ctx) {
    FistArt.storm(ctx, this);
  }
}
