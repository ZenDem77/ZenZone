import { CONFIG } from '../data/config.js';
import { TUTORIAL_TRAINERS, ENEMY_BEHAVIOR } from '../data/enemies.js';
import { Enemy } from '../entities/Enemy.js';
import { PracticeRing } from './PracticeRing.js';
import { PracticeGate } from './PracticeGate.js';
import { PracticeExhibit } from './PracticeExhibit.js';
import { StatSystem } from '../systems/StatSystem.js';

export class PracticeRoom {
  constructor() {
    this.allowsCharacterScreen = false;
    this.rings = [];
    this.gates = [];
    this.exhibits = [];
    this.targets = [];
    this.ponds = [];
    this.dummy = null;
    this.attack = { ...CONFIG.tutorial.practice.dummyAttack };
    this.spawn = { x: CONFIG.tutorial.arena.width / 2, y: CONFIG.tutorial.arena.height / 2 };
    this.nextAutoAttackAt = Infinity;
    this.time = 0;
  }

  get settings() {
    return CONFIG.tutorial.practice;
  }

  build(roomId, clock) {
    const layout = CONFIG.tutorial.rooms[roomId] ?? {};
    this.spawn = { ...(layout.playerSpawn ?? this.spawn) };
    this.rings = (layout.rings ?? []).map((point, index) => new PracticeRing(point.x, point.y, index));
    this.gates = (layout.gates ?? []).map((point, index) => new PracticeGate(point.x, point.y, index));
    this.exhibits = (layout.exhibits ?? []).map((entry) => new PracticeExhibit(entry.tier, entry.x, entry.y));
    this.dummy = layout.dummy ? new Enemy('dummy', this.trainerTier('dummy'), CONFIG.tutorial.dummyLevel, layout.dummy.x, layout.dummy.y) : null;
    this.targets = this.buildTargets(layout.targets ?? []);
    this.ponds = layout.ponds ?? [];
    this.allowsCharacterScreen = Boolean(layout.characterScreen);
    this.nextAutoAttackAt = clock + this.settings.dummyAutoInterval;
  }

  trainerTier(id) {
    return StatSystem.enemyTier(id, TUTORIAL_TRAINERS[id], CONFIG.tutorial.dummyLevel, 1);
  }

  buildTargets(points) {
    const behavior = { ...ENEMY_BEHAVIOR, ...this.settings.targetBehavior };
    return points.map((point) => {
      const target = new Enemy('target', this.trainerTier('target'), CONFIG.tutorial.dummyLevel, point.x, point.y, behavior);
      target.exp = CONFIG.tutorial.targetExp;
      return target;
    });
  }

  setAttack(attack) {
    this.attack = attack === false ? null : { ...this.settings.dummyAttack, ...(attack ?? {}) };
    this.attackCount = 0;
  }

  arm(clock) {
    this.nextAutoAttackAt = clock + this.settings.readyDelay;
  }

  nextAttackType() {
    if (!this.attack) return null;
    const { types, type } = this.attack;
    return types ? types[this.attackCount % types.length] : type;
  }

  nearestExhibit(entity) {
    return this.exhibits.find((exhibit) => exhibit.inRange(entity)) ?? null;
  }

  get enemies() {
    return [...(this.dummy ? [this.dummy] : []), ...this.targets];
  }

  update(dt, clock, world, options, input, armed = true) {
    this.time += dt;
    const { dummy } = this;
    if (!dummy) return;
    dummy.hp = dummy.maxHp;
    if (['returning', 'idle', 'chasing'].includes(dummy.state)) this.returnHome(dummy, dt);
    const manual = options.dummyMode === 'manual' && (options.takeStrike?.() || input.wasPressed(this.settings.manualKey));
    const auto = options.dummyMode === 'auto' && clock >= this.nextAutoAttackAt && this.isHome(dummy);
    if (!this.attack || !armed || (!manual && !auto)) return;
    if (!dummy.forceAttack(world, this.nextAttackType(), this.attack.style)) return;
    this.attackCount++;
    this.nextAutoAttackAt = clock + this.settings.dummyAutoInterval;
  }

  isHome(dummy) {
    return Math.hypot(dummy.home.x - dummy.x, dummy.home.y - dummy.y) < this.settings.dummyHomeTolerance;
  }

  returnHome(dummy, dt) {
    const dx = dummy.home.x - dummy.x;
    const dy = dummy.home.y - dummy.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 1) return;
    const step = Math.min(distance, this.settings.dummyReturnSpeed * dt);
    dummy.x += (dx / distance) * step;
    dummy.y += (dy / distance) * step;
  }

  renderGround(ctx, time) {
    const activeRing = this.rings.find((ring) => !ring.done);
    this.rings.forEach((ring) => ring.render(ctx, ring === activeRing, time));
    const activeGate = this.gates.find((gate) => !gate.done);
    this.gates.forEach((gate) => gate.render(ctx, gate === activeGate, time));
  }

  renderExhibits(ctx, player, time) {
    const near = this.nearestExhibit(player);
    this.exhibits.forEach((exhibit) => exhibit.render(ctx, exhibit === near, time));
  }
}
