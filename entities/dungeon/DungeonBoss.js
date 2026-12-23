import { BossBrain } from '../../ai/BossBrain.js';
import { BOSS_VOICES } from '../../data/bossSounds.js';
import { CONFIG } from '../../data/config.js';
import { BOSS_BREAK, BOSS_PHASE, BOSS_RANKS, DUNGEON_BOSSES } from '../../data/dungeonBosses.js';
import { DUNGEON_TEXT } from '../../data/dungeonText.js';
import { BossBody } from '../../render/bosses/BossBody.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { OutlinedText } from '../../ui/OutlinedText.js';
import { Enemy } from '../Enemy.js';
import { Projectile } from '../Projectile.js';
import { BreakGauge } from './BreakGauge.js';

export class DungeonBoss extends Enemy {
  constructor(...parameters) {
    super(...parameters);
    this.rules = BOSS_RANKS.B;
    this.phase = 1;
    this.gauge = new BreakGauge();
    this.hazards = [];
    this.script = null;
    this.hold = 0;
    this.collapseEndsAt = -Infinity;
    this.showsHpBar = false;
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

  get fearless() {
    return true;
  }

  get controlShare() {
    return CONFIG.boss.controlShare;
  }

  get combined() {
    return this.rules.combined && this.phase > 1;
  }

  get collapsed() {
    return this.state === 'staggered' && this.time < this.collapseEndsAt;
  }

  get collapseLeft() {
    return this.collapsed ? (this.collapseEndsAt - this.time) / BOSS_BREAK.collapse : 0;
  }

  createBrain() {
    return new BossBrain(this, this.kit.brain);
  }

  setRank(rank) {
    this.rules = BOSS_RANKS[rank];
  }

  planAttack() {
    this.attackStyle = null;
    this.attackType = 'normal';
    this.brain?.resetPlan();
  }

  attackSettings() {
    return this.move;
  }

  projectileSpeed() {
    return this.move.speed;
  }

  tooCloseForColoredProjectile() {
    return false;
  }

  isQuiet(world) {
    return this.hazards.every((hazard) => hazard.landed !== false) && !world.projectiles.some((projectile) => projectile.owner === this);
  }

  perform(id, hold, world) {
    this.moveId = id;
    this.move = this.moves[id];
    this.hold = hold;
    this.attackType = this.move.type;
    this.attackStyle = this.move.style;
    if (this.move.script) this.startScript(this.move.script, world);
    else this.beginWindup();
  }

  windupTime() {
    const { windup, type } = this.move;
    return windup * (type === 'normal' ? this.rules.tempo : 1) + this.hold;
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
    if (this.script.name === 'roar') this.updateRoar();
    else this.runScript(dt, world.game.clock, world);
  }

  runScript() {}

  finishScript() {
    this.script = null;
    this.startRecovery();
  }

  startRoar(world) {
    this.phase = 2;
    this.hazards = this.hazards.filter((hazard) => hazard.landed !== false);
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
    if (this.phase > 1 || this.rules.phases < 2 || this.hp > this.maxHp * BOSS_PHASE.at) return false;
    this.startRoar(world);
    return true;
  }

  update(dt, clock, world) {
    const before = this.time;
    super.update(dt, clock, world);
    const step = this.time - before;
    if (!this.alive || step <= 0) return;
    this.brain.observe(world.player, step);
    this.hazards.forEach((hazard) => hazard.update(step, clock, world));
    this.hazards = this.hazards.filter((hazard) => hazard.alive);
    if (this.collapsed) {
      this.gauge.seen = null;
      return;
    }
    this.gauge.watch(world.player, this.time);
    if (this.gauge.full && !this.intangible) this.collapse(world);
  }

  collapse(world) {
    const { collapse, vulnerable, color, burst } = BOSS_BREAK;
    this.gauge.reset();
    this.script = null;
    this.hazards = this.hazards.filter((hazard) => hazard.landed !== false);
    this.collapseEndsAt = this.time + collapse;
    this.startStun(collapse);
    this.planAttack();
    this.vulnerable = { bonus: vulnerable, until: this.collapseEndsAt };
    this.brain.interrupted();
    world.sound('bossBreak', { at: this });
    world.effects.ring(this.x, this.y, color, burst.ring);
    world.effects.sparks(this.x, this.y, this.kit.colors.glow, burst.sparks);
    world.camera.shake(burst.shake);
  }

  struck(attackType, clock, world) {
    super.struck(attackType, clock, world);
    if (attackType === 'heavy' && !this.collapsed) this.gauge.add('heavy', this.time);
  }

  onSurgeBroken() {
    this.gauge.add('strikeBack', this.time);
    this.brain.interrupted();
  }

  applyStagger(clock, duration, options) {
    if (this.state === 'staggered' || this.state === 'busy' || this.intangible) return;
    super.applyStagger(clock, duration, options);
    this.brain.interrupted();
  }

  applyParryStagger() {
    if (this.state === 'staggered' || this.state === 'busy' || this.brain.midCombo) return;
    super.applyParryStagger();
    this.brain.interrupted();
  }

  startRecovery() {
    this.state = 'recovery';
    this.recoveryEndsAt = this.time + this.brain.advance();
    this.planAttack();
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

  fireProjectile(world) {
    const { count = 1, spreadDegrees = 0, speed, radius, range } = this.move;
    for (let index = 0; index < count; index++) {
      const angle = this.angle + ((index - (count - 1) / 2) * spreadDegrees * Math.PI) / 180;
      world.projectiles.push(new Projectile({
        x: this.x + Math.cos(angle) * this.radius,
        y: this.y + Math.sin(angle) * this.radius,
        angle,
        speed,
        radius,
        lifetime: range / speed,
        owner: this,
        hits: 'player',
        color: this.kit.colors.shot,
        attackType: this.attackType,
      }));
    }
  }

  glideTo(point, dt, duration) {
    const share = Math.min(1, dt / Math.max(dt, duration - this.scriptTime));
    this.x += (point.x - this.x) * share;
    this.y += (point.y - this.y) * share;
  }

  slowFor(entity) {
    return Math.max(0, ...this.hazards.map((hazard) => hazard.slowFor?.(entity) ?? 0));
  }

  bodyColor(clock) {
    if (clock < this.hitFlashUntil) return CONFIG.theme.hitFlash;
    return this.phase > 1 ? this.kit.colors.rage : this.tier.color;
  }

  render(ctx, clock) {
    this.hazards.forEach((hazard) => hazard.render(ctx));
    this.renderScript(ctx, clock);
    super.render(ctx, clock);
  }

  renderScript() {}

  paintBody(ctx, pose, body, clock) {
    BossBody.under(ctx, this, body, clock);
    super.paintBody(ctx, pose, body, clock);
    BossBody.over(ctx, this, body, clock);
  }

  renderStatus() {}

  renderLabels(ctx, simple) {
    if (!this.collapsed) return;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    OutlinedText.render(ctx, TutorialText.pick(DUNGEON_TEXT.broken, simple), this.x, this.y + this.radius + BOSS_BREAK.label.drop, BOSS_BREAK.label.size);
  }
}
