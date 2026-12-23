import { CONFIG } from '../data/config.js';
import { BOSS_AI } from '../data/dungeonBosses.js';
import { BossHabits } from './BossHabits.js';
import { EnemyBrain } from './EnemyBrain.js';

const UNFEINTED = ['skill', 'surge'];

export class BossBrain extends EnemyBrain {
  constructor(enemy, profile) {
    super(enemy, profile);
    this.habits = new BossHabits(enemy);
    this.combo = null;
    this.step = 0;
    this.lastCombo = null;
    this.restUntil = 0;
    this.stepStartedAt = 0;
    this.signatureAt = null;
    this.surgeAt = this.surgePace.first;
    this.circleSide = 1;
  }

  get surgePace() {
    return { ...BOSS_AI.surge, ...this.enemy.moves.surge?.pace };
  }

  observe(player, dt) {
    this.habits.watch(player, dt);
  }

  engage(dt, seen, distance, world) {
    const { enemy } = this;
    this.turnFacing(seen, dt);
    if (world.player.isStaggered(world.game.clock)) this.restUntil = Math.max(this.restUntil, enemy.time + BOSS_AI.mercy);
    if (enemy.time < this.restUntil) {
      this.reposition(dt, seen, distance, world);
      return;
    }
    if (!this.combo) this.begin(this.pickCombo(seen, distance, world));
    const { move: id, hold = 0 } = BossBrain.entry(this.combo.moves[this.step]);
    const { reach, blind = false } = enemy.moves[id];
    const waited = enemy.time - this.stepStartedAt;
    const ready = distance <= reach && (blind || enemy.hasClearShot(seen, world));
    if (!ready && waited < (enemy.rules.patience ?? BOSS_AI.patience)) {
      this.approach.step(dt, seen, enemy.radius, world);
      return;
    }
    if (this.heavyDodge.pendingAt !== null) return;
    const next = this.reaching(id, distance);
    const feint = !UNFEINTED.includes(enemy.moves[next].style) && this.feint.roll(false);
    this.mode = feint ? 'feint' : 'attack';
    enemy.perform(next, hold, world, { feint });
  }

  reaching(id, distance) {
    const { reach, instead } = this.enemy.moves[id];
    return distance <= reach || !instead ? id : this.reaching(instead, distance);
  }

  static entry(step) {
    return typeof step === 'string' ? { move: step } : step;
  }

  begin(combo) {
    this.combo = combo;
    this.step = 0;
    this.stepStartedAt = this.enemy.time;
  }

  pickCombo(seen, distance, world) {
    return this.signature() ?? this.surge(distance, world) ?? this.weighCombos(this.facts(seen, distance, world));
  }

  signature() {
    const { enemy } = this;
    const { time, kit, phase, rules } = enemy;
    if (!kit.signature) return null;
    this.signatureAt ??= time + rules.signatureFirst;
    if (time < this.signatureAt) return null;
    this.signatureAt = time + kit.signature.cooldown * rules.tempo;
    const { moves, enraged, combined } = kit.signature;
    return { intent: 'signature', moves: enemy.combined ? combined : phase > 1 ? enraged : moves };
  }

  surge(distance, world) {
    const { enemy } = this;
    const { surge } = enemy.moves;
    if (!surge || enemy.time < this.surgeAt || distance > (surge.within ?? Infinity) || !enemy.isQuiet(world)) return null;
    this.surgeAt = enemy.time + this.surgePace.cooldown;
    return { intent: 'surge', moves: ['surge'] };
  }

  weighCombos(facts) {
    const { kit, phase, rules } = this.enemy;
    const suitWeight = rules.suitWeight ?? BOSS_AI.suitWeight;
    const options = kit.combos.filter((combo) => combo !== this.lastCombo && (combo.phase ?? 1) <= phase && this.canUse(combo));
    const weights = options.map((combo) => combo.weight * this.appeal(combo) * (combo.suits.some((fact) => facts.has(fact)) ? suitWeight : 1));
    let roll = Math.random() * weights.reduce((sum, weight) => sum + weight, 0);
    this.lastCombo = options.find((_, index) => (roll -= weights[index]) < 0) ?? options[0];
    return this.lastCombo;
  }

  canUse() {
    return true;
  }

  appeal() {
    return 1;
  }

  facts(seen, distance, world) {
    const { near, corner } = BOSS_AI.room;
    const { width, height } = world.map;
    const facts = new Set(this.habits.active());
    if (distance < this.enemy.radius + near) facts.add('near');
    if (!this.enemy.hasClearShot(seen, world)) facts.add('hidden');
    if (Math.min(seen.x, width - seen.x) < corner && Math.min(seen.y, height - seen.y) < corner) facts.add('cornered');
    return facts;
  }

  reposition(dt, seen, distance, world) {
    const { enemy } = this;
    const { edge, spacing } = BOSS_AI.room;
    const { width, height, center } = world.map;
    this.mode = 'reposition';
    const pinned = Math.min(enemy.x, width - enemy.x, enemy.y, height - enemy.y) < enemy.radius + edge;
    const toPlayer = Math.atan2(seen.y - enemy.y, seen.x - enemy.x);
    const drift = distance > spacing ? 0.9 : 1.7;
    const angle = pinned ? Math.atan2(center.y - enemy.y, center.x - enemy.x) : toPlayer + this.circleSide * drift;
    this.steer(angle, this.moveSpeed(world, this.settings.strafeSpeed), dt, world);
  }

  get midCombo() {
    return this.combo !== null && this.step + 1 < this.combo.moves.length;
  }

  get opening() {
    const { opening = BOSS_AI.pause.opening, tempo } = this.enemy.rules;
    return opening * tempo;
  }

  advance() {
    if (this.midCombo) {
      this.step++;
      const pause = (this.combo.link ?? BOSS_AI.pause.link) * this.enemy.rules.tempo;
      this.stepStartedAt = this.enemy.time + pause;
      return pause;
    }
    const { opening } = this;
    this.rest(opening);
    return opening;
  }

  rest(opening) {
    const [min, max] = BOSS_AI.pause.rest;
    const { time, rules } = this.enemy;
    this.combo = null;
    this.circleSide = Math.random() < 0.5 ? 1 : -1;
    this.restUntil = time + opening + (min + Math.random() * (max - min)) * rules.tempo;
  }

  afterFeint() {
    this.enemy.planAttack();
    this.stepStartedAt = this.enemy.recoveryEndsAt;
  }

  interrupted() {
    this.combo = null;
    this.restUntil = Math.max(this.restUntil, this.enemy.time + CONFIG.combat.flashDuration);
  }
}
