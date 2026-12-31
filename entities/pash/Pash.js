import { PashBrain } from '../../ai/PashBrain.js';
import { PashExpression } from '../../ai/PashExpression.js';
import { PashBow } from '../../cinematics/pash/PashBow.js';
import { CONFIG } from '../../data/config.js';
import { BOSS_PHASE } from '../../data/dungeonBosses.js';
import { EXPRESSIONS } from '../../data/expressions.js';
import { PASH, PASH_VIEW } from '../../data/pash/fight.js';
import { PASH_INTRO, PASH_LOOK, PASH_POSES } from '../../data/pash/look.js';
import { PASH_VOICES } from '../../data/pash/sounds.js';
import { Easing } from '../../cinematics/Easing.js';
import { RobeFall } from '../../effects/RobeFall.js';
import { FistArt } from '../../render/bosses/FistArt.js';
import { PashArt } from '../../render/bosses/PashArt.js';
import { CombatSystem } from '../../systems/CombatSystem.js';
import { DamageSystem } from '../../systems/DamageSystem.js';
import { DungeonBoss } from '../dungeon/DungeonBoss.js';
import { GroundHazard } from '../dungeon/GroundHazard.js';
import { AirFist } from './AirFist.js';
import { CountedSurge } from './CountedSurge.js';
import { PashFigure } from './PashFigure.js';
import { RisingFist } from './RisingFist.js';
import { Storm } from './Storm.js';

const EDGE = 2;

export class Pash extends DungeonBoss {
  constructor(...parameters) {
    super(...parameters);
    this.waiting = [];
    this.lane = null;
    this.prey = null;
    this.robed = true;
    this.fellApart = true;
    this.coughAt = -Infinity;
    this.calmUntil = -Infinity;
    this.scenesSeen = new Set();
    this.laughed = 0;
    this.figure = new PashFigure(this);
    this.other = new PashFigure(this, { echo: true });
    this.painted = { figure: this.figure };
    this.expression = new PashExpression(this);
  }

  get kit() {
    return PASH;
  }

  get voices() {
    return PASH_VOICES;
  }

  get announced() {
    if (!this.storm) return super.announced;
    return { name: this.moves.storm.name, type: 'red', at: this.stormAt, fires: this.stormAt + this.kit.storm.warn };
  }

  get storm() {
    return this.script?.name === 'storm' ? this.lane : null;
  }

  get sheltered() {
    return this.time < this.calmUntil;
  }

  get ownMultipliers() {
    return this.kit.multipliers;
  }

  get stunShare() {
    return this.kit.stunShare;
  }

  get coughing() {
    return this.state === 'staggered' && !this.collapsed && this.time < this.coughAt + this.kit.breath.stun;
  }

  get laughs() {
    const { age } = this.stun ?? { age: Infinity };
    return PASH_POSES.kneel.laughs.some(({ at, time }) => age >= at && age < at + time);
  }

  get soundBeds() {
    if (this.surge) return [];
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
    this.prey = this.quarry(world);
    super.update(dt, clock, world);
    if (!this.alive) return;
    const step = this.time - before;
    this.throwWaiting(world);
    if (this.surge) this.drawIn(step, world);
    this.updateLook(step, world);
  }

  pin(holder, clock, world) {
    super.pin(holder, clock, world);
    this.waiting = [];
    this.lane = null;
  }

  endure(dt, clock, world) {
    const before = this.time;
    super.endure(dt, clock, world);
    if (this.alive) this.updateLook(this.time - before, world);
  }

  updateLook(dt, world) {
    const roaring = this.script?.name === 'roar';
    const { down, up, robe } = this.kit.bow;
    this.figure.bow = roaring ? Pash.bowed(this.scriptTime, down, up) : 0;
    if (this.phase > 1 && this.robed && (!roaring || this.scriptTime >= robe)) this.dropRobe(world);
    if (this.collapsed) this.laugh(world);
    this.figure.update(dt);
    this.other.update(dt);
    this.tearMist(world);
  }

  static bowed(time, down, up) {
    const share = ([from, to]) => Easing.inOut(Easing.clamp01((time - from) / (to - from)));
    return share(down) * (1 - share(up));
  }

  introduce({ time }, dt) {
    this.figure.bow = Pash.bowed(time, PASH_INTRO.down, PASH_INTRO.up);
    this.expression.id = this.figure.bow > 0 ? 'relieved' : 'calm';
    this.time += dt;
    this.figure.update(dt);
  }

  endIntroduction() {
    this.figure.bow = 0;
    this.expression.id = 'calm';
  }

  startRoar(world) {
    this.phase = 2;
    this.clearHazards();
    this.brain.combo = null;
    this.startScript('roar', world);
    this.voice('pashBow', world);
    this.brain.signatureAt = this.time;
  }

  updateRoar() {
    if (this.scriptTime < this.kit.bow.time) return;
    this.script = null;
    this.state = 'chasing';
  }

  dropRobe(world) {
    this.robed = false;
    this.voice(this.voices.roar, world);
    world.camera.shake(BOSS_PHASE.shake);
    world.effects.ring(this.x, this.y, this.kit.colors.glow, BOSS_PHASE.ring);
    world.effects.add(new RobeFall(this));
  }

  collapse(world, seconds) {
    this.laughed = 0;
    super.collapse(world, seconds);
  }

  laugh(world) {
    const next = PASH_POSES.kneel.laughs[this.laughed];
    if (!next || !this.stun || this.stun.age < next.at || this.stun.trembling) return;
    this.laughed++;
    if (this.laughed === 1) this.voice('pashLaugh', world);
    else this.voice('pashChuckle', world);
  }

  onSurgeBroken(clock, world) {
    super.onSurgeBroken(clock, world);
    this.coughAt = this.time;
    this.voice('pashCough', world);
  }

  tearMist({ map, projectiles }) {
    const mist = map.visuals?.mist;
    if (!mist) return;
    const { center } = map;
    projectiles.filter(({ thrower }) => thrower === this).forEach(({ x, y, angle, radius }) => mist.tear({ x: x - center.x, y: y - center.y, angle, radius }));
    if (!this.storm?.live) return;
    const { angle, length } = this.storm;
    [0.2, 0.5, 0.8].forEach((share) => mist.tear({ x: this.x + Math.cos(angle) * length * share - center.x, y: this.y + Math.sin(angle) * length * share - center.y, angle, radius: this.kit.storm.width / 2 }, 0.06));
  }

  farewell(world) {
    return new PashBow(this, world);
  }

  reflection() {
    if (this.phase < 2 || this.robed) return null;
    const { away, rate, drop } = PASH_LOOK.echo;
    const rising = this.hazards.some((hazard) => hazard instanceof RisingFist) || (this.state === 'windup' && this.moveId === 'rising');
    return { figure: this.other, x: Math.sin(this.time * rate) * away, y: Math.cos(this.time * rate * 0.7) * away * drop, hidden: rising };
  }

  paintReflection(ctx, { figure }, body, clock) {
    this.painted = { figure };
    super.paintBody(ctx, null, body, clock);
    this.painted = { figure: this.figure };
    PashArt.shade(ctx, this, body, clock);
  }

  bodyColor(clock) {
    return clock < this.hitFlashUntil ? CONFIG.theme.hitFlash : this.tier.color;
  }

  paintWhole(ctx, pose, body, clock) {
    ctx.save();
    this.painted.figure.apply(ctx, body, this.radius);
    super.paintWhole(ctx, pose, body, clock);
    ctx.restore();
  }

  renderFace(ctx, clock, body) {
    if (this.caller) return;
    ctx.save();
    this.figure.apply(ctx, body, this.radius);
    super.renderFace(ctx, clock, body);
    PashArt.brows(ctx, body, this.radius, EXPRESSIONS[this.expression.id].brow?.tilt);
    ctx.restore();
  }

  strike(clock, world) {
    const { state, moveId } = this;
    super.strike(clock, world);
    if (state === 'windup') this.figure.strike(moveId);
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
    const { player } = world;
    this.surge = null;
    world.noteBreath?.();
    if (!player.alive || player.sheltered || world.ultimateScene) return;
    this.surgeVoice(world);
    world.startBreath(this);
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
    const { x, y } = this.quarry(world);
    ready.forEach(({ moveId }) => {
      const { type } = this.moves[moveId];
      this.voice(this.voices.moves[moveId][1], world);
      this.figure.strike(`${moveId}2`);
      this.throwFist(world, { ...this.moves[moveId], moveId, type, angle: Math.atan2(y - this.y, x - this.x) });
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

  besideAngle(world) {
    const { map } = world;
    const { beside } = this.move.turn;
    const { x, y } = this.quarry(world);
    const toward = Math.atan2(y - this.y, x - this.x);
    const away = Math.atan2(beside, Math.hypot(x - this.x, y - this.y));
    const [left, right] = [toward - away, toward + away];
    return map.edgeDistance(this, left) > map.edgeDistance(this, right) ? left : right;
  }

  turnFor({ turn, radius }, start, angle, world) {
    const { map } = world;
    const { x, y } = this.quarry(world);
    const past = Math.hypot(x - start.x, y - start.y) + turn.behind;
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
    const quarry = this.quarry(world);
    fist.prey = world.player;
    fist.mark = quarry === world.player ? null : quarry;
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
    const { x, y } = this.quarry(world);
    this.hazards.push(new GroundHazard(this, { x, y, delay, radius, type: 'red', angle: this.angle, sound: 'pashPalm', drawLanded: FistArt.palm, onLand: () => world.camera.shake(PASH_VIEW.slam) }));
  }

  closingHands(world) {
    const { from, delay, linger, radius } = this.move;
    const quarry = this.quarry(world);
    const toward = Math.atan2(quarry.y - this.y, quarry.x - this.x);
    const volley = {};
    [-1, 1].forEach((side) => {
      const angle = toward + (side * Math.PI) / 2;
      this.throwFist(world, {
        angle: angle + Math.PI,
        from: { x: quarry.x + Math.cos(angle) * from, y: quarry.y + Math.sin(angle) * from },
        moveId: this.moveId,
        type: 'red',
        volley,
        radius,
        speed: (from - radius - quarry.radius) / delay,
        lifetime: delay + linger,
      });
    });
  }

  risingFist(world) {
    const { radius, delay } = this.move;
    const { x, y } = this.quarry(world);
    this.hazards.push(new RisingFist(this, { x, y, delay, radius, onLand: () => world.camera.shake(PASH_VIEW.slam) }));
  }

  lunge(clock, world) {
    const { player } = world;
    const direction = CombatSystem.directionBetween(this, player);
    const reaches = ({ x, y, radius }) => Math.hypot(x - this.x, y - this.y) <= this.radius + this.move.punch + radius;
    if (player.alive && reaches(player)) CombatSystem.resolveHit(this, player, { attackType: this.attackType, clock, world, direction });
    else CombatSystem.resolveMiss(this.attackType, player, { clock, world, reaches });
  }

  onScriptStart(name, world) {
    if (name !== 'storm') return;
    this.lane = new Storm(this, this.kit.storm, world);
    this.stormAt = this.time;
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
    if (move.style === 'cast') return [{ answer, at: strikeIn + move.delay, alone: move.alone ?? false }];
    if (move.style !== 'projectile') return [{ answer, at: strikeIn }];
    const { count = 1, every = 0, turn } = move;
    const back = turn ? Math.max(turn.notice, turn.hang + Math.max(0, turn.behind - move.radius - player.radius) / turn.back) : 0;
    const flight = turn ? (Math.hypot(player.x - this.x, player.y - this.y) + turn.behind) / move.speed + back : this.flightTo(player, move);
    return Array.from({ length: count }, (_, index) => ({ answer, at: strikeIn + flight + every * index }));
  }

  dangers(world) {
    const { player, projectiles } = world;
    const flying = projectiles.filter((shot) => shot.thrower === this && shot.canHit).map((fist) => ({ answer: fist.clenched ? 'dash' : 'defend', at: fist.landsIn(player) }));
    const ground = this.hazards.filter((hazard) => !hazard.landed && !hazard.volley.hit && this.isNear(hazard, player)).map(({ type, delay, age, alone = false }) => ({ answer: type === 'red' ? 'dash' : 'defend', at: delay - age, alone }));
    const waiting = this.waiting.map(({ at, moveId }) => ({ answer: 'defend', at: at - this.time + this.flightTo(player, this.moves[moveId]) }));
    const winding = this.state === 'windup' && this.attackType !== 'blue' ? this.landings(this.moveId, this.hitAt - this.time, world) : [];
    const storm = this.storm ? [{ answer: 'dash', at: this.storm.landsIn }] : [];
    return [...flying, ...ground, ...waiting, ...winding, ...storm].filter(({ at }) => at !== Infinity);
  }

  isNear(hazard, player) {
    return Math.hypot(hazard.x - player.x, hazard.y - player.y) <= hazard.radius + player.radius + this.kit.room.nearBurst;
  }
}
