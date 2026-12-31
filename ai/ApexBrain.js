import { CONFIG } from '../data/config.js';
import { COMBAT_FACES } from '../data/expressions.js';
import { APEX_AI } from '../data/zen.js';
import { BossBrain } from './BossBrain.js';
import { ComboBook } from './ComboBook.js';
import { DashMemory } from './DashMemory.js';
import { GreedWatch } from './GreedWatch.js';

export class ApexBrain extends BossBrain {
  constructor(enemy, profile) {
    super(enemy, profile);
    this.book = new ComboBook();
    this.dashes = new DashMemory(enemy);
    this.greed = new GreedWatch();
    this.open = null;
    this.punishAt = 0;
    this.notedAt = -Infinity;
  }

  get feintChance() {
    return this.habits.knows('early') ? APEX_AI.earlyFeint : super.feintChance;
  }

  observe(player, dt, world) {
    super.observe(player, dt, world);
    const dodging = this.enemy.state === 'windup' || world.projectiles.some(({ owner }) => owner === this.enemy);
    this.dashes.watch(player, dt, dodging);
    this.greed.watch(player, dt, world.game.clock);
  }

  engage(dt, seen, distance, world) {
    const { noticed } = this.greed;
    if (this.mustWait(world)) {
      this.enemy.foresight.drop();
      this.stepStartedAt = this.enemy.time;
      this.turnFacing(seen, dt);
      this.reposition(dt, seen, distance, world);
      return;
    }
    if (noticed && this.enemy.time >= this.punishAt && !world.player.isStaggered(world.game.clock)) this.punish(noticed);
    super.engage(dt, seen, distance, world);
  }

  mustWait(world) {
    const { enemy, combo } = this;
    if (enemy.awaiting) return true;
    if (!combo) return false;
    const { move } = BossBrain.entry(combo.moves[this.step]);
    return enemy.moves[move].quiet === true && !enemy.isQuiet(world);
  }

  movesIn(combo) {
    return this.book.movesOf(combo).map((step) => BossBrain.entry(step).move);
  }

  canUse(combo) {
    return this.movesIn(combo).every((id) => this.enemy.isRested(id));
  }

  appeal(combo) {
    return this.movesIn(combo).some((id) => this.enemy.isUnseen(id)) ? APEX_AI.unseen : 1;
  }

  punish(kind) {
    const { enemy } = this;
    if (this.combo) this.open = null;
    this.punishAt = enemy.time + APEX_AI.greed.cooldown;
    this.restUntil = enemy.time;
    this.begin(enemy.kit.punish[kind].find((combo) => this.canUse(combo)));
  }

  begin(combo) {
    this.review();
    this.open = { combo, hits: this.enemy.hitsLanded };
    super.begin({ ...combo, moves: this.book.movesOf(combo) });
  }

  review() {
    if (this.open) this.book.judge(this.open.combo, this.enemy.hitsLanded > this.open.hits);
    this.open = null;
  }

  interrupted({ parried = false } = {}) {
    if (parried || !this.combo) this.review();
    this.open = null;
    super.interrupted();
  }

  advance() {
    if (this.sawItComing()) this.follow();
    return super.advance();
  }

  sawItComing() {
    const { combo, dashes, enemy } = this;
    return combo !== null && !this.midCombo && !combo.followed && dashes.readAt >= enemy.windupStartedAt;
  }

  aimLockTime() {
    return this.enemy.windupStartedAt;
  }

  follow() {
    const { enemy, combo } = this;
    this.combo = { ...combo, moves: [...combo.moves, APEX_AI.dash.follow], followed: true };
    this.notedAt = enemy.time;
    enemy.expression.react(COMBAT_FACES.feint, CONFIG.enemyView.face.smugTime);
  }

  get opening() {
    if (this.enemy.move?.opening) return this.enemy.move.opening;
    return super.opening * (this.combo?.followed ? APEX_AI.dash.opening : 1);
  }

  rest(opening) {
    super.rest(opening);
    this.circleSide = this.dashes.known || this.circleSide;
  }

  aimPoint(player) {
    const point = super.aimPoint(player);
    const { enemy, dashes } = this;
    const lean = dashes.known * this.leanAt(player);
    if (lean === 0) return point;
    const angle = Math.atan2(point.y - enemy.y, point.x - enemy.x);
    return { x: point.x - Math.sin(angle) * lean, y: point.y + Math.cos(angle) * lean };
  }

  fixedAim(player) {
    const { enemy } = this;
    const { ahead, share } = APEX_AI.aim;
    const point = this.aimPoint(player);
    const lead = Math.hypot(point.x - player.x, point.y - player.y);
    const most = Math.min(ahead, Math.hypot(player.x - enemy.x, player.y - enemy.y) * share);
    const kept = lead > most ? most / lead : 1;
    return { x: player.x + (point.x - player.x) * kept, y: player.y + (point.y - player.y) * kept };
  }

  leanAt(player) {
    const { enemy } = this;
    const { spreadDegrees, lean } = enemy.attackSettings();
    if (lean) return lean;
    if (spreadDegrees) return Math.hypot(player.x - enemy.x, player.y - enemy.y) * Math.tan((spreadDegrees * Math.PI) / 180);
    return APEX_AI.dash.lean[enemy.attackStyle] ?? 0;
  }
}
