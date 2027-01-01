import { CONFIG } from '../../data/config.js';
import { YORI, YORI_VIEW } from '../../data/yori/fight.js';
import { YORI_HOME_STAR } from '../../data/yori/look.js';
import { BladeArt } from '../../render/bosses/BladeArt.js';
import { ThreadArt } from '../../render/bosses/ThreadArt.js';
import { Easing } from '../../cinematics/Easing.js';
import { Projectile } from '../Projectile.js';
import { BladePath } from './BladePath.js';

const AWAY = ['poised', 'out'];
const COMING = ['tight', 'home'];

export class HomeBlade extends Projectile {
  constructor({ owner, map, moveId, path = null, spot = null, poise = YORI.blade.poise, wait = 0, tight = 0, arriveIn = null, curved = false }) {
    const start = spot ?? path.at(0);
    super({ x: start.x, y: start.y, angle: 0, speed: 0, radius: YORI.blade.radius, lifetime: Infinity, owner, hits: 'player', color: CONFIG.theme.telegraph.red, attackType: 'red', moveId });
    Object.assign(this, { map, path, poise, wait, tightFor: tight, arriveIn, curved });
    this.turn = 0;
    this.goal = null;
    this.entry = path ? path.at(path.length).angle : Math.PI / 2;
    this.enter(path ? 'poised' : 'stuck');
  }

  enter(stage) {
    this.stage = stage;
    this.stageAge = 0;
    this.traveled = 0;
    if (stage === 'out' || stage === 'home') return;
    this.passedThrough.clear();
    Object.assign(this, { cueShown: false, dodgeResolved: false, flashing: false });
  }

  get speed() {
    return this.stage === 'home' || this.stage === 'tight' ? this.homeSpeed : YORI.blade.out;
  }

  get coming() {
    return COMING.includes(this.stage);
  }

  get leaving() {
    return AWAY.includes(this.stage);
  }

  get opened() {
    if (this.stage === 'home') return 1;
    return this.stage === 'tight' ? Easing.clamp01(1 - (this.tightFor - this.stageAge) / YORI_HOME_STAR.open) : 0;
  }

  get left() {
    return (this.stage === 'tight' ? this.tightFor - this.stageAge : 0) + (this.path.length - this.traveled) / this.speed;
  }

  get canHit() {
    return this.alive && this.stage !== 'stuck' && !this.passedThrough.has(this.goal);
  }

  targetsIn(world) {
    return this.stage === 'out' || this.stage === 'home' ? super.targetsIn(world) : [];
  }

  isBlocked() {
    return false;
  }

  timeToReach(target) {
    if (this.stage === 'stuck') return Infinity;
    const held = this.stage === 'poised' ? this.poise - this.stageAge : this.stage === 'tight' ? this.tightFor - this.stageAge : 0;
    return Math.max(0, held) + this.path.reach(target, this.radius, this.traveled) / this.speed;
  }

  homeIn(player) {
    if (this.coming) return this.timeToReach(player);
    if (this.arriveIn !== null) return this.arriveIn - this.age;
    const { out, home, starRadius } = YORI.blade;
    const end = this.path?.at(this.path.length) ?? this;
    const held = this.stage === 'poised' ? this.poise - this.stageAge : 0;
    const flying = this.leaving ? (this.path.length - this.traveled) / out : 0;
    const waiting = this.stage === 'stuck' ? this.wait - this.stageAge : this.wait;
    return held + flying + waiting + this.tightFor + Math.max(0, Math.hypot(player.x - end.x, player.y - end.y) - starRadius - player.radius) / home;
  }

  update(dt, clock, world) {
    this.goal = this.owner.quarry(world);
    const { stage, opened } = this;
    super.update(dt, clock, world);
    if (!this.alive) return;
    if (this.caught) {
      this.owner.catchBlade(this, world);
      return;
    }
    if (opened === 0 && this.opened > 0) world.sound('yoriUnfold', { at: this });
    if (stage !== this.stage) this.announce(world);
  }

  announce(world) {
    world.sound(this.owner.voices.blade[this.stage], { at: this });
    if (this.stage === 'out') this.owner.figure.strike(this.moveId);
    if (this.stage === 'home') this.owner.yankBlade(this, world);
  }

  advance(dt) {
    this.age += dt;
    this.stageAge += dt;
    if (this.stage === 'poised' && this.stageAge >= this.poise) this.enter('out');
    else if (this.stage === 'stuck' && this.isCalled()) this.tighten();
    else if (this.stage === 'tight' && this.stageAge >= this.tightFor) this.enter('home');
    if (this.stage !== 'out' && this.stage !== 'home') return;
    this.turn += dt * YORI_VIEW.spin;
    this.traveled += this.speed * dt;
    this.place();
    if (this.traveled < this.path.length) return;
    if (this.stage === 'out') this.enter('stuck');
    else this.caught = true;
  }

  place() {
    const { x, y, angle } = this.path.at(this.traveled);
    Object.assign(this, { x, y, angle, vx: Math.cos(angle) * this.speed, vy: Math.sin(angle) * this.speed });
  }

  isCalled() {
    return this.arriveIn === null ? this.stageAge >= this.wait : this.age >= this.arriveIn - YORI.blade.lead;
  }

  tighten() {
    const { home, flight, least, past, starRadius } = YORI.blade;
    const from = { x: this.x, y: this.y };
    const aim = { x: this.goal.x, y: this.goal.y };
    const hand = this.owner.hand;
    this.path = this.curved ? BladePath.through(from, aim, hand, this.map) : BladePath.turning(from, aim, hand, past, this.map);
    this.homeSpeed = home;
    this.radius = starRadius;
    this.turn = -Math.PI / 2;
    Object.assign(this, { attackType: 'gold', color: CONFIG.theme.telegraph.gold });
    if (this.arriveIn !== null) {
      const distance = this.path.reach(this.goal, this.radius);
      const time = Math.min(flight, distance / home);
      if (Number.isFinite(distance) && time > 0) this.homeSpeed = distance / time;
      this.tightFor = Math.max(least, this.arriveIn - this.age - time);
    }
    this.enter('tight');
    this.place();
  }

  onDefended(clock, world) {
    this.alive = false;
    this.owner.breakBlade(this, world);
  }

  onHit(world, target, { outcome }) {
    return outcome !== 'defended';
  }

  renderGround(ctx, hand, order) {
    ThreadArt.ground(ctx, this, hand, order);
  }

  render(ctx) {
    BladeArt.flying(ctx, this);
    this.renderCue(ctx);
  }
}
