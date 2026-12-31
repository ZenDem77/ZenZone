import { BossBrain } from '../../ai/BossBrain.js';
import { ARENA_STUN } from '../../data/arena.js';
import { BOSS_VOICES } from '../../data/bossSounds.js';
import { CONFIG } from '../../data/config.js';
import { BOSS_BREAK, BOSS_PHASE, BOSS_RANKS, DUNGEON_BOSSES } from '../../data/dungeonBosses.js';
import { DUNGEON_TEXT } from '../../data/dungeonText.js';
import { BossBody } from '../../render/bosses/BossBody.js';
import { FriendArt } from '../../render/zen/FriendArt.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { OutlinedText } from '../../ui/OutlinedText.js';
import { BossBase } from '../BossBase.js';
import { BreakGauge } from './BreakGauge.js';

export class DungeonBoss extends BossBase {
  constructor(...parameters) {
    super(...parameters);
    this.rules = BOSS_RANKS.B;
    this.phase = 1;
    this.gauge = new BreakGauge();
    this.collapseEndsAt = -Infinity;
    this.collapseTime = BOSS_BREAK.collapse;
    this.stun = null;
    this.caller = null;
    this.presence = 1;
  }

  answerTo(caller) {
    this.caller = caller;
    this.damageValue = caller.damageValue;
    this.weakestHit = caller.weakestHit;
  }

  landHit(world, hit) {
    super.landHit(world, hit);
    if (hit?.amount > 0) world.noteBossHit?.(hit.moveId);
    if (this.caller) this.caller.hitsLanded++;
  }

  get kit() {
    return DUNGEON_BOSSES[this.tierId];
  }

  get moves() {
    return this.kit.moves;
  }

  get voices() {
    return BOSS_VOICES[this.tierId];
  }

  get soundBeds() {
    return [this.voices.presence];
  }

  voice(name, world) {
    world.sound(name, { at: this });
  }

  get announced() {
    if (this.state !== 'windup' || !this.move?.name) return null;
    const { name, type, lands = type } = this.move;
    return { name, type: lands, at: this.windupStartedAt, fires: this.hitAt };
  }

  windupVoice(world) {
    const sounds = this.voices.moves[this.moveId];
    if (sounds) this.voice(sounds[0], world);
    else super.windupVoice(world);
  }

  attackVoice(name, world) {
    this.voice(this.voices.moves[this.moveId][1], world);
  }

  lungeVoice(world) {
    this.attackVoice('enemyLunge', world);
  }

  impactVoice(world) {
    world.sound(this.voices.impact, { at: world.player });
  }

  get shotColor() {
    return this.kit.colors.shot;
  }

  get foolable() {
    return super.foolable && !this.caller;
  }

  get combined() {
    return this.rules.combined && this.phase > 1;
  }

  get collapsed() {
    return this.state === 'staggered' && this.time < this.collapseEndsAt;
  }

  get collapseLeft() {
    return this.collapsed ? Math.min(1, (this.collapseEndsAt - this.time) / this.collapseTime) : 0;
  }

  createBrain() {
    return new BossBrain(this, this.kit.brain);
  }

  setRank(rank) {
    this.rules = BOSS_RANKS[rank];
  }

  attackSettings() {
    return this.move;
  }

  windupTime() {
    const { windup, type } = this.move;
    return windup * (type === 'normal' ? this.rules.tempo : 1) + this.hold;
  }

  updateAction(dt, world) {
    if (this.script.name === 'roar') this.updateRoar();
    else super.updateAction(dt, world);
  }

  startRoar(world) {
    this.phase = 2;
    this.clearHazards();
    this.brain.combo = null;
    this.startScript('roar', world);
    this.voice(this.voices.roar, world);
    world.camera.shake(BOSS_PHASE.shake);
    world.effects.ring(this.x, this.y, this.kit.colors.glow, BOSS_PHASE.ring);
    this.brain.signatureAt = this.time;
  }

  updateRoar() {
    if (this.scriptTime < BOSS_PHASE.roar) return;
    this.script = null;
    this.state = 'chasing';
  }

  startAction(world) {
    if (this.stun && this.gauge.full) return false;
    if (this.phase > 1 || this.rules.phases < 2 || this.hp > this.maxHp * BOSS_PHASE.at) return false;
    this.startRoar(world);
    return true;
  }

  update(dt, clock, world) {
    const before = this.time;
    if (!this.collapsed) this.gauge.watchBoss(this);
    this.stun?.update(dt, clock, world);
    super.update(dt, clock, world);
    if (!this.alive || this.time <= before) return;
    if (this.stun?.active && !this.collapsed) this.stun.end(world);
    if (this.collapsed) {
      this.gauge.seen = null;
      return;
    }
    this.gauge.watch(world.player, this.time);
    if (this.gauge.full && !this.intangible) this.collapse(world);
  }

  endure(dt, clock, world) {
    this.stun?.update(dt, clock, world);
    super.endure(dt, clock, world);
    if (this.stun?.active && !this.collapsed) this.stun.end(world);
    if (this.collapsed) this.gauge.seen = null;
  }

  collapse(world, seconds = this.stun?.time ?? BOSS_BREAK.collapse) {
    const { vulnerable, color, burst } = BOSS_BREAK;
    this.gauge.reset();
    this.script = null;
    this.clearHazards();
    this.collapseTime = seconds;
    this.collapseEndsAt = this.time + seconds;
    this.startStun(seconds);
    this.planAttack();
    this.vulnerable = { bonus: vulnerable, until: this.collapseEndsAt };
    this.brain.interrupted();
    world.sound('bossBreak', { at: this });
    world.effects.ring(this.x, this.y, color, burst.ring);
    world.effects.sparks(this.x, this.y, this.kit.colors.glow, burst.sparks);
    world.camera.shake(burst.shake);
    this.stun?.begin(world);
  }

  applyKnockback(direction, settings) {
    if (!this.stun?.active) super.applyKnockback(direction, settings);
  }

  trembleOffset() {
    if (!this.stun?.trembling) return super.trembleOffset();
    const { rate, size: [least, most] } = ARENA_STUN.shiver;
    const size = most - ((most - least) * this.stun.left) / ARENA_STUN.tremble;
    return { x: Math.sin(this.time * rate) * size, y: Math.cos(this.time * rate * 1.37) * size * 0.5 };
  }

  struck(attackType, clock, world, countsAs) {
    super.struck(attackType, clock, world, countsAs);
    if (attackType !== 'parry' && !this.collapsed) this.gauge.add(attackType, this.time);
  }

  onSurgeBroken() {
    this.gauge.add('strikeBack', this.time);
    this.brain.interrupted();
  }

  applyStagger(clock, duration, options) {
    if (this.state === 'staggered' || this.state === 'busy' || this.intangible) return;
    super.applyStagger(clock, duration, options);
  }

  applyParryStagger(duration) {
    if (this.state === 'staggered' || this.state === 'busy' || this.brain.midCombo) return;
    super.applyParryStagger(duration);
  }

  strike(clock, world) {
    if (this.state !== 'windup') return;
    if (this.attackStyle !== 'cast') {
      super.strike(clock, world);
      return;
    }
    this.attackVoice('cast', world);
    this[this.move.cast](world);
  }

  slowFor(entity) {
    return Math.max(0, ...this.hazards.map((hazard) => hazard.slowFor?.(entity) ?? 0));
  }

  bodyColor(clock) {
    if (clock < this.hitFlashUntil) return CONFIG.theme.hitFlash;
    return this.phase > 1 ? this.kit.colors.rage : this.tier.color;
  }

  paintBody(ctx, pose, body, clock) {
    if (this.caller) FriendArt.echo(ctx, body, this.presence, (layer) => this.paintWhole(layer, pose, body, clock));
    else this.paintWhole(ctx, pose, body, clock);
  }

  paintWhole(ctx, pose, body, clock) {
    BossBody.under(ctx, this, body, clock);
    super.paintBody(ctx, pose, body, clock);
    BossBody.over(ctx, this, body, clock);
    if (this.caller) super.renderFace(ctx, clock, body);
  }

  renderFace(ctx, clock, body) {
    if (!this.caller) super.renderFace(ctx, clock, body);
  }

  renderStatus() {}

  renderLabels(ctx, simple) {
    if (!this.collapsed || this.stun?.age > ARENA_STUN.label) return;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    OutlinedText.render(ctx, TutorialText.pick(DUNGEON_TEXT.broken, simple), this.x, this.y + this.radius + BOSS_BREAK.label.drop, BOSS_BREAK.label.size);
  }
}
