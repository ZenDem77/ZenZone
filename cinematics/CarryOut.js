import { CARRY } from '../data/storyScenes.js';
import { WorldPortal } from '../effects/WorldPortal.js';
import { LaidWeapon } from '../render/LaidWeapon.js';
import { CinematicOverlay } from './CinematicOverlay.js';
import { Easing } from './Easing.js';

export class CarryOut {
  constructor(fall, world, again) {
    this.fall = fall;
    this.world = world;
    const { boss, game: { run } } = world;
    this.duration = again ? CARRY.again : CARRY.first;
    this.armed = run.story.door;
    this.time = 0;
    this.body = { x: fall.x, y: fall.y };
    this.from = { x: fall.x, y: fall.y };
    this.start = { x: boss.x, y: boss.y };
    const side = boss.x < fall.x ? -1 : 1;
    this.beside = { x: fall.x + side * CARRY.beside, y: fall.y };
    const portal = WorldPortal.spot(world.room);
    this.goal = { x: fall.x + (portal.x - fall.x) * CARRY.share, y: fall.y + (portal.y - fall.y) * CARRY.share };
    this.fired = 0;
    this.cues = [
      ...CARRY.steps.near.map((share) => [share, () => world.sound('carryStep')]),
      [CARRY.lift, () => world.sound('carryLift')],
      ...CARRY.steps.away.map((share) => [share, () => world.sound('carryStep')]),
      ...(this.armed ? [[CARRY.weapon, () => world.sound('weaponLaid')]] : []),
    ];
  }

  get finished() {
    return this.time >= this.duration;
  }

  get hudAlpha() {
    return 1 - Easing.clamp01(this.share / CARRY.turn);
  }

  get share() {
    return this.time / this.duration;
  }

  between(from, to) {
    return Easing.clamp01((this.share - from) / (to - from));
  }

  skip() {
    this.time = this.duration;
  }

  update(dt) {
    const { fall, world } = this;
    const { boss, player } = world;
    if (fall.age < CARRY.crack) fall.update(Math.min(dt, CARRY.crack - fall.age));
    this.time = Math.min(this.duration, this.time + dt);
    while (this.fired < this.cues.length && this.share >= this.cues[this.fired][0]) this.cues[this.fired++][1]();
    const { turn, lift, away } = CARRY;
    if (this.share < turn) {
      boss.mourn(player, dt);
      return;
    }
    boss.expression.snap(player);
    const near = Easing.inOut(this.between(turn, lift));
    const gone = Easing.inOut(this.between(away, 1));
    const spot = { x: this.start.x + (this.beside.x - this.start.x) * near, y: this.start.y + (this.beside.y - this.start.y) * near };
    boss.x = spot.x + (this.goal.x - this.from.x) * gone;
    boss.y = spot.y + (this.goal.y - this.from.y) * gone;
    boss.angle = near < 1 ? Math.atan2(this.beside.y - this.start.y, this.beside.x - this.start.x) : Math.atan2(this.goal.y - this.from.y, this.goal.x - this.from.x);
    const held = Easing.inOut(this.between(lift, away));
    this.body.x = this.from.x + (boss.x - this.from.x) * held;
    this.body.y = this.from.y + (boss.y - CARRY.height - this.from.y) * held;
  }

  render(ctx) {
    const { fall, world } = this;
    const { lift, away, fade, weapon } = CARRY;
    if (this.share < lift) fall.renderDim(ctx);
    const settle = Easing.clamp01(this.time / CARRY.settle);
    const held = Easing.inOut(this.between(lift, away));
    ctx.save();
    ctx.translate(this.body.x, this.body.y + Math.sin(this.time * CARRY.sway.rate) * CARRY.sway.lift * held);
    ctx.rotate((Math.PI / 2) * Easing.inOut(settle) - 0.25 * held);
    ctx.globalAlpha = 1 - 0.18 * settle;
    ctx.drawImage(fall.snapshot, -fall.half, -fall.half);
    ctx.restore();
    if (this.armed && this.share > weapon) LaidWeapon.render(ctx, world.player, this.body.x + 6, this.body.y + CARRY.weaponDrop);
    ctx.save();
    ctx.resetTransform();
    CinematicOverlay.renderFill(ctx, CARRY.dark, Easing.in(this.between(fade, 1)));
    ctx.restore();
  }
}
