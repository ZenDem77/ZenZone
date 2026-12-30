import { ApexBrain } from '../ai/ApexBrain.js';
import { ZenExpression } from '../ai/ZenExpression.js';
import { ZEN_LOOK } from '../data/zenFaces.js';
import { BossBrain } from '../ai/BossBrain.js';
import { CONFIG } from '../data/config.js';
import { BOSS_PHASE } from '../data/dungeonBosses.js';
import { ENEMY_PROFILES } from '../data/enemies.js';
import { ZEN_KITS, ZEN_MOVES } from '../data/zen.js';
import { ZEN_VOICES } from '../data/zenSounds.js';
import { CollapseArt } from '../render/zen/CollapseArt.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { StatSystem } from '../systems/StatSystem.js';
import { ClearSpot } from '../ui/ClearSpot.js';
import { BossBase } from './BossBase.js';
import { Grasp } from './zen/Grasp.js';
import { OldFriends } from './zen/OldFriends.js';
import { Rally } from './zen/Rally.js';
import { RiftChain } from './zen/RiftChain.js';
import { Swap } from './zen/Swap.js';
import { WallThrow } from './zen/WallThrow.js';
import { ZenUltimate } from './zen/ZenUltimate.js';

const MINDS = { planner: BossBrain, apex: ApexBrain };
const SKILLS = { grasp: Grasp, chain: RiftChain, rally: Rally, swap: Swap, friends: OldFriends };

export class Boss extends BossBase {
  constructor(x, y, difficulty = 1) {
    const settings = CONFIG.boss;
    const tier = StatSystem.enemyTier('boss', {
      name: settings.name,
      sides: settings.sides,
      radius: settings.radius,
      color: settings.color,
      outline: settings.outline,
      light: settings.light,
      face: settings.face,
      moveSpeed: settings.moveSpeed,
      windups: settings.windups,
      recovery: settings.recovery,
      detectionRange: Infinity,
      exp: 0,
      kit: ZEN_KITS[difficulty] ?? null,
    }, StatSystem.zenStatLevel(difficulty), difficulty);
    super('boss', tier, StatSystem.zenLevel(difficulty), x, y, settings.behavior);
    this.settings = settings;
    this.difficulty = difficulty;
    this.lastAttackKey = null;
    this.normalsSinceRed = 0;
    this.redsSinceGold = 0;
    this.moveId = null;
    this.move = null;
    this.weakPoint = null;
    this.blast = null;
    this.restedAt = {};
    this.skills = Object.fromEntries(Object.entries(SKILLS).filter(([id]) => this.moves[id]).map(([id, Skill]) => [id, new Skill(this, this.moves[id])]));
    this.ultimate = this.kit?.ultimate ? new ZenUltimate(this, this.kit.ultimate) : null;
    if (this.ultimate) this.skills.worldEnd = this.ultimate;
    this.peaceful = false;
    this.leastHp = 0;
    this.spent = null;
    this.expression = new ZenExpression(this);
  }

  get grieving() {
    return !this.peaceful && this.difficulty === CONFIG.difficulty.levels.length && this.phase === 2;
  }

  get calling() {
    const echo = this.skills.friends?.echo;
    return Boolean(echo) && echo.age < ZEN_LOOK.callTime;
  }

  get kit() {
    return this.tier.kit;
  }

  get rules() {
    return this.kit.rules;
  }

  get moves() {
    return this.kit?.moves ?? ZEN_MOVES;
  }

  get casting() {
    return this.attackStyle === 'skill';
  }

  get foolable() {
    return super.foolable && !this.casting && !this.ultimate?.casting;
  }

  get awaiting() {
    return Object.values(this.skills).some((skill) => skill.pending);
  }

  get hitShare() {
    return this.move?.share ?? 1;
  }

  get surgeSettings() {
    return { ...super.surgeSettings, ...this.move };
  }

  isRested(id) {
    return this.time >= (this.restedAt[id] ?? 0);
  }

  isUnseen(id) {
    return this.moves[id].rest !== undefined && !(id in this.restedAt);
  }

  get phase() {
    return this.hp <= this.maxHp * BOSS_PHASE.at ? 2 : 1;
  }

  createBrain() {
    if (!this.kit) return super.createBrain();
    return new MINDS[this.kit.mind](this, ENEMY_PROFILES.boss);
  }

  attackSettings() {
    if (this.casting || this.attackStyle === 'surge') return this.move;
    if (this.attackType === 'gold' && this.attackStyle === 'slash') return this.behavior.goldSlash;
    if (this.attackType === 'gold' && this.attackStyle === 'projectile') return this.behavior.goldProjectile;
    return this.behavior[this.attackStyle];
  }

  styleOf(move, world) {
    const { x, y } = this.quarry(world);
    return move.style ?? this.goldStyleFor(Math.hypot(x - this.x, y - this.y));
  }

  windupTime() {
    return (this.move?.windup ?? super.windupTime()) + this.hold;
  }

  perform(id, hold, world, options) {
    super.perform(id, hold, world, options);
    if (this.move.rest) this.restedAt[id] = this.time + this.move.rest;
    if (this.casting) this.skills[id].prepare(world);
  }

  isFlashing() {
    return this.move?.cue !== false && super.isFlashing();
  }

  goldHitIn(player) {
    const own = this.casting ? Infinity : super.goldHitIn(player);
    return Math.min(own, ...this.hazards.map((hazard) => hazard.goldHitIn?.(player) ?? Infinity));
  }

  windupVoice(world) {
    const voice = ZEN_VOICES[this.moveId];
    if (voice) world.sound(voice[0], { at: this });
    else super.windupVoice(world);
  }

  attackVoice(name, world) {
    const voice = this.casting ? ZEN_VOICES[name] : null;
    if (voice) world.sound(voice[1], { at: this });
    else super.attackVoice(name, world);
  }

  surgeVoice(world) {
    world.sound(ZEN_VOICES.surge[1], { at: this });
  }

  update(dt, clock, world) {
    const before = this.time;
    if (this.alive) this.ultimate?.watch(world);
    super.update(dt, clock, world);
    if (this.alive && this.surge) this.drawIn(world.player, this.time - before, clock);
  }

  pin(holder, clock, world) {
    this.dropSkills();
    super.pin(holder, clock, world);
  }

  endure(dt, clock, world) {
    if (this.alive) this.ultimate?.watch(world);
    super.endure(dt, clock, world);
  }

  mourn(player, dt) {
    this.expression.snap(player);
    const away = Math.atan2(this.y - player.y, this.x - player.x);
    const left = Math.atan2(Math.sin(away - this.angle), Math.cos(away - this.angle));
    this.angle += Math.sign(left) * Math.min(Math.abs(left), ZEN_LOOK.turnRate * dt);
  }

  drawIn(player, dt, clock) {
    const { speed, near } = this.move.pull;
    const room = Math.hypot(player.x - this.x, player.y - this.y) - near;
    if (!player.alive || player.forcedMove || player.isDashing(clock) || room <= 0) return;
    player.move(CombatSystem.directionBetween(player, this), Math.min(room, speed * dt));
  }

  startAction(world) {
    return this.ultimate?.begin(world) ?? false;
  }

  runScript(dt, clock, world) {
    this.skills[this.script.name].run(dt, clock, world);
  }

  strike(clock, world) {
    this.weakPoint = null;
    if (this.casting) this.skills[this.moveId].strike(clock, world);
    else super.strike(clock, world);
  }

  struck(attackType, clock, world) {
    super.struck(attackType, clock, world);
    if (!['beast', 'burst'].includes(attackType)) this.weakPoint?.onStruck(clock, world);
  }

  releaseSurge(clock, world) {
    this.blast = { x: this.x, y: this.y, at: this.time };
    super.releaseSurge(clock, world);
  }

  onSurgeBroken() {
    this.brain.interrupted({ parried: true });
  }

  onSurgeHit(clock, world) {
    const { player } = world;
    const { x, y } = CombatSystem.directionBetween(this, player);
    new WallThrow(this, player, Math.atan2(y, x), { attackType: 'blue', share: this.move.share }).start(clock, world);
  }

  catchBreath(duration) {
    this.state = 'recovery';
    this.recoveryEndsAt = this.time + duration;
    this.planAttack();
    this.brain.rest(duration);
  }

  applyStagger(clock, duration, options) {
    if (!this.ultimate?.casting) super.applyStagger(clock, duration, options);
  }

  applyKnockback(direction, settings) {
    if (!this.ultimate?.casting) super.applyKnockback(direction, settings);
  }

  reel(duration) {
    this.startStun(duration, 'gold');
    this.planAttack();
    this.brain.interrupted({ parried: true });
  }

  startStun(duration, type) {
    this.dropSkills();
    super.startStun(duration, type);
  }

  cancelAttack() {
    this.dropSkills();
    super.cancelAttack();
  }

  dropSkills() {
    this.script = null;
    this.weakPoint = null;
    Object.values(this.skills).forEach((skill) => skill.cancel());
  }

  onDefeated() {
    this.dropSkills();
    this.hazards = [];
  }

  choosePlan(distance) {
    this.selectAttack(distance);
    return this.attackStyle;
  }

  goldStyleFor(distance) {
    return distance < this.settings.goldCloseRange ? 'slash' : 'projectile';
  }

  selectAttack(distance) {
    this.attackType = this.pickType(distance);
    this.attackStyle = this.pickStyle(this.attackType, distance);
  }

  pickType(distance) {
    const { typeWeights, redGuaranteeAfterNormals, goldGuaranteeAfterReds } = this.settings;
    if (this.redsSinceGold >= goldGuaranteeAfterReds) return 'gold';
    const goldRepeats = `gold-${this.goldStyleFor(distance)}` === this.lastAttackKey;
    const options = Object.entries(typeWeights).filter(([type]) => !(type === 'gold' && goldRepeats));
    const rolled = this.weightedPick(options);
    if (this.normalsSinceRed >= redGuaranteeAfterNormals && rolled !== 'gold') return 'red';
    return rolled;
  }

  pickStyle(type, distance) {
    if (type === 'gold') return this.goldStyleFor(distance);
    const pool = this.settings.attackPool[type];
    const fresh = pool.filter((style) => `${type}-${style}` !== this.lastAttackKey);
    const choices = fresh.length ? fresh : pool;
    return choices[Math.floor(Math.random() * choices.length)];
  }

  weightedPick(entries) {
    const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
    let roll = Math.random() * total;
    for (const [value, weight] of entries) {
      roll -= weight;
      if (roll < 0) return value;
    }
    return entries[entries.length - 1][0];
  }

  beginWindup(options = {}) {
    super.beginWindup(options);
    if (options.feint) return;
    this.lastAttackKey = `${this.attackType}-${this.attackStyle}`;
    if (this.attackType === 'normal') this.normalsSinceRed++;
    if (this.attackType === 'red') {
      this.normalsSinceRed = 0;
      this.redsSinceGold++;
    }
    if (this.attackType === 'gold') this.redsSinceGold = 0;
  }

  renderScript(ctx) {
    if (this.surge) CollapseArt.render(ctx, this, CONFIG.bossRoom);
    if (this.blast) CollapseArt.blast(ctx, { ...this.blast, age: this.time - this.blast.at });
    if (this.casting && this.state === 'windup') this.skills[this.moveId].renderWindup(ctx);
    Object.values(this.skills).forEach((skill) => skill.render(ctx));
  }

  renderOver(ctx) {
    Object.values(this.skills).forEach((skill) => skill.renderOver(ctx));
  }

  labelSpot() {
    const above = super.labelSpot();
    return ClearSpot.pick([above, { x: this.x, y: 2 * this.y - above.y }], CONFIG.enemyView.label.area);
  }

  renderStatus(ctx) {
    if (!this.skills.grasp?.held && !this.surge) super.renderStatus(ctx);
  }

  renderTelegraphArea(ctx) {
    if (!this.casting) super.renderTelegraphArea(ctx);
  }

  renderLabels(ctx, world) {
    Object.values(this.skills).forEach((skill) => skill.renderLabels(ctx, world));
  }
}
