import { Easing } from '../../cinematics/Easing.js';
import { CONFIG } from '../../data/config.js';
import { ChainArt } from '../../render/zen/ChainArt.js';
import { SkillPrompt } from '../../render/zen/SkillPrompt.js';
import { CombatSystem } from '../../systems/CombatSystem.js';
import { ZenSkill } from './ZenSkill.js';

export class RiftChain extends ZenSkill {
  constructor(boss, settings) {
    super(boss, settings);
    this.shot = null;
    this.hooked = null;
    this.snapped = null;
    this.hookedAt = -Infinity;
    this.player = null;
  }

  get grips() {
    return false;
  }

  get exposed() {
    return this.boss.weakPoint === this;
  }

  strike(clock, world) {
    const { boss, settings } = this;
    const { player } = world;
    this.shot = { at: boss.time, angle: boss.angle, reach: Math.min(settings.length, world.map.edgeDistance(boss, boss.angle)) };
    boss.attackVoice('chain', world);
    world.camera.shake(settings.kick);
    if (!player.alive || !CombatSystem.circleInLane(boss, boss.angle, settings, player)) {
      CombatSystem.resolveMiss(settings.type, player, { clock, world, reaches: (spot) => CombatSystem.circleInLane(boss, boss.angle, settings, spot) });
      return;
    }
    const { outcome } = CombatSystem.resolveHit(boss, player, { attackType: settings.type, clock, world, multiplier: settings.share, effects: CONFIG.combat.hitEffects.normal });
    if (outcome === 'hit' && player.alive) this.hook(world);
  }

  hook(world) {
    const { boss } = this;
    const { player } = world;
    this.shot = null;
    this.player = player;
    this.hooked = { player, from: { x: player.x, y: player.y }, last: { x: player.x, y: player.y } };
    this.hookedAt = boss.time;
    boss.weakPoint = this;
    player.seize(this);
    boss.startScript('chain', world);
    world.sound('chainHook', { at: player });
    world.playHeavyImpact({ hitStop: CONFIG.combat.wallSlam.hitStop, shake: CONFIG.combat.wallSlam.shake });
  }

  run(dt, clock, world) {
    const { boss, hooked } = this;
    const { player, from } = hooked;
    const { time, gap } = this.settings.pull;
    if (!player.alive || player.isStaggered(clock) || player.captor !== this || this.slipped(clock)) {
      this.release();
      boss.weakPoint = null;
      boss.finishScript();
      return;
    }
    const direction = CombatSystem.directionBetween(boss, from);
    const start = Math.hypot(from.x - boss.x, from.y - boss.y);
    const reach = start + (Math.min(start, boss.radius + player.radius + gap) - start) * Easing.inOut(Easing.clamp01(boss.scriptTime / time));
    if (!player.isHeavyDashing()) {
      player.forcedMove = null;
      Object.assign(player, { x: boss.x + direction.x * reach, y: boss.y + direction.y * reach });
    }
    hooked.last = { x: player.x, y: player.y };
    boss.brain.turnFacing(player, dt);
    if (boss.scriptTime < time) return;
    this.release();
    boss.script = null;
    boss.perform('chainSlash', 0, world);
  }

  slipped(clock) {
    const { player, last } = this.hooked;
    if (player.isDashing(clock) || player.forcedMove?.knockback) return true;
    return !player.isHeavyDashing() && Math.hypot(player.x - last.x, player.y - last.y) > player.radius * 2;
  }

  onStruck(clock, world) {
    const { boss } = this;
    const { player } = world;
    if (boss.time < this.hookedAt + this.settings.pull.grace) return;
    this.snapped = { at: boss.time, from: { x: boss.x, y: boss.y }, to: { x: player.x, y: player.y } };
    this.release();
    player.rewardDefense(clock, world);
    player.showFeedback('Chain broken!', CONFIG.theme.telegraph.gold, clock);
    world.sound('chainBreak', { at: boss });
    world.camera.shake(CONFIG.combat.wallSlam.shake);
    boss.reel(this.settings.broken.stun);
  }

  release() {
    this.hooked?.player.letGo(this);
    this.hooked = null;
  }

  cancel() {
    this.release();
    this.shot = null;
  }

  renderWindup(ctx) {
    ChainArt.windup(ctx, this.boss, this.settings);
  }

  render(ctx) {
    const { boss, player, hooked, shot, snapped } = this;
    if (hooked) ChainArt.taut(ctx, boss, player);
    else if (this.exposed) ChainArt.slack(ctx, boss, player, boss.radius + player.radius + this.settings.pull.gap);
    if (shot) ChainArt.shot(ctx, boss, shot);
    if (snapped) ChainArt.snap(ctx, boss, snapped);
  }

  renderLabels(ctx) {
    if (this.exposed) SkillPrompt.render(ctx, this.boss, this.player, 'attack');
  }
}
