import { EnemyBrain } from '../../ai/EnemyBrain.js';
import { Easing } from '../../cinematics/Easing.js';
import { CONFIG } from '../../data/config.js';
import { GraspArt } from '../../render/zen/GraspArt.js';
import { CombatSystem } from '../../systems/CombatSystem.js';
import { WallThrow } from './WallThrow.js';
import { ZenSkill } from './ZenSkill.js';

const DIRECTIONS = 24;

export class Grasp extends ZenSkill {
  constructor(boss, settings) {
    super(boss, settings);
    this.gesture = null;
    this.held = null;
  }

  get grips() {
    return true;
  }

  get remaining() {
    return Math.max(0, this.settings.hold.time - this.boss.scriptTime);
  }

  strike(clock, world) {
    const { boss, settings } = this;
    const { player } = world;
    this.gesture = { kind: 'reach', at: boss.time, angle: boss.angle };
    boss.attackVoice('grasp', world);
    if (!player.alive || !CombatSystem.circleInLane(boss, boss.angle, settings, player)) {
      CombatSystem.resolveMiss(settings.type, player, { clock, world, reaches: (spot) => CombatSystem.circleInLane(boss, boss.angle, settings, spot) });
      return;
    }
    const { outcome } = CombatSystem.resolveHit(boss, player, { attackType: settings.type, clock, world, multiplier: settings.share, effects: CONFIG.combat.hitEffects.normal });
    if (outcome === 'hit' && player.alive) this.hold(clock, world);
  }

  hold(clock, world) {
    const { boss } = this;
    const { time, margin } = this.settings.hold;
    const { player, map } = world;
    const spot = map.inset(boss, margin);
    const from = Math.atan2(player.y - boss.y, player.x - boss.x);
    this.gesture = null;
    this.held = { player, from, reach: Math.hypot(player.x - boss.x, player.y - boss.y), spot, turn: this.turnToWall(spot, from, player, map), tried: false, cued: false };
    player.seize(this);
    player.guard(clock, time);
    boss.startScript('grasp', world);
    world.sound('graspCatch', { at: player });
    world.playHeavyImpact({ hitStop: CONFIG.combat.wallSlam.hitStop, shake: CONFIG.combat.wallSlam.shake });
  }

  turnToWall(spot, from, player, map) {
    const { distance, flight, turn: [least, most] } = this.settings.hold;
    const wallAt = (angle) => map.edgeDistance({ x: spot.x + Math.cos(angle) * distance, y: spot.y + Math.sin(angle) * distance }, angle, player.radius);
    const side = Math.random() < 0.5 ? 1 : -1;
    const turns = Array.from({ length: DIRECTIONS }, (_, index) => (side * (least + (most - least) * (index / (DIRECTIONS - 1))) * Math.PI) / 180);
    return turns.reduce((best, option) => (Math.abs(wallAt(from + option) - flight) < Math.abs(wallAt(from + best) - flight) ? option : best));
  }

  run(dt, clock, world) {
    const { boss, held } = this;
    if (!held) return;
    const { player } = held;
    const { time, distance, settle } = this.settings.hold;
    if (!player.alive || player.captor !== this) {
      this.cancel();
      boss.finishScript();
      return;
    }
    const share = Easing.clamp01(boss.scriptTime / settle);
    const angle = held.from + held.turn * Easing.clamp01(boss.scriptTime / time) ** 2;
    boss.x += (held.spot.x - boss.x) * share;
    boss.y += (held.spot.y - boss.y) * share;
    boss.angle = EnemyBrain.angleDiff(angle, 0);
    const reach = held.reach + (distance - held.reach) * Easing.out(share);
    Object.assign(player, { x: boss.x + Math.cos(angle) * reach, y: boss.y + Math.sin(angle) * reach });
    world.map.resolveCircle(player);
    if (!held.cued && this.remaining <= CONFIG.combat.flashDuration) {
      held.cued = true;
      world.sound('goldCue', { at: player });
    }
    if (this.remaining <= 0) this.fling(angle, clock, world);
  }

  onStruggle(clock, world) {
    const { held } = this;
    if (!held || held.tried) return;
    held.tried = true;
    if (held.cued) {
      this.breakFree(clock, world);
      return;
    }
    held.player.showFeedback('Too early!', CONFIG.theme.whiff, clock);
    world.sound('guardWhiff');
  }

  breakFree(clock, world) {
    const { boss } = this;
    const { player } = this.held;
    const { free } = this.settings;
    const direction = CombatSystem.directionBetween(boss, player);
    player.rewardDefense(clock, world);
    player.guard(clock, free.guard);
    player.startForcedMove(clock, direction, free.push);
    player.showFeedback('Broke free!', CONFIG.theme.telegraph.gold, clock);
    world.sound('graspBreak', { at: player });
    world.playDefenseFeedback(player, false);
    boss.reel(free.stun);
  }

  fling(angle, clock, world) {
    const { boss, settings } = this;
    const { player } = this.held;
    this.held = null;
    this.gesture = { kind: 'release', at: boss.time, angle };
    boss.startSquash(angle, CONFIG.combat.stun.onset.squash);
    new WallThrow(boss, player, angle, {
      attackType: settings.type,
      share: settings.share,
    }).start(clock, world);
    boss.finishScript();
  }

  cancel() {
    if (!this.held) return;
    const { player } = this.held;
    player.letGo(this);
    this.held = null;
    this.gesture = { kind: 'shatter', at: this.boss.time, x: player.x, y: player.y };
  }

  renderWindup(ctx) {
    GraspArt.windup(ctx, this.boss, this.settings);
  }

  render(ctx) {
    if (this.held) GraspArt.palm(ctx, this.boss, this.held, this.settings);
    else if (this.gesture) GraspArt.gesture(ctx, this.boss, this.settings, this.gesture);
  }

  renderOver(ctx) {
    if (this.held) GraspArt.fingers(ctx, this.boss, this.held, this.remaining);
  }

  renderLabels(ctx) {
    if (this.held) GraspArt.prompt(ctx, this.boss, this.held);
  }
}
