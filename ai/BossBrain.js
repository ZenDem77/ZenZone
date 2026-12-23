import { CONFIG } from '../data/config.js';
import { BOSS_AI } from '../data/dungeonBosses.js';
import { BossHabits } from './BossHabits.js';
import { EnemyBrain } from './EnemyBrain.js';

export class BossBrain extends EnemyBrain {
  constructor(enemy, profile) {
    super(enemy, profile);
    this.habits = new BossHabits(enemy);
    this.combo = null;
    this.intent = 'pressure';
    this.step = 0;
    this.lastCombo = null;
    this.restUntil = 0;
    this.stepStartedAt = 0;
    this.signatureAt = null;
    this.surgeAt = BOSS_AI.surge.first;
    this.circleSide = 1;
  }

  observe(player, dt) {
    this.habits.watch(player, dt);
  }

  engage(dt, seen, distance, world) {
    const { enemy } = this;
    this.turnFacing(seen, dt);
    this.signatureAt ??= enemy.time + enemy.rules.signatureFirst;
    if (world.player.isStaggered(world.game.clock)) this.restUntil = Math.max(this.restUntil, enemy.time + BOSS_AI.mercy);
    if (enemy.time < this.restUntil) {
      this.reposition(dt, seen, distance, world);
      return;
    }
    if (!this.combo) this.plan(seen, distance, world);
    const { move: id, hold = 0 } = BossBrain.entry(this.combo.moves[this.step]);
    const { reach, blind = false } = enemy.moves[id];
    const waited = enemy.time - this.stepStartedAt;
    const ready = distance <= reach && (blind || enemy.hasClearShot(seen, world));
    if (!ready && waited < BOSS_AI.patience) {
      this.approach.step(dt, seen, enemy.radius, world);
      return;
    }
    this.mode = 'attack';
    enemy.perform(id, hold, world);
  }

  static entry(step) {
    return typeof step === 'string' ? { move: step } : step;
  }

  plan(seen, distance, world) {
    this.combo = this.pickCombo(seen, distance, world);
    this.intent = this.combo.intent;
    this.step = 0;
    this.stepStartedAt = this.enemy.time;
  }

  pickCombo(seen, distance, world) {
    const { enemy } = this;
    const { time, kit, phase, rules } = enemy;
    if (time >= this.signatureAt) {
      this.signatureAt = time + kit.signature.cooldown * rules.tempo;
      const { moves, enraged, combined } = kit.signature;
      return { intent: 'signature', moves: enemy.combined ? combined : phase > 1 ? enraged : moves };
    }
    if (time >= this.surgeAt && enemy.isQuiet(world)) {
      this.surgeAt = time + BOSS_AI.surge.cooldown;
      return { intent: 'surge', moves: ['surge'] };
    }
    const facts = this.facts(seen, distance, world);
    const options = kit.combos.filter((combo) => combo !== this.lastCombo && (combo.phase ?? 1) <= phase);
    const weights = options.map((combo) => combo.weight * (combo.suits.some((fact) => facts.has(fact)) ? BOSS_AI.suitWeight : 1));
    let roll = Math.random() * weights.reduce((sum, weight) => sum + weight, 0);
    this.lastCombo = options.find((_, index) => (roll -= weights[index]) < 0) ?? options[0];
    return this.lastCombo;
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

  advance() {
    const { link, opening } = BOSS_AI.pause;
    const { tempo } = this.enemy.rules;
    if (this.midCombo) {
      this.step++;
      const pause = (this.combo.link ?? link) * tempo;
      this.stepStartedAt = this.enemy.time + pause;
      return pause;
    }
    this.rest();
    return opening * tempo;
  }

  rest() {
    const [min, max] = BOSS_AI.pause.rest;
    this.combo = null;
    this.circleSide = Math.random() < 0.5 ? 1 : -1;
    this.restUntil = this.enemy.time + (BOSS_AI.pause.opening + min + Math.random() * (max - min)) * this.enemy.rules.tempo;
  }

  interrupted() {
    this.combo = null;
    this.restUntil = Math.max(this.restUntil, this.enemy.time + CONFIG.combat.flashDuration);
  }
}
