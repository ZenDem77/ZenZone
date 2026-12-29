import { PashBrain } from '../../ai/PashBrain.js';
import { CONFIG } from '../../data/config.js';
import { PASH, PASH_VIEW } from '../../data/pash/fight.js';
import { PASH_VOICES } from '../../data/pash/sounds.js';
import { FistArt } from '../../render/bosses/FistArt.js';
import { CombatSystem } from '../../systems/CombatSystem.js';
import { DamageSystem } from '../../systems/DamageSystem.js';
import { DungeonBoss } from '../dungeon/DungeonBoss.js';
import { GroundHazard } from '../dungeon/GroundHazard.js';
import { AirFist } from './AirFist.js';
import { CountedSurge } from './CountedSurge.js';
import { Storm } from './Storm.js';

const EDGE = 2;

export class Pash extends DungeonBoss {
  constructor(...parameters) {
    super(...parameters);
    this.waiting = [];
    this.lane = null;
    this.prey = null;
  }

  get kit() {
    return PASH;
  }

  get voices() {
    return PASH_VOICES;
  }

  get storm() {
    return this.script?.name === 'storm' ? this.lane : null;
  }

  get soundBeds() {
    return this.storm?.live ? [...super.soundBeds, 'pashStormLoop'] : super.soundBeds;
  }

  get surgeSettings() {
    return { ...CONFIG.combat.blue, ...this.kit.breath };
  }

  createSurge() {
    return new CountedSurge(this, this.surgeSettings);
  }

  createBrain() {
    return new PashBrain(this, this.kit.brain);
  }

  setRank(rank) {
    super.setRank(rank);
    this.rules = { ...this.rules, ...this.kit.rules };
  }

  update(dt, clock, world) {
    const before = this.time;
    this.prey = world.player;
    super.update(dt, clock, world);
    if (!this.alive) return;
    this.throwWaiting(world);
    if (this.surge) this.drawIn(this.time - before, world);
  }

  launch(world, options) {
    if (this.attackType === 'blue') world.player.heavy.makeReady();
    super.launch(world, options);
  }

  drawIn(dt, { player, map }) {
    if (!player.alive) return;
    const away = Math.hypot(player.x - this.x, player.y - this.y);
    const step = Math.min(this.kit.breath.pull * dt, away - this.radius - player.radius);
    if (step <= 0) return;
    player.x += ((this.x - player.x) / away) * step;
    player.y += ((this.y - player.y) / away) * step;
    map.resolveCircle(player);
  }

  releaseSurge(clock, world) {
    const { ring, shake } = CONFIG.combat.blue.blast;
    this.surge = null;
    this.surgeVoice(world);
    world.effects.ring(this.x, this.y, CONFIG.theme.telegraph.blue, ring);
    world.camera.shake(shake);
    this.landBreath(clock, world);
  }

  landBreath(clock, world) {
    const { player } = world;
    if (!player.alive || player.sheltered) return;
    const { hits, spares } = this.kit.breath;
    const { normal, blue } = CONFIG.damage.multipliers;
    const amount = DamageSystem.deal(this, player, { attackType: 'blue', clock, world, multiplier: (hits * normal) / blue, leaves: player.hp > player.maxHp * spares ? 1 : 0 });
    world.sound('hurt');
    this.landHit(world, { amount, moveId: 'surge' });
    if (amount > 0) player.onHurt?.('blue', clock, world);
  }

  throwWaiting(world) {
    const ready = this.waiting.filter(({ at }) => this.time >= at - CONFIG.loop.timeEpsilon);
    if (ready.length === 0) return;
    this.waiting = this.waiting.filter((entry) => !ready.includes(entry));
    ready.forEach(({ moveId }) => {
      const { type } = this.moves[moveId];
      this.voice(this.voices.moves[moveId][1], world);
      this.throwFist(world, { ...this.moves[moveId], moveId, type, angle: Math.atan2(world.player.y - this.y, world.player.x - this.x) });
    });
  }

  clearHazards() {
    super.clearHazards();
    this.waiting = [];
  }

  dropHazard(hazard) {
    this.hazards = this.hazards.filter((entry) => entry !== hazard);
  }

  isQuiet(world) {
    return this.waiting.length === 0 && super.isQuiet(world);
  }

  applyStagger(clock, duration, options) {
    if (!this.surge) super.applyStagger(clock, duration, options);
  }

  applyParryStagger(duration) {
    if (this.waiting.length === 0 && !this.surge) super.applyParryStagger(duration);
  }

  flightTo({ x, y, radius }, move, from = this) {
    return Math.max(0, Math.hypot(x - from.x, y - from.y) - this.radius - move.radius - radius) / move.speed;
  }

  cueRemaining() {
    const own = super.cueRemaining();
    return this.attackStyle === 'projectile' && this.prey ? own + this.flightTo(this.prey, this.move) : own;
  }

  isFlashing() {
    if (this.attackStyle !== 'projectile') return super.isFlashing();
    return this.state === 'windup' && !this.move.turn && this.cueRemaining() <= CONFIG.combat.flashDuration + CONFIG.loop.timeEpsilon;
  }

  goldHitIn(player) {
    const own = this.move?.turn ? Infinity : super.goldHitIn(player);
    return Math.min(own, ...this.hazards.map((hazard) => hazard.goldHitIn(player)));
  }

  fireProjectile(world) {
    const { count = 1, every = 0 } = this.move;
    const fist = this.throwFist(world, { ...this.move, moveId: this.moveId, angle: this.move.turn ? this.besideAngle(world) : this.angle });
    fist.cueShown = this.cuePlayed;
    for (let index = 1; index < count; index++) this.waiting.push({ at: this.time + every * index, moveId: this.moveId });
  }

  besideAngle({ player, map }) {
    const { beside } = this.move.turn;
    const toward = Math.atan2(player.y - this.y, player.x - this.x);
    const away = Math.atan2(beside, Math.hypot(player.x - this.x, player.y - this.y));
    const [left, right] = [toward - away, toward + away];
    return map.edgeDistance(this, left) > map.edgeDistance(this, right) ? left : right;
  }

  turnFor({ turn, radius }, start, angle, { player, map }) {
    const past = Math.hypot(player.x - start.x, player.y - start.y) + turn.behind;
    return { ...turn, after: Math.min(past, map.edgeDistance(start, angle, radius)), range: map.floor * 2 };
  }

  throwFist(world, { angle, from = null, moveId, type, burst = 0, turn = null, sentBack = null, volley = {}, speed, radius, lifetime = (world.map.floor * 2) / speed }) {
    const start = from ?? { x: this.x + Math.cos(angle) * this.radius, y: this.y + Math.sin(angle) * this.radius };
    const fist = new AirFist({
      x: start.x, y: start.y, angle, speed, radius, lifetime, moveId, sentBack, volley,
      owner: this,
      hits: 'player',
      color: CONFIG.theme.telegraph[type],
      attackType: type,
      clenched: type === 'red',
      turn: turn && this.turnFor({ turn, radius }, start, angle, world),
    });
    fist.prey = world.player;
    if (burst) fist.burst = this.burstAt(world, fist, burst);
    world.projectiles.push(fist);
    return fist;
  }

  burstAt(world, { x, y, angle, vx, vy, attackType, volley, moveId }, radius) {
    const distance = Math.max(0, world.map.edgeDistance({ x, y }, angle) - EDGE);
    const burst = new GroundHazard(this, {
      x: x + Math.cos(angle) * distance,
      y: y + Math.sin(angle) * distance,
      delay: distance / Math.hypot(vx, vy),
      type: attackType,
      radius,
      volley,
      sound: 'pashBurst',
      drawLanded: FistArt.burst,
    });
    burst.moveId = moveId;
    this.hazards.push(burst);
    return burst;
  }

  fallingPalm(world) {
    const { radius, delay } = this.move;
    const { x, y } = world.player;
    this.hazards.push(new GroundHazard(this, { x, y, delay, radius, type: 'red', angle: this.angle, sound: 'pashPalm', drawLanded: FistArt.palm, onLand: () => world.camera.shake(PASH_VIEW.slam) }));
  }

  closingHands(world) {
    const { from, delay, linger, radius } = this.move;
    const { player } = world;
    const toward = Math.atan2(player.y - this.y, player.x - this.x);
    const volley = {};
    [-1, 1].forEach((side) => {
      const angle = toward + (side * Math.PI) / 2;
      this.throwFist(world, {
        angle: angle + Math.PI,
        from: { x: player.x + Math.cos(angle) * from, y: player.y + Math.sin(angle) * from },
        moveId: this.moveId,
        type: 'red',
        volley,
        radius,
        speed: (from - radius - player.radius) / delay,
        lifetime: delay + linger,
      });
    });
  }

  lunge(clock, world) {
    const { player } = world;
    const direction = CombatSystem.directionBetween(this, player);
    const reaches = Math.hypot(player.x - this.x, player.y - this.y) <= this.radius + this.move.punch + player.radius;
    if (player.alive && reaches) CombatSystem.resolveHit(this, player, { attackType: this.attackType, clock, world, direction });
    else CombatSystem.resolveMiss(this.attackType, player, { clock, world });
  }

  onScriptStart(name, world) {
    if (name !== 'storm') return;
    this.lane = new Storm(this, this.kit.storm, world);
    world.sound('pashStormCall', { at: this });
  }

  runScript(dt, clock, world) {
    this.lane.update(dt, clock, world);
    if (this.storm && this.lane.finished) this.finishScript();
  }

  renderScript(ctx) {
    this.storm?.render(ctx);
  }

  landings(moveId, strikeIn, world) {
    const move = this.moves[moveId];
    const { player } = world;
    const answer = (move.lands ?? move.type) === 'red' ? 'dash' : 'defend';
    if (move.style === 'cast') return [{ answer, at: strikeIn + move.delay }];
    if (move.style !== 'projectile') return [{ answer, at: strikeIn }];
    const { count = 1, every = 0, turn } = move;
    const back = turn ? Math.max(turn.notice, turn.hang + Math.max(0, turn.behind - move.radius - player.radius) / turn.back) : 0;
    const flight = turn ? (Math.hypot(player.x - this.x, player.y - this.y) + turn.behind) / move.speed + back : this.flightTo(player, move);
    return Array.from({ length: count }, (_, index) => ({ answer, at: strikeIn + flight + every * index }));
  }

  dangers(world) {
    const { player, projectiles } = world;
    const flying = projectiles.filter((shot) => shot.thrower === this && shot.canHit).map((fist) => ({ answer: fist.clenched ? 'dash' : 'defend', at: fist.landsIn(player) }));
    const ground = this.hazards.filter((hazard) => !hazard.landed && !hazard.volley.hit && this.isNear(hazard, player)).map(({ type, delay, age }) => ({ answer: type === 'red' ? 'dash' : 'defend', at: delay - age }));
    const waiting = this.waiting.map(({ at, moveId }) => ({ answer: 'defend', at: at - this.time + this.flightTo(player, this.moves[moveId]) }));
    const winding = this.state === 'windup' && this.attackType !== 'blue' ? this.landings(this.moveId, this.hitAt - this.time, world) : [];
    const storm = this.storm ? [{ answer: 'dash', at: this.storm.landsIn }] : [];
    return [...flying, ...ground, ...waiting, ...winding, ...storm].filter(({ at }) => at !== Infinity);
  }

  isNear(hazard, player) {
    return Math.hypot(hazard.x - player.x, hazard.y - player.y) <= hazard.radius + player.radius + this.kit.room.nearBurst;
  }
}
