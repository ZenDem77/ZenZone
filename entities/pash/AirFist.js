import { CONFIG } from '../../data/config.js';
import { PASH_VIEW } from '../../data/pash/fight.js';
import { FistArt } from '../../render/bosses/FistArt.js';
import { Projectile } from '../Projectile.js';

const SENT_LIFE = 4;

export class AirFist extends Projectile {
  constructor({ clenched, sentBack = null, turn = null, volley = {}, ...shot }) {
    super(shot);
    Object.assign(this, { clenched, sentBack, turn, volley, angle: shot.angle });
    this.stage = turn ? 'out' : 'straight';
    this.thrower = shot.owner;
    this.burst = null;
    this.traveled = 0;
    this.hangLeft = 0;
    this.inside = false;
    this.prey = null;
    this.mark = null;
  }

  get goal() {
    return this.mark ?? this.prey;
  }

  get armed() {
    return this.stage !== 'out';
  }

  get harmless() {
    return this.hits === 'player' && (['out', 'hang'].includes(this.stage) || (this.volley.hit === true && !this.passedThrough.has(this.prey)));
  }

  get canHit() {
    return this.alive && this.hits === 'player' && !this.volley.hit && !this.passedThrough.has(this.prey);
  }

  targetsIn(world) {
    return this.harmless ? [] : super.targetsIn(world);
  }

  isBlocked(map) {
    const outside = super.isBlocked(map);
    if (!outside) this.inside = true;
    return outside && this.inside;
  }

  gapTo(target) {
    return Math.max(0, Math.hypot(target.x - this.x, target.y - this.y) - this.radius - target.radius);
  }

  timeToReach(target) {
    if (this.stage === 'out' || (this.hits === 'player' && this.volley.hit)) return Infinity;
    if (this.stage === 'hang') return this.hangLeft + this.gapTo(target) / this.turn.back;
    return super.timeToReach(target);
  }

  landsIn(player) {
    if (this.stage !== 'out') return this.timeToReach(player);
    const { after, back, hang, notice } = this.turn;
    const left = after - this.traveled;
    const spot = { x: this.x + Math.cos(this.angle) * left, y: this.y + Math.sin(this.angle) * left };
    const flight = Math.max(0, Math.hypot(player.x - spot.x, player.y - spot.y) - this.radius - player.radius) / back;
    return left / Math.hypot(this.vx, this.vy) + Math.max(hang + flight, notice);
  }

  aim(angle, speed) {
    this.angle = angle;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
  }

  advance(dt) {
    if (this.stage === 'sent') this.aim(Math.atan2(this.thrower.y - this.y, this.thrower.x - this.x), this.sentBack.speed);
    if (this.stage === 'hang') {
      this.hang(dt);
      return;
    }
    super.advance(dt);
    this.traveled += Math.hypot(this.vx, this.vy) * dt;
    if (this.stage === 'out' && this.traveled >= this.turn.after) this.startHang();
  }

  startHang() {
    const { hang, notice, back } = this.turn;
    this.stage = 'hang';
    this.aim(this.angle, 0);
    this.hangLeft = Math.max(hang, notice - this.gapTo(this.goal) / back);
    this.turnFrom = { angle: this.angle, time: this.hangLeft };
  }

  hang(dt) {
    const { back, range } = this.turn;
    this.hangLeft = Math.max(0, this.hangLeft - dt);
    const wanted = Math.atan2(this.goal.y - this.y, this.goal.x - this.x);
    const { angle, time } = this.turnFrom;
    const turn = Math.atan2(Math.sin(wanted - angle), Math.cos(wanted - angle));
    this.angle = angle + turn * (1 - this.hangLeft / time);
    if (this.hangLeft > 0) return;
    this.stage = 'back';
    this.aim(wanted, back);
    this.lifetime = this.age + range / back;
  }

  update(dt, clock, world) {
    this.prey = world.player;
    const { stage } = this;
    if (this.volley.hit && !this.passedThrough.has(this.prey)) this.dodgeResolved = true;
    super.update(dt, clock, world);
    if (stage === 'out' && this.stage === 'hang') world.sound('pashTurnBack', { at: this });
    if (this.hits === 'player' && this.passedThrough.has(this.prey)) this.volley.hit = true;
  }

  onMissed(clock, world) {
    const dodged = super.onMissed(clock, world);
    if (dodged) this.volley.hit = true;
    return dodged;
  }

  onHit(world, target, { outcome }, clock) {
    if (this.stage === 'sent') {
      this.strikeThrower(world);
      return false;
    }
    this.volley.hit = true;
    if (outcome !== 'defended' || !this.sentBack) return false;
    this.sendBack(clock, world);
    return true;
  }

  sendBack(clock, world) {
    this.thrower.dropHazard(this.burst);
    Object.assign(this, { burst: null, stage: 'sent', owner: world.player, hits: 'enemies', attackType: 'parry', flashing: false, dodgeResolved: true, lifetime: this.age + SENT_LIFE });
    world.sound('pashSentBack', { at: this });
    world.effects.ring(this.x, this.y, CONFIG.theme.telegraph.gold, PASH_VIEW.sentBack);
  }

  strikeThrower(world) {
    const { thrower } = this;
    if (!thrower.collapsed) thrower.gauge.add('sentBack', thrower.time);
    world.sound('pashCaught', { at: thrower });
    world.effects.ring(this.x, this.y, CONFIG.theme.telegraph.gold, PASH_VIEW.clash);
    world.camera.shake(PASH_VIEW.slam);
  }

  render(ctx) {
    FistArt.fist(ctx, this);
    this.renderCue(ctx);
  }
}
