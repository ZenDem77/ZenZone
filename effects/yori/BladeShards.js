import { Easing } from '../../cinematics/Easing.js';
import { YORI_VIEW } from '../../data/yori/fight.js';
import { YORI_SHARDS, YORI_STAR_SHARDS } from '../../data/yori/look.js';

export class BladeShards {
  constructor({ x, y, big = false }) {
    this.settings = big ? YORI_STAR_SHARDS : YORI_SHARDS;
    const { count, speed, size, spin } = this.settings;
    const between = ([from, to]) => from + Math.random() * (to - from);
    this.x = x;
    this.y = y;
    this.age = 0;
    this.pieces = Array.from({ length: count }, (_, index) => ({
      angle: ((index + Math.random() * 0.8) / count) * Math.PI * 2,
      speed: between(speed),
      size: between(size),
      spin: between([-spin, spin]),
      turn: Math.random() * Math.PI * 2,
      bend: between([-0.35, 0.35]),
    }));
  }

  get alive() {
    return this.age < this.settings.time;
  }

  update(dt) {
    this.age += dt;
  }

  renderUnder() {}

  renderOver(ctx) {
    const { time, rise } = this.settings;
    const share = Easing.clamp01(this.age / time);
    const flown = Easing.out(share) * time * 0.5;
    ctx.save();
    ctx.globalAlpha = 1 - Easing.in(share);
    ctx.lineJoin = 'round';
    this.pieces.forEach(({ angle, speed, size, spin, turn, bend }) => {
      ctx.save();
      ctx.translate(this.x + Math.cos(angle) * speed * flown, this.y + Math.sin(angle) * speed * flown - Math.sin(share * Math.PI) * rise);
      ctx.rotate(turn + spin * flown);
      ctx.beginPath();
      ctx.moveTo(-size, size * 0.2);
      ctx.lineTo(size * bend, -size * 0.42);
      ctx.lineTo(size, size * 0.05);
      ctx.lineTo(size * 0.2, size * 0.45);
      ctx.closePath();
      ctx.strokeStyle = YORI_VIEW.ink;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fillStyle = YORI_VIEW.ironLight;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-size, size * 0.2);
      ctx.lineTo(size * bend, -size * 0.42);
      ctx.lineTo(size, size * 0.05);
      ctx.strokeStyle = YORI_VIEW.edge;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    });
    ctx.restore();
  }
}
