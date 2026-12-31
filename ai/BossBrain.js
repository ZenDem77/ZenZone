import { CONFIG } from '../data/config.js';
import { BOSS_AI } from '../data/dungeonBosses.js';
import { BossHabits } from './BossHabits.js';
import { EnemyBrain } from './EnemyBrain.js';

const UNFEINTED = ['skill', 'surge'];
const UNSENSED = ['skill', 'script'];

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

  observe(player, dt, world) {
    this.habits.watch(player, dt);
    this.lookAhead(world);
  }

  lookAhead(world) {
    const { enemy, combo } = this;
    if (enemy.state !== 'recovery' || !combo || enemy.foresight.waiting || this.mustWait(world) || world.player.isStaggered(world.game.clock)) return;
    const early = this.earlyFor(combo, world);
    if (early === 0 || enemy.recoveryEndsAt - enemy.time > early) return;
    const seen = this.perceived();
    const distance = Math.hypot(seen.x - enemy.x, seen.y - enemy.y);
    if (seen.alive && this.inReach(seen, distance, world)) this.decide(distance, world, enemy.recoveryEndsAt);
  }

  mustWait() {
    return false;
  }

  earlyFor(combo, world) {
    const { move } = BossBrain.entry(combo.moves[this.step]);
    return UNSENSED.includes(this.enemy.moves[move].style) ? 0 : world.player.zanshin?.settings.lead ?? 0;
  }

  inReach(seen, distance, world, extra = 0) {
    const { reach, blind = false } = this.enemy.moves[BossBrain.entry(this.combo.moves[this.step]).move];
    return distance <= reach + extra && (blind || this.enemy.hasClearShot(seen, world));
  }

  engage(dt, seen, distance, world) {
    const { enemy } = this;
    this.turnFacing(seen, dt);
    if (world.player.isStaggered(world.game.clock)) {
      this.restUntil = Math.max(this.restUntil, enemy.time + BOSS_AI.mercy);
      enemy.foresight.drop();
    }
    if (enemy.foresight.waiting) {
      this.linger(dt, seen, distance, world);
      return;
    }
    const lead = world.player.zanshin?.settings.lead ?? 0;
    if (enemy.time < this.restUntil - lead) {
      this.reposition(dt, seen, distance, world);
      return;
    }
    if (!this.combo) this.begin(this.pickCombo(seen, distance, world));
    const early = this.earlyFor(this.combo, world);
    const resting = enemy.time < this.restUntil;
    if (resting && early === 0) {
      this.reposition(dt, seen, distance, world);
      return;
    }
    const waited = enemy.time - this.stepStartedAt;
    const stride = resting ? 0 : this.moveSpeed(world, 1) * early;
    if (!this.inReach(seen, distance, world, stride) && waited < (enemy.rules.patience ?? BOSS_AI.patience)) {
      if (resting) this.reposition(dt, seen, distance, world);
      else this.approach.step(dt, seen, enemy.radius, world);
      return;
    }
    if (this.heavyDodge.pendingAt !== null) return;
    this.decide(Math.max(0, distance - stride), world, early === 0 ? null : Math.max(this.restUntil, enemy.time + early));
  }

  decide(distance, world, at) {
    const { enemy } = this;
    const { move: id, hold = 0 } = BossBrain.entry(this.combo.moves[this.step]);
    const next = this.reaching(id, distance);
    const feint = !UNFEINTED.includes(enemy.moves[next].style) && this.feint.roll(false);
    const start = () => {
      this.mode = feint ? 'feint' : 'attack';
      enemy.perform(next, hold, world, { feint });
    };
    if (at === null) start();
    else if (feint || UNSENSED.includes(enemy.moves[next].style)) enemy.foresight.hold(at, start);
    else this.foretell(next, at, start, world);
  }

  foretell(next, at, start, world) {
    const { enemy } = this;
    const { type, reach } = enemy.moves[next];
    const ready = () => {
      const { x, y } = enemy.quarry(world);
      return Math.hypot(x - enemy.x, y - enemy.y) <= reach;
    };
    enemy.attackType = type;
    enemy.foresight.begin(world, start, { at, ready });
  }

  linger(dt, seen, distance, world) {
    const { enemy } = this;
    if (enemy.time >= this.restUntil && !this.inReach(seen, distance, world)) this.approach.step(dt, seen, enemy.radius, world);
    else this.reposition(dt, seen, distance, world);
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
    this.stepStartedAt = Math.max(this.enemy.time, this.restUntil);
    this.enemy.foresight.drop();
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
      const pause = (this.combo.link ?? BOSS_AI.pause.link) * (this.enemy.rules.link ?? 1) * this.enemy.rules.tempo;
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
    this.enemy.foresight.drop();
    this.combo = null;
    this.restUntil = Math.max(this.restUntil, this.enemy.time + CONFIG.combat.flashDuration);
  }
}
