import { BOSS_VOICES } from '../../data/bossSounds.js';
import { DUNGEON_BOSSES } from '../../data/dungeonBosses.js';
import { BossBody } from '../../render/bosses/BossBody.js';
import { MoonArt } from '../../render/bosses/MoonArt.js';
import { Enemy } from '../Enemy.js';
import { GroundHazard } from './GroundHazard.js';

export class MoonTwin extends Enemy {
  constructor(...parameters) {
    super(...parameters);
    this.showsHpBar = false;
    this.phase = 1;
  }

  get kit() {
    return DUNGEON_BOSSES.qyrie;
  }

  get voices() {
    return BOSS_VOICES.qyrie;
  }

  windupVoice(world) {
    world.sound(this.voices.twin[this.attackStyle][0], { at: this });
  }

  attackVoice(name, world) {
    world.sound(this.voices.twin[this.attackStyle][1], { at: this });
  }

  impactVoice(world) {
    world.sound(this.voices.impact, { at: world.player });
  }

  update(dt, clock, world) {
    this.expression = this.owner.expression;
    super.update(dt, clock, world);
    if (!this.owner.alive || this.time > this.kit.split.life) this.alive = false;
  }

  get disguised() {
    return true;
  }

  blocksHit(attacker, attackType, world) {
    this.alive = false;
    const { radius, delay } = this.kit.split.burst;
    world.sound('moonPop', { at: this });
    this.owner.hazards.push(new GroundHazard(this.owner, { x: this.x, y: this.y, radius, delay, type: 'red', sound: 'moonBurst', drawLanded: MoonArt.burst }));
    return true;
  }

  bodyColor() {
    return this.phase > 1 ? this.kit.colors.rage : this.tier.color;
  }

  paintBody(ctx, pose, body, clock) {
    BossBody.under(ctx, this, body, clock);
    super.paintBody(ctx, pose, body, clock);
    BossBody.over(ctx, this, body, clock);
  }

  renderStatus() {}
}
