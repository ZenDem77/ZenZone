import { DAGGER_WIRE_ART } from '../../data/dagger/wire.js';
import { CONFIG } from '../../data/config.js';
import { DustPuff } from '../../effects/DustPuff.js';
import { GroundBlur } from '../../effects/dagger/GroundBlur.js';
import { SonicRing } from '../../effects/dagger/SonicRing.js';
import { SmearBody } from '../../effects/dagger/SmearBody.js';
import { WindLines } from '../../effects/dagger/WindLines.js';
import { Comfort } from '../../systems/Comfort.js';

const { speed: SPEED, calm: CALM, color: COLOR } = DAGGER_WIRE_ART;

export class SpeedSense {
  constructor(player) {
    this.player = player;
    this.lines = new WindLines();
    this.reset();
  }

  reset() {
    this.flow = { x: 0, y: 0 };
    this.way = { x: 1, y: 0 };
    this.seen = null;
    this.stillFor = 0;
    this.at = null;
    this.running = false;
    this.idle = 0;
    this.gustAt = null;
  }

  get amount() {
    return Math.min(1, Math.hypot(this.flow.x, this.flow.y));
  }

  get strength() {
    return this.amount * (Comfort.reduceFlashes ? CALM : 1);
  }

  get lead() {
    return { x: this.flow.x * SPEED.lead, y: this.flow.y * SPEED.lead };
  }

  step(active, world, sounds) {
    const { x, y } = this.player;
    const far = this.at ? Math.hypot(x - this.at.x, y - this.at.y) : 0;
    const moves = active && far > SPEED.least && far < SPEED.leap;
    if (moves) this.way = { x: (x - this.at.x) / far, y: (y - this.at.y) / far };
    this.at = { x, y };
    this.idle = moves ? 0 : this.idle + 1;
    if (moves && !this.running) this.launch(world, sounds.launch.sound);
    else if (this.running && (this.idle >= SPEED.rest || !active)) this.stop(world, sounds.stop.sound);
    if (this.running) this.bend(world);
  }

  launch(world, sound) {
    this.running = true;
    const { x, y } = this.player;
    const back = Math.atan2(-this.way.y, -this.way.x);
    world.sound(sound);
    world.effects.add(new SonicRing(this.player, back + Math.PI));
    world.effects.fanSparks(x, y, back, COLOR, SPEED.launch.sparks);
    this.dust(world, back, SPEED.launch.dust);
  }

  stop(world, sound) {
    this.running = false;
    const ahead = Math.atan2(this.way.y, this.way.x);
    world.sound(sound);
    this.dust(world, ahead, SPEED.stop.dust);
    world.effects.gust(this.player.x + this.way.x * SPEED.stop.gust.ahead, this.player.y + this.way.y * SPEED.stop.gust.ahead, SPEED.stop.gust.radius, SPEED.stop.gust.time);
  }

  dust(world, angle, { count, spread, apart, scale }) {
    const { x, y, radius } = this.player;
    for (let index = 0; index < count; index++) {
      const share = count === 1 ? 0 : index / (count - 1) - 0.5;
      const aside = angle + Math.PI / 2;
      const puff = new DustPuff(x + Math.cos(aside) * share * apart, y + radius * 0.5 + Math.sin(aside) * share * apart, angle + share * spread, CONFIG.combat.knockback.dust, scale);
      world.effects.add(puff);
    }
  }

  bend(world) {
    const { x, y } = this.player;
    const { gap, radius, time } = SPEED.wake;
    if (this.gustAt && Math.hypot(x - this.gustAt.x, y - this.gustAt.y) < gap) return;
    this.gustAt = { x, y };
    world.effects.gust(x, y, radius, time);
  }

  live(realDt, active) {
    const { x, y } = this.player;
    const far = this.seen ? Math.hypot(x - this.seen.x, y - this.seen.y) : 0;
    this.seen = { x, y };
    this.stillFor = far > 0 ? 0 : this.stillFor + realDt;
    const runs = active && this.running && this.stillFor < SPEED.grace;
    const goal = runs ? this.way : { x: 0, y: 0 };
    const pace = 1 - Math.exp(-(runs ? SPEED.rise : SPEED.fall) * realDt);
    this.flow = { x: this.flow.x + (goal.x - this.flow.x) * pace, y: this.flow.y + (goal.y - this.flow.y) * pace };
    if (this.amount < SPEED.gone && !runs) this.flow = { x: 0, y: 0 };
    this.lines.update(realDt);
  }

  get angle() {
    return Math.atan2(this.flow.y, this.flow.x);
  }

  renderGround(ctx, camera) {
    if (this.amount > 0) GroundBlur.render(ctx, camera, this.angle, this.strength);
  }

  renderBody(ctx, clock) {
    if (this.amount > 0) SmearBody.render(ctx, this.player, clock, this.angle, this.strength * (this.player.hushed ?? 1));
  }

  renderWind(ctx, view) {
    if (this.amount > 0) this.lines.render(ctx, view, this.angle, this.strength);
  }
}
