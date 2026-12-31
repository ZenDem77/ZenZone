import { KiyoBrain } from '../../ai/KiyoBrain.js';
import { CONFIG } from '../../data/config.js';
import { ENEMY_BEHAVIOR } from '../../data/enemies.js';
import { KIYO_BODY } from '../../data/kiyo/body.js';
import { KIYO_FEEL } from '../../data/kiyo/feel.js';
import { KIYO } from '../../data/kiyo/fight.js';
import { KIYO_LAKE } from '../../data/kiyo/lake.js';
import { KIYO_VOICES } from '../../data/kiyo/sounds.js';
import { WaterWall } from '../../effects/WaterWall.js';
import { KiyoHeadArt } from '../../render/kiyo/KiyoHeadArt.js';
import { KiyoMaw } from '../../render/kiyo/KiyoMaw.js';
import { KiyoSigns } from '../../render/kiyo/KiyoSigns.js';
import { CombatSystem } from '../../systems/CombatSystem.js';
import { CueRing } from '../../ui/CueRing.js';
import { DustPuff } from '../../effects/DustPuff.js';
import { DungeonBoss } from '../dungeon/DungeonBoss.js';
import { CoilHold } from './CoilHold.js';
import { KiyoBody } from './KiyoBody.js';
import { KiyoMotion } from './KiyoMotion.js';
import { KiyoPose } from './KiyoPose.js';
import { KiyoRetreat } from './KiyoRetreat.js';
import { KiyoShore } from './KiyoShore.js';
import { KiyoVoice } from './KiyoVoice.js';

const RINGS = ['coil', 'coilSecond'];
const PARTS = { coil: 'ring', coilSecond: 'ring', tailSweep: 'sweep', dragUnder: 'curl', flick: 'slap' };
const LASTING = ['windup', 'recovery', 'staggered', 'busy'];

export class Kiyo extends DungeonBoss {
  constructor(tier, lair, { x, y }) {
    super('kiyo', tier, KIYO_LAKE.level, x, y, { ...ENEMY_BEHAVIOR, alertDuration: 0 });
    this.lair = lair;
    this.rules = KIYO.rules;
    this.swims = true;
    this.leastHp = 1;
    this.exp = 0;
    this.state = 'chasing';
    this.struckAt = new Map();
    this.surgeKind = 'breath';
    this.mark = { x, y };
    this.sweepAngle = 0;
    this.cue = null;
    this.tailUntil = -Infinity;
    this.burstUntil = -Infinity;
    this.drift = { x: 0, y: 0 };
    this.grip = null;
    this.caught = null;
    this.next = null;
    this.doubled = false;
    this.fallTo = null;
    this.slips = false;
    this.backed = 0;
    this.retreat = null;
    this.sweepReach = KIYO.moves.tailSweep.beyond;
    this.speed = 0;
    this.brain.restUntil = KIYO.rising.wait;
    this.motion = new KiyoMotion(this);
    this.body = new KiyoBody(this);
    this.throat = new KiyoVoice(this);
    this.surf = new WaterWall();
  }

  get kit() {
    return KIYO;
  }

  get voices() {
    return KIYO_VOICES;
  }

  get soundBeds() {
    return [];
  }

  createBrain() {
    return new KiyoBrain(this, KIYO.brain);
  }

  get spent() {
    return this.hp <= this.leastHp;
  }

  get diving() {
    return (this.script?.name === 'dive' && !this.backing) || this.slipping === 'under' || this.stalking || this.under || (this.state === 'windup' && this.moveId === 'erupt');
  }

  get stalking() {
    return this.state === 'windup' && this.moveId === 'burst' && !this.lunging;
  }

  get under() {
    return this.retreat?.under ?? false;
  }

  get faded() {
    return this.retreat?.faded ?? 0;
  }

  get backing() {
    return this.script?.name === 'dive' && this.backed > 0 && this.scriptTime <= KIYO.dive.back;
  }

  get slidesAlong() {
    if (this.slipping === 'back' || this.backing) return this.trace;
    return this.retreat?.sliding ? this.retreat.trace : null;
  }

  get slipping() {
    if (this.script?.name !== 'slip') return null;
    return this.scriptTime <= KIYO.slip.back ? 'back' : 'under';
  }

  get intangible() {
    return this.diving || this.retreat !== null;
  }

  isInvincible(clock) {
    return this.intangible || super.isInvincible(clock);
  }

  get ringing() {
    return RINGS.includes(this.moveId);
  }

  get windupShare() {
    if (this.state !== 'windup') return 0;
    return Math.min(1, Math.max(0, (this.time - this.windupStartedAt) / (this.hitAt - this.windupStartedAt)));
  }

  get pull() {
    if (this.state !== 'windup' || this.attackStyle !== 'lunge' || this.moveId === 'burst') return 0;
    const back = Math.min(1, (this.time - this.windupStartedAt) / KIYO.drawBack.time);
    const left = Math.min(1, Math.max(0, (this.lungeTravelStart() - this.time) / KIYO.drawBack.release));
    return back * back * (3 - 2 * back) * left;
  }

  get skull() {
    return this.motion.skull;
  }

  get serpent() {
    return { skull: this.skull, stations: this.body.neck.stations, limp: this.collapsed, lake: this.lair.lake };
  }

  get lunging() {
    return this.state === 'windup' && this.attackStyle === 'lunge' && this.time >= this.lungeTravelStart();
  }

  get lungeShare() {
    return Math.max(0, Math.min(1, (this.time - this.lungeTravelStart()) / this.move.travelDuration));
  }

  get bursting() {
    return this.time < this.burstUntil;
  }

  get shownPart() {
    const { cue, state, grip, caught } = this;
    if (!cue || this.collapsed || this.script?.name === 'roar') return null;
    if (state === 'windup' && cue.id === this.moveId) return cue;
    return grip || caught || this.time < this.tailUntil ? cue : null;
  }

  get canLand() {
    return LASTING.includes(this.state);
  }

  struck(attackType, clock, world) {
    this.struckAt.set(attackType, clock);
    super.struck(attackType, clock, world);
  }

  landHit(world) {
    super.landHit(world);
    if (this.attackType !== 'normal') this.lair.poison(world);
    if (KIYO_FEEL.bite.moves.includes(this.moveId)) this.bite(world);
  }

  bite(world) {
    world.game.time.extendStop(KIYO_FEEL.bite.stop);
    this.lair.lens.drench();
    world.sound('kiyoDrench');
  }

  applyParryStagger(duration) {
    if (this.doubled && this.moveId === 'coil') return;
    super.applyParryStagger(duration);
  }

  windupVoice(world) {
    if (this.surge && this.surgeKind === 'breath') this.voice(this.voices.breath[0], world);
    else super.windupVoice(world);
  }

  surgeVoice(world) {
    this.voice(this.surgeKind === 'breath' ? this.voices.breath[1] : this.voices.moves.surge[1], world);
  }

  perform(id, hold, world, options) {
    const before = this.cue;
    this.cue = null;
    this.fakedAt = null;
    if (id === 'surge') this.surgeKind = this.phase > 1 && this.surgeKind === 'tighten' ? 'breath' : 'tighten';
    if (id === 'coil') this.doubled = this.phase > 1 && Math.random() < KIYO.double;
    super.perform(id, hold, world, options);
    const quarry = this.quarry(world);
    this.follow(quarry);
    const kind = id === 'surge' && this.surgeKind === 'tighten' ? 'rim' : PARTS[id];
    if (id === 'tailSweep') this.sweepReach = Math.max(this.move.beyond, Math.min(KIYO_LAKE.shore, this.lair.ashore(quarry) + this.move.past));
    if (kind) this.cue = { id, kind, from: this.time, ring: this.move.ring, reach: this.sweepReach, away: this.cueAngle(kind), grip: null };
    if (id === 'coilSecond') this.cue.again = this.body.tightensAgain(before);
    this.aimCue();
    if (KIYO_BODY.shore.wraps.includes(kind)) this.crawl(world);
  }

  crawl(world) {
    const { lake } = this.lair;
    if (this.cue.again || KiyoShore.land(lake, this.mark) < 1) return;
    const spot = this.source;
    this.voice(this.voices.land.crawl, world);
    world.water.splash('heavy', spot, world);
  }

  get source() {
    return this.cue && KIYO_BODY.shore.wraps.includes(this.cue.kind) ? KiyoPose.source(this.cue, this.lair.lake) : this.mark;
  }

  cueAngle(kind) {
    const center = kind === 'rim' ? this.lair.lake : this.mark;
    return Math.atan2(this.y - center.y, this.x - center.x);
  }

  aimCue() {
    if (this.cue) Object.assign(this.cue, { at: this.hitAt, mark: this.mark, angle: this.sweepAngle, inward: this.inwardFrom(this.mark) });
  }

  inwardFrom(mark) {
    const { lake } = this.lair;
    const { middle, settle } = KIYO_BODY.shore;
    const angle = KiyoShore.inward(lake, mark);
    const before = this.cue.inward ?? angle;
    const sure = Math.min(1, Math.hypot(lake.x - mark.x, lake.y - mark.y) / middle);
    return before + Math.atan2(Math.sin(angle - before), Math.cos(angle - before)) * settle * sure;
  }

  follow(player) {
    const { lake } = this.lair;
    const { behind = 0 } = this.move;
    const angle = Math.atan2(player.y - this.y, player.x - this.x);
    this.mark = this.lair.clamp({ x: player.x + Math.cos(angle) * behind, y: player.y + Math.sin(angle) * behind });
    this.sweepAngle = Math.atan2(player.y - lake.y, player.x - lake.x);
  }

  swimTo(point, step, gentle = 0) {
    const dx = point.x - this.x;
    const dy = point.y - this.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 1) return;
    const travel = Math.min(step, gentle > 0 ? distance * gentle : distance);
    this.x += (dx / distance) * travel;
    this.y += (dy / distance) * travel;
  }

  swimAround(center, distance, angle, dt, speed) {
    const { arrive } = KIYO_BODY.motion;
    const from = Math.atan2(this.y - center.y, this.x - center.x);
    const reach = Math.max(1, Math.hypot(this.x - center.x, this.y - center.y));
    const turn = Math.atan2(Math.sin(angle - from), Math.cos(angle - from));
    const most = (speed * dt) / Math.max(distance, reach);
    const turned = from + Math.max(-most, Math.min(most, turn * arrive * dt));
    const moved = reach + Math.max(-speed * dt, Math.min(speed * dt, (distance - reach) * arrive * dt));
    Object.assign(this, { x: center.x + Math.cos(turned) * moved, y: center.y + Math.sin(turned) * moved });
  }

  get placed() {
    return this.lunging || this.slidesAlong !== null || this.retreat !== null || (this.fakedAt !== null && this.state === 'windup') || this.collapsed;
  }

  glide(dt, before) {
    const { drift } = this;
    if (this.placed) {
      Object.assign(drift, { x: 0, y: 0 });
      return;
    }
    const keep = Math.exp(-KIYO_BODY.motion.glide * dt);
    drift.x = drift.x * keep + ((this.x - before.x) / dt) * (1 - keep);
    drift.y = drift.y * keep + ((this.y - before.y) / dt) * (1 - keep);
    this.x = before.x + drift.x * dt;
    this.y = before.y + drift.y * dt;
  }

  restSpot(player, distance = KIYO.rest.distance, beyond = 0) {
    const { lake } = this.lair;
    const inner = Math.hypot(lake.x - player.x, lake.y - player.y);
    const angle = inner > distance ? Math.atan2(lake.y - player.y, lake.x - player.x) : Math.atan2(this.y - player.y, this.x - player.x);
    return this.lair.clamp({ x: player.x + Math.cos(angle) * distance, y: player.y + Math.sin(angle) * distance }, beyond);
  }

  makeRoom(player, gap) {
    if (this.falling) return;
    const { lake } = this.lair;
    const apart = Math.hypot(this.x - player.x, this.y - player.y);
    const angle = apart > this.radius ? Math.atan2(this.y - player.y, this.x - player.x) : Math.atan2(lake.y - player.y, lake.x - player.x);
    const reach = Math.min(gap, apart + KIYO_BODY.motion.yield);
    Object.assign(this, this.lair.clamp({ x: player.x + Math.cos(angle) * reach, y: player.y + Math.sin(angle) * reach }));
  }

  settle(dt, player) {
    const { x, y } = this.restSpot(player);
    this.swimAround(player, Math.hypot(x - player.x, y - player.y), Math.atan2(y - player.y, x - player.x), dt, KIYO.rest.speed);
  }

  onScriptStart(name, world) {
    if (name !== 'dive') return;
    const { beyond, least } = KIYO.dive;
    const ashore = this.lair.ashore(this);
    this.backed = ashore > KIYO_BODY.motion.wet ? Math.max(least, ashore + beyond) : 0;
    if (this.backed) this.trace = this.body.neck.trace(this.skull);
    this.voice(this.voices.moves.below[0], world);
  }

  runScript(dt, clock, world) {
    if (this.script.name === 'dive') this.updateDive(dt, world);
    if (this.script?.name === 'hold') this.updateHold(dt, clock, world);
    if (this.script?.name === 'slip') this.updateSlip(dt, world);
    if (this.script?.name === 'leave') this.leave(dt, world);
  }

  withdraw(world) {
    this.letGo(world.game.clock);
    this.clearHazards();
    this.cancelAttack();
    this.slips = false;
    this.startScript('leave', world);
    this.retreat = new KiyoRetreat(this);
    this.voice(this.voices.body.leave, world);
  }

  leave(dt, world) {
    const wasUnder = this.under;
    this.retreat.update(dt, world.player);
    if (!this.under) return;
    if (!wasUnder || this.retreat.age - dt < this.retreat.lasts - KIYO.retreat.under) world.sound('kiyoSink', { at: this });
    this.hp = Math.min(this.maxHp, this.hp + (this.maxHp * dt) / KIYO.retreat.under);
  }

  turnBack(world) {
    this.retreat = null;
    this.script = null;
    this.state = 'chasing';
    this.brain.restUntil = this.time + KIYO.retreat.again;
    this.voice(this.voices.body.angry, world);
  }

  startAction(world) {
    if (!this.slips) return super.startAction(world);
    this.slips = false;
    this.startScript('slip', world);
    this.trace = this.body.neck.trace(this.skull);
    this.voice(this.voices.body.angry, world);
    return true;
  }

  updateSlip(dt, world) {
    const { back, beyond, least, speed, close, maxTime, wait } = KIYO.slip;
    const { lair, trace } = this;
    if (this.slipping === 'back') {
      const share = Math.min(1, this.scriptTime / back);
      const spot = trace.at(share * share * (3 - 2 * share) * Math.max(least, lair.ashore(trace.at(0)) + beyond));
      if (lair.lake.contains(spot) && !lair.lake.contains(this)) this.voice(this.voices.moves.below[0], world);
      Object.assign(this, spot);
      return;
    }
    const spot = this.restSpot(world.player);
    if (Math.hypot(spot.x - this.x, spot.y - this.y) > close && this.scriptTime < back + maxTime) {
      this.angle = Math.atan2(spot.y - this.y, spot.x - this.x);
      this.swimTo(spot, speed * dt);
      return;
    }
    this.brain.restUntil = this.time + wait;
    this.finishScript();
  }

  updateDive(dt, world) {
    const { sink, speed, maxTime, close } = KIYO.dive;
    const { inside, from } = KIYO.burst;
    if (this.backing) {
      Object.assign(this, this.trace.at(KiyoShore.ease(this.scriptTime / KIYO.dive.back) * this.backed));
      return;
    }
    const time = this.scriptTime - (this.backed ? KIYO.dive.back : 0);
    if (time < sink) return;
    if (time - dt < sink) this.voice(this.voices.moves.below[1], world);
    const quarry = this.quarry(world);
    const spot = this.lair.clamp(quarry, -inside);
    if (Math.hypot(spot.x - this.x, spot.y - this.y) > close && time < sink + maxTime) {
      this.angle = Math.atan2(spot.y - this.y, spot.x - this.x);
      this.swimTo(spot, speed * dt);
      return;
    }
    this.script = null;
    this.angle = Math.atan2(quarry.y - this.y, quarry.x - this.x);
    this.perform(this.lair.ashore(quarry) > from ? 'burst' : 'erupt', 0, world);
  }

  updateHold(dt, clock, world) {
    const { grip } = this;
    grip.update(clock, world);
    if (grip.finished) {
      this.grip = null;
      this.finishScript();
      return;
    }
    this.angle = Math.atan2(grip.player.y - this.y, grip.player.x - this.x);
    const mark = { x: grip.player.x, y: grip.player.y };
    Object.assign(this.cue, { grip, mark, inward: this.inwardFrom(mark) });
    this.circleRing(grip.player, KIYO.hold.ring[0], KIYO.surge.speed, dt);
  }

  circleRing(center, radius, speed, dt) {
    this.swimAround(center, radius + KIYO.coilHead, Math.atan2(this.y - center.y, this.x - center.x), dt, speed);
  }

  trackTarget(player, dt, world) {
    if (this.diving && !this.stalking) return;
    super.trackTarget(player, dt, world);
    if (this.lungeEnd) this.lungeEnd = this.lair.clamp(this.lungeEnd);
    this.follow(player);
    this.aimCue();
  }

  updateWindup(clock, world, dt) {
    const { move } = this;
    if (this.surge) {
      const { distance, speed } = KIYO.surge;
      this.swimTo(this.restSpot(world.player, distance, KIYO_LAKE.shore), speed * dt, KIYO.surge.arrive * dt);
      this.angle = Math.atan2(world.player.y - this.y, world.player.x - this.x);
    }
    if (this.ringing) this.circleRing(this.mark, move.ring[1], KIYO.rest.speed, dt);
    if (move.fake) this.pretend(move.fake, dt, world);
    super.updateWindup(clock, world, dt);
  }

  pretend({ at, time, reach, back }, dt, world) {
    const age = this.time - this.windupStartedAt - at;
    if (age < 0 || age >= time + back) return;
    if (this.fakedAt === null) {
      this.fakedAt = this.time;
      world.sound('kiyoFake', { at: this });
    }
    const speed = age < time ? reach / time : -reach / back;
    this.x += Math.cos(this.angle) * speed * dt;
    this.y += Math.sin(this.angle) * speed * dt;
  }

  advanceLunge(world, clock) {
    if (!this.lungeStart && this.moveId === 'burst') this.breach(world);
    super.advanceLunge(world, clock);
  }

  breach(world) {
    const { count, scale, arc } = KIYO.burst.spray;
    const { x, y, angle } = this;
    world.water.splash('blast', { x, y }, world);
    world.water.interaction.spray({ x, y }, count, scale, angle, arc);
    world.effects.ring(x, y, KIYO.ground.color, KIYO.dive.ring);
    world.camera.shake(KIYO.dive.shake);
  }

  pound(spot, world, wide = KIYO.burst.dust.reach) {
    if (this.lair.lake.contains(spot)) return false;
    const { count, scale } = KIYO.burst.dust;
    for (let index = 0; index < count; index++) {
      const angle = (index / count) * Math.PI * 2;
      world.effects.add(new DustPuff(spot.x + Math.cos(angle) * wide, spot.y + Math.sin(angle) * wide, angle, CONFIG.combat.knockback.dust, scale));
    }
    this.voice(this.voices.land.thud, world);
    return true;
  }

  strike(clock, world) {
    const { moveId } = this;
    super.strike(clock, world);
    if (moveId === 'burst') this.pound(this, world, KIYO.burst.dust.wide);
    if (moveId !== 'erupt') return;
    this.burstUntil = this.time + KIYO_BODY.maw.stay;
    world.effects.ring(this.x, this.y, KIYO.ground.color, KIYO.dive.ring);
    world.camera.shake(KIYO.dive.shake);
    world.water.splash('blast', this, world);
  }

  answer(reaches, player, world, { catches = null } = {}) {
    const { clock } = world.game;
    if (!player.alive || !reaches(player)) {
      CombatSystem.resolveMiss(this.attackType, player, { clock, world, reaches });
      return;
    }
    const hits = catches ? { multiplier: KIYO.hold.first, effects: { ...CONFIG.combat.hitEffects.gold, knockback: false } } : {};
    const { outcome } = CombatSystem.resolveHit(this, player, { attackType: this.attackType, clock, world, ...hits });
    if (catches && outcome === 'hit' && player.alive) this.caught = new CoilHold(this, player, catches);
  }

  near(point, radius, player) {
    return Math.hypot(player.x - point.x, player.y - point.y) < radius + player.radius;
  }

  closeCoil(world) {
    const { player } = world;
    this.answer((spot) => this.near(this.mark, this.move.radius - player.radius, spot), player, world, { catches: {} });
    if (this.moveId === 'coil' && this.doubled && !this.caught) this.next = { id: 'coilSecond', world };
  }

  pullUnder(world) {
    const { lake } = this.lair;
    this.tailUntil = this.time + this.move.after;
    world.water.splash('heavy', this.mark, world);
    this.answer((spot) => this.near(this.mark, this.move.radius - world.player.radius, spot), world.player, world, { catches: { dragTo: { x: lake.x, y: lake.y } } });
  }

  flickTail(world) {
    this.tailUntil = this.time + this.move.after;
    if (!this.pound(this.mark, world)) world.water.splash('heavy', this.mark, world);
    world.effects.ring(this.mark.x, this.mark.y, KIYO.ground.color, { ...KIYO.ground.ring, endRadius: this.move.radius });
    this.answer((spot) => this.near(this.mark, this.move.radius - world.player.radius, spot), world.player, world);
  }

  sweepTail(world) {
    const { player } = world;
    const { lake } = this.lair;
    const { degrees, after } = this.move;
    this.tailUntil = this.time + after;
    const reaches = (spot) => {
      const angle = Math.atan2(spot.y - lake.y, spot.x - lake.x) - this.sweepAngle;
      return lake.contains(spot, this.sweepReach) && Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle))) <= (degrees * Math.PI) / 360;
    };
    world.camera.shake(KIYO.dive.shake);
    for (const share of KIYO.sweepMarks.shares) {
      const at = this.sweepAngle + share * (Math.PI / 2);
      const reach = lake.radiusAt(at) * KIYO.sweepMarks.reach;
      world.water.splash('blast', { x: lake.x + Math.cos(at) * reach, y: lake.y + Math.sin(at) * reach }, world);
    }
    this.answer(reaches, player, world);
  }

  startRecovery() {
    if (this.caught) {
      this.grip = this.caught;
      this.caught = null;
      this.startScript('hold');
      return;
    }
    const { next } = this;
    this.next = null;
    if (next) this.perform(next.id, 0, next.world);
    else super.startRecovery();
  }

  releaseSurge(clock, world) {
    if (this.lair.reaches(world.player)) {
      super.releaseSurge(clock, world);
      return;
    }
    this.surge = null;
    this.surgeVoice(world);
  }

  startRoar(world) {
    super.startRoar(world);
    this.next = null;
    this.lair.darken();
  }

  collapse(world) {
    this.letGo(world.game.clock);
    super.collapse(world);
    this.voice(this.voices.body.hurt, world);
    this.fallTo = this.fallSpot(world.player);
    const { lake } = this.lair;
    this.angle = Math.atan2(this.fallTo.y - lake.y, this.fallTo.x - lake.x) + KIYO.slip.lean;
    this.slips = true;
  }

  fallSpot(player) {
    const { lair } = this;
    const spot = lair.nearestShore(player);
    const room = this.radius + player.radius + KIYO.rest.beside;
    if (Math.hypot(spot.x - player.x, spot.y - player.y) >= room) return spot;
    const along = Math.atan2(player.y - lair.lake.y, player.x - lair.lake.x) + Math.PI / 2;
    return lair.nearestShore({ x: player.x + Math.cos(along) * room * KIYO.fallRoom, y: player.y + Math.sin(along) * room * KIYO.fallRoom });
  }

  get falling() {
    return this.collapsed && this.fallTo !== null && Math.hypot(this.fallTo.x - this.x, this.fallTo.y - this.y) > 4;
  }

  letGo(clock) {
    this.grip?.release(clock);
    this.caught?.release(clock);
    this.grip = null;
    this.caught = null;
    this.next = null;
  }

  update(dt, clock, world) {
    if (this.spent) {
      this.letGo(clock);
      return;
    }
    const before = { time: this.time, x: this.x, y: this.y };
    super.update(dt, clock, world);
    const step = this.time - before.time;
    if (step <= 0) return;
    this.travel(step, world);
    this.glide(step, before);
    this.stay();
    this.speed = Math.hypot(this.x - before.x, this.y - before.y) / step;
    this.motion.update(step);
    this.surf.update(step);
    if (this.lunging && this.lair.lake.contains(this)) this.churn(world);
    this.throat.update(step, world);
    this.body.move(step, clock, world);
  }

  pin(holder, clock, world) {
    this.letGo(clock);
    super.pin(holder, clock, world);
    this.cue = null;
    this.speed = 0;
    Object.assign(this.drift, { x: 0, y: 0 });
  }

  endure(dt, clock, world) {
    if (this.spent) return;
    const before = this.time;
    super.endure(dt, clock, world);
    const step = this.time - before;
    if (step <= 0) return;
    this.motion.update(step);
    this.surf.update(step);
    this.body.move(step, clock, world);
  }

  churn(world) {
    if (this.surf.marks.length === 0) world.sound('kiyoCurtain', { at: this });
    this.surf.raise(this, this.angle);
  }

  travel(dt, world) {
    if (this.falling) this.swimTo(this.fallTo, (Math.max(60, Math.hypot(this.fallTo.x - this.x, this.fallTo.y - this.y)) / KIYO.fall) * 3 * dt);
    if (!this.collapsed) this.fallTo = null;
    if (this.state === 'recovery') this.settle(dt, world.player);
    if (!this.canLand && !this.lair.lake.contains(this)) this.swimTo(this.lair.clamp(this, 0), KIYO.rest.homing * dt);
  }

  stay() {
    const { x, y } = this.lair.clamp(this);
    Object.assign(this, { x, y });
  }

  renderTelegraphArea(ctx) {
    if (this.attackStyle === 'cast') KiyoSigns.area(ctx, this);
    else super.renderTelegraphArea(ctx);
  }

  get mawOpen() {
    return this.moveId === 'erupt' ? KiyoMaw.openAt(this.time, this.hitAt) : 0;
  }

  render(ctx, clock) {
    this.surf.render(ctx);
    KiyoHeadArt.streaks(ctx, this.motion.trail);
    if (!this.diving) super.render(ctx, clock);
    else if (this.isFlashing()) {
      this.renderTelegraphArea(ctx);
      CueRing.render(ctx, this.x, this.y, this.radius, CONFIG.theme.telegraph[this.attackType], this.cueRemaining());
    }
    KiyoMaw.draw(ctx, this, this.mawOpen);
  }

  paintBody(ctx, _, __, clock) {
    const { motion, skull } = this;
    const { from, full } = KIYO_BODY.motion.emerge;
    const shown = Math.min(1, (skull.rise - from) / (full - from));
    if (shown <= 0 || this.mawOpen > 0) return;
    ctx.save();
    ctx.globalAlpha *= shown;
    KiyoHeadArt.draw(ctx, skull, {
      gape: motion.gape,
      squint: motion.squint,
      stretch: motion.stretch,
      swell: motion.swell,
      tongue: motion.tongue,
      eyes: this.collapsed ? 0.45 : 1,
      flash: clock < this.hitFlashUntil,
    });
    ctx.restore();
  }

  renderFace() {}

  glare(ctx) {
    if (!this.diving) KiyoHeadArt.sunkEyes(ctx, this.skull, 1);
  }
}
