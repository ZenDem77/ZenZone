import { PASH_BOW } from '../../data/pash/look.js';
import { ARENA_FLOOR } from '../../data/arena.js';
import { Easing } from '../Easing.js';

const TAU = Math.PI * 2;

export class PashBow {
  constructor(boss, world) {
    this.boss = boss;
    this.world = world;
    this.age = 0;
    this.spoke = false;
    this.wet = false;
    boss.state = 'chasing';
    boss.surge = null;
    boss.script = null;
    boss.figure.blow = null;
  }

  get length() {
    return PASH_BOW.time;
  }

  get alive() {
    return this.age < PASH_BOW.time;
  }

  ramp([from, to]) {
    return Easing.inOut(Easing.clamp01((this.age - from) / (to - from)));
  }

  update(dt) {
    const { boss, world } = this;
    this.age += dt;
    boss.time += dt;
    boss.figure.bow = Math.max(0.001, this.ramp(PASH_BOW.down));
    boss.figure.update(dt);
    boss.expression.id = 'gentle';
    if (!this.spoke && this.age >= PASH_BOW.voice) {
      this.spoke = true;
      world.sound('pashDeath', { at: boss });
    }
    if (!this.wet && this.age >= PASH_BOW.water) {
      this.wet = true;
      world.sound('pashSink', { at: boss });
    }
  }

  render(ctx) {
    const { boss, age } = this;
    const { x, y, radius } = boss;
    const { line, depth, rings, ring } = PASH_BOW;
    const down = this.ramp(PASH_BOW.sink) * depth * radius;
    const water = y + line * radius;
    this.half(ctx, water, 1, () => {
      ctx.globalAlpha = ARENA_FLOOR.reflection * (1 - this.ramp(PASH_BOW.sink));
      ctx.translate(x, y + radius * 1.9 - down * 0.5);
      ctx.scale(1, -1);
      ctx.translate(-x, -y);
      boss.paintBody(ctx, null, boss, boss.time);
    });
    this.half(ctx, water, -1, () => {
      ctx.translate(0, down);
      boss.paintBody(ctx, null, boss, boss.time);
      boss.renderFace(ctx, boss.time, boss);
    });
    rings.forEach((at) => {
      const share = (age - at) / ring.time;
      if (share <= 0 || share >= 1) return;
      const reach = radius * (ring.from + (ring.to - ring.from) * Easing.out(share));
      ctx.save();
      ctx.globalAlpha = 0.7 * (1 - share);
      ctx.strokeStyle = boss.kit.colors.glow;
      ctx.lineWidth = 3.5 * (1 - share) + 0.5;
      ctx.beginPath();
      ctx.ellipse(x, water, reach, reach * ring.flat, 0, 0, TAU);
      ctx.stroke();
      ctx.restore();
    });
  }

  half(ctx, water, side, paint) {
    const { x, radius } = this.boss;
    const reach = radius * 5;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - reach, side > 0 ? water : water - reach, reach * 2, reach);
    ctx.clip();
    paint();
    ctx.restore();
  }
}
