import { ZenAnimator } from '../animation/ZenAnimator.js';
import { ApexBrain } from '../ai/ApexBrain.js';
import { ZenExpression } from '../ai/ZenExpression.js';
import { ZEN_LOOK } from '../data/zenFaces.js';
import { BossBrain } from '../ai/BossBrain.js';
import { CONFIG } from '../data/config.js';
import { BOSS_PHASE } from '../data/dungeonBosses.js';
import { ENEMY_PROFILES } from '../data/enemies.js';
import { ZEN_KITS, ZEN_MOVES } from '../data/zen.js';
import { ZEN_VOICES } from '../data/zenSounds.js';
import { STYLE_ART } from '../data/zenStyle.js';
import { CutArt } from '../render/zen/CutArt.js';
import { CollapseArt } from '../render/zen/CollapseArt.js';
import { TearArt } from '../render/zen/TearArt.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { StatSystem } from '../systems/StatSystem.js';
import { ClearSpot } from '../ui/ClearSpot.js';
import { BossBase } from './BossBase.js';
import { AllFour } from './zen/AllFour.js';
import { BrokenStars } from './zen/BrokenStars.js';
import { Grasp } from './zen/Grasp.js';
import { OldFriends } from './zen/OldFriends.js';
import { Rally } from './zen/Rally.js';
import { RiftChain } from './zen/RiftChain.js';
import { RiftStep } from './zen/RiftStep.js';
import { Stillness } from './zen/Stillness.js';
import { Swap } from './zen/Swap.js';
import { Tear } from './zen/Tear.js';
import { WallThrow } from './zen/WallThrow.js';
import { ZenUltimate } from './zen/ZenUltimate.js';

const MINDS = { planner: BossBrain, apex: ApexBrain };
const SKILLS = { grasp: Grasp, chain: RiftChain, rally: Rally, swap: Swap, friends: OldFriends, still: Stillness };
const ARTS = { step: RiftStep, stars: BrokenStars };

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
    this.tear = null;
    this.weakPoint = null;
    this.blast = null;
    this.restedAt = {};
    this.skills = Object.fromEntries(Object.entries(SKILLS).filter(([id]) => this.moves[id]).map(([id, Skill]) => [id, new Skill(this, this.moves[id])]));
    Object.values(this.moves).filter(({ art }) => ARTS[art]).forEach((move) => { this.skills[move.art] ??= new ARTS[move.art](this, move); });
    this.ultimate = this.kit?.ultimate ? new ZenUltimate(this, this.kit.ultimate) : null;
    if (this.ultimate) this.skills.worldEnd = this.ultimate;
    if (this.kit?.allFour) this.skills.allFour = new AllFour(this, this.kit.allFour);
    this.peaceful = false;
    this.leastHp = 0;
    this.spent = null;
    this.expression = new ZenExpression(this);
    this.struckAt = -Infinity;
    this.struckAs = null;
    if (this.styled) this.animator = new ZenAnimator();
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
    const { rules, late } = this.kit;
    return late && this.phase === 2 ? { ...rules, ...late } : rules;
  }

  get moves() {
    return this.kit?.moves ?? ZEN_MOVES;
  }

  get casting() {
    return this.attackStyle === 'skill';
  }

  get stepping() {
    return this.attackStyle === 'step';
  }

  get styled() {
    return this.kit?.mind === 'apex';
  }

  get striking() {
    return this.styled && this.time - this.struckAt < STYLE_ART.body.fierce;
  }

  get foolable() {
    return super.foolable && !this.casting && !this.ultimate?.casting;
  }

  get still() {
    return this.skills.still?.holding === true || (this.casting && this.moveId === 'still' && this.state === 'windup');
  }

  get remembering() {
    return this.skills.allFour?.casting === true;
  }

  get steady() {
    return Boolean(this.ultimate?.casting || this.skills.still?.guarded || this.skills.allFour?.casting);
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
    return this.hp <= this.maxHp * (this.kit?.phaseAt ?? BOSS_PHASE.at) ? 2 : 1;
  }

  createBrain() {
    if (!this.kit) return super.createBrain();
    return new MINDS[this.kit.mind](this, ENEMY_PROFILES.boss);
  }

  attackSettings() {
    if (this.casting || this.stepping || this.attackStyle === 'surge') return this.move;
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
    if (this.styled) this.faceToward(this.brain.fixedAim(this.quarry(world)));
    this.tear = this.tearFor(this.move);
    if (this.move.rest) this.restedAt[id] = this.time + this.move.rest;
    if (this.casting) this.skills[id].prepare(world);
    if (this.stepping) this.skills.step.prepare(world);
  }

  tearFor({ tear = null, lateTear = null }) {
    if (!['slash', 'step'].includes(this.attackStyle)) return null;
    return tear ?? (this.phase === 2 ? lateTear : null);
  }

  isFlashing() {
    return this.move?.cue !== false && super.isFlashing();
  }

  goldHitIn(player) {
    const own = this.casting || (this.stepping && !this.skills.step.reaches(player)) ? Infinity : super.goldHitIn(player);
    return Math.min(own, ...this.hazards.map((hazard) => hazard.goldHitIn?.(player) ?? Infinity));
  }

  windupVoice(world) {
    const voice = ZEN_VOICES[this.move?.voice ?? this.moveId];
    if (voice) world.sound(voice[0], { at: this });
    else super.windupVoice(world);
  }

  attackVoice(name, world) {
    const voice = this.casting ? ZEN_VOICES[name] : ZEN_VOICES[this.move?.voice];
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
    if (this.alive) this.skills.stars?.tick(world);
    if (this.alive) this.skills.allFour?.tick(this.time - before);
    if (this.alive && this.surge) this.drawIn(world.player, this.time - before, clock);
  }

  trackTarget(player, dt, world) {
    if (!this.styled) super.trackTarget(player, dt, world);
  }

  isQuiet(world) {
    return !this.skills.stars?.stars.length && super.isQuiet(world);
  }

  fireProjectile(world) {
    if (this.move?.art === 'stars') this.skills.stars.scatter(world);
    else super.fireProjectile(world);
  }

  slash(clock, world) {
    super.slash(clock, world);
    if (this.alive && this.tear && this.state !== 'staggered') this.hazards.push(new Tear(this, { ...this.tear, x: this.x, y: this.y, angle: this.angle }));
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
    return Boolean(this.ultimate?.begin(world) || this.skills.allFour?.begin(world));
  }

  runScript(dt, clock, world) {
    this.skills[this.script.name].run(dt, clock, world);
  }

  strike(clock, world) {
    this.weakPoint = null;
    this.struckAt = this.time;
    this.struckAs = this.attackType;
    if (this.casting) this.skills[this.moveId].strike(clock, world);
    else if (this.stepping) this.skills.step.strike(clock, world);
    else super.strike(clock, world);
  }

  struck(attackType, clock, world) {
    super.struck(attackType, clock, world);
    if (!['beast', 'burst'].includes(attackType)) this.weakPoint?.onStruck(clock, world, attackType);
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
    if (!this.steady) super.applyStagger(clock, duration, options);
  }

  applyKnockback(direction, settings) {
    if (!this.steady) super.applyKnockback(direction, settings);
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

  settle() {
    this.cancelAttack();
    this.hazards = [];
    this.squash = null;
    this.animator.clear();
    this.time += STYLE_ART.body.settled;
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
    if (this.state === 'windup' && ARTS[this.move?.art]) this.skills[this.move.art].renderWindup(ctx);
    Object.values(this.skills).forEach((skill) => skill.render(ctx));
  }

  cutShare(settings, late) {
    const { sweepDuration, visualDuration } = settings;
    return (sweepDuration + late) / (sweepDuration + visualDuration);
  }

  renderSlashSweep(ctx) {
    if (!this.styled) {
      super.renderSlashSweep(ctx);
      return;
    }
    if (this.state !== 'windup' || this.attackStyle !== 'slash') return;
    if (this.tear) TearArt.crack(ctx, this, this.tear, (this.time - this.windupStartedAt) / (this.hitAt - this.windupStartedAt));
    const settings = this.attackSettings();
    const share = this.cutShare(settings, this.time - this.hitAt);
    if (share > 0) CutArt.render(ctx, this, { settings, angle: this.angle, attackType: this.attackType }, share);
  }

  renderSlash(ctx) {
    if (!this.styled) super.renderSlash(ctx);
    else if (this.lastSlash && this.time < this.slashShownUntil) CutArt.render(ctx, this, this.lastSlash, this.cutShare(this.lastSlash.settings, this.lastSlash.settings.visualDuration - (this.slashShownUntil - this.time)));
  }

  renderFace(ctx, clock, spot) {
    const swallowed = this.stepping && this.state === 'windup' && this.time > this.hitAt - STYLE_ART.body.swallow / 2;
    if (!swallowed) super.renderFace(ctx, clock, spot);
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
    if (!this.casting && !this.stepping) super.renderTelegraphArea(ctx);
  }

  renderLabels(ctx, world) {
    Object.values(this.skills).forEach((skill) => skill.renderLabels(ctx, world));
  }
}
