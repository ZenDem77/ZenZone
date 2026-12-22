import { CONFIG } from '../data/config.js';

export class Bird {
  constructor(x, y, color) {
    this.settings = CONFIG.wildlife.birds;
    this.color = color;
    this.home = { x, y };
    this.settle();
  }

  settle() {
    this.x = this.home.x;
    this.y = this.home.y;
    this.height = 0;
    this.age = Math.random() * 10;
    this.side = Math.random() < 0.5 ? -1 : 1;
    this.flight = null;
  }

  takeOff(angle, delay = 0, height = 0) {
    const { speed } = this.settings;
    this.flight = { angle, delay, age: 0, speed: speed.min + Math.random() * (speed.max - speed.min) };
    this.height = height;
  }

  update(dt) {
    this.age += dt;
    const { flight } = this;
    if (!flight) {
      if (Math.random() < dt * this.settings.turnChance) this.side *= -1;
      return;
    }
    flight.age += dt;
    if (flight.age < flight.delay) return;
    const time = flight.age - flight.delay;
    const speed = flight.speed * Math.min(1, 0.35 + time * 1.6);
    this.x += Math.cos(flight.angle) * speed * dt;
    this.y += Math.sin(flight.angle) * speed * 0.7 * dt;
    this.height = Math.min(this.settings.cruise, this.height + this.settings.climb * dt);
    this.side = Math.cos(flight.angle) < 0 ? -1 : 1;
  }

  get airborne() {
    return Boolean(this.flight) && this.flight.age >= this.flight.delay;
  }

  renderShadow(ctx) {
    const { shadow, cruise } = this.settings;
    ctx.globalAlpha = shadow.opacity * (1 - 0.5 * (this.height / cruise));
    ctx.fillStyle = shadow.color;
    ctx.beginPath();
    ctx.ellipse(this.x, this.y + 2, 7, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  render(ctx) {
    const { outline, beak, flapRate, size } = this.settings;
    const { airborne } = this;
    const peck = !airborne && Math.sin(this.age * 1.7) > 0.35 ? Math.abs(Math.sin(this.age * 9)) : 0;
    ctx.save();
    ctx.translate(this.x, this.y - this.height);
    ctx.scale(this.side * size, size);
    ctx.lineWidth = 1.6;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = outline;
    ctx.fillStyle = this.color.wing;
    ctx.beginPath();
    ctx.moveTo(-5, -4);
    ctx.lineTo(-14, -6);
    ctx.lineTo(-13, -1);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
    ctx.save();
    ctx.rotate(peck * 0.5);
    ctx.fillStyle = beak;
    ctx.beginPath();
    ctx.moveTo(10, -10);
    ctx.lineTo(15, -8);
    ctx.lineTo(10, -7);
    ctx.fill();
    ctx.fillStyle = this.color.body;
    ctx.beginPath();
    ctx.ellipse(0, -4, 8, 5.5, -0.2, 0, Math.PI * 2);
    ctx.moveTo(11.5, -9);
    ctx.arc(7, -9, 4.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fill();
    ctx.fillStyle = outline;
    ctx.beginPath();
    ctx.arc(8.5, -9.5, 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = this.color.wing;
    ctx.beginPath();
    if (airborne) {
      const flap = Math.sin(this.age * flapRate) * 13;
      ctx.moveTo(4, -5);
      ctx.quadraticCurveTo(-2, -7 - flap, -11, -6 - flap * 1.2);
      ctx.quadraticCurveTo(-5, -3, -4, -3);
    } else ctx.ellipse(-2, -5, 6, 3.4, 0.25, 0, Math.PI * 2);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
    ctx.restore();
  }
}
