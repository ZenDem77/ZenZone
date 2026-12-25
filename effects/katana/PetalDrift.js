import { SeededRandom } from '../../render/SeededRandom.js';
import { MoonGhost } from './MoonGhost.js';
import { Petal } from './Petal.js';

const TAU = Math.PI * 2;

export class PetalDrift {
  constructor(player, { direction, petal, settings, seed, clock }) {
    const random = new SeededRandom(seed);
    this.settings = settings;
    this.age = 0;
    this.at = { x: player.x, y: player.y };
    this.angle = Math.atan2(direction.y, direction.x);
    this.ghost = new MoonGhost(player, { ...settings.ghost, x: player.x, y: player.y, clock });
    this.petals = Array.from({ length: settings.count }, (_, index) => this.shed(random, index));
    if (petal) this.petals.push({ ...this.shed(random, 0), ...petal, wait: 0, life: settings.life[1], color: settings.colors[0] });
  }

  shed(random, index) {
    const { spread, size, speed, fan, sway, fall, life, peel, colors, count } = this.settings;
    const from = random.range(0, TAU);
    const reach = spread * Math.sqrt(random.range(0, 1));
    const turn = this.angle + (random.range(-fan, fan) * Math.PI) / 180;
    const pace = random.range(...speed);
    return {
      x: this.at.x + Math.cos(from) * reach,
      y: this.at.y + Math.sin(from) * reach,
      vx: Math.cos(turn) * pace,
      vy: Math.sin(turn) * pace,
      size: random.range(...size),
      wait: (index / count) * peel,
      life: random.range(...life),
      phase: random.range(0, TAU),
      rate: random.range(...sway.rate),
      sway: random.range(...sway.size),
      fall: random.range(...fall),
      spin: random.range(-1.4, 1.4),
      turn: random.range(0, TAU),
      color: colors[index % colors.length],
    };
  }

  get alive() {
    return this.age < this.settings.life[1] + this.settings.peel;
  }

  update(realDt) {
    this.age += realDt;
    this.ghost.update(realDt);
  }

  static place({ x, y, vx, vy, wait, phase, rate, sway, fall, spin, turn }, age, drag) {
    const time = Math.max(0, age - wait);
    const blown = (1 - Math.exp(-drag * time)) / drag;
    const loose = 1 - Math.exp(-2.6 * time);
    const swing = phase + rate * time;
    const side = Math.sin(swing) - Math.sin(phase);
    return {
      x: x + vx * blown + sway * side * loose,
      y: y + vy * blown + fall * time * loose + sway * 0.32 * (Math.cos(2 * swing) - Math.cos(2 * phase)) * loose,
      angle: turn + spin * blown * 3 + Math.cos(swing) * 0.7 * loose,
      flip: Math.cos(swing * 1.35 + phase),
    };
  }

  render(ctx) {
    if (this.ghost.alive) this.ghost.render(ctx);
    this.renderBreath(ctx);
  }

  renderBreath(ctx) {
    const { width, reach, time, color, opacity } = this.settings.breath;
    const share = this.age / time;
    if (share >= 1) return;
    const eased = 1 - (1 - share) ** 3;
    const front = reach * (0.5 + eased);
    const back = front - reach * 1.5 * (1 - share);
    ctx.save();
    ctx.translate(this.at.x, this.at.y);
    ctx.rotate(this.angle);
    ctx.globalAlpha *= opacity * (1 - share) ** 1.4;
    ctx.fillStyle = color;
    for (const side of [-1, 0, 1]) {
      const y = side * width * 0.62;
      const shift = side === 0 ? 14 : -8;
      const half = (side === 0 ? 2.6 : 1.7) * (1 - share);
      ctx.beginPath();
      ctx.moveTo(back + shift, y);
      ctx.quadraticCurveTo((front + back) / 2 + shift, y - half * 2 + side * 5, front + shift, y + side * 8);
      ctx.quadraticCurveTo((front + back) / 2 + shift, y + half * 2 + side * 5, back + shift, y);
      ctx.fill();
    }
    ctx.restore();
  }

  renderOver(ctx) {
    const { drag, fade, back, vein, line } = this.settings;
    for (const petal of this.petals) {
      const left = petal.wait + petal.life - this.age;
      if (this.age < petal.wait || left <= 0) continue;
      const opacity = Math.min(1, left / fade, 0.35 + (this.age - petal.wait) * 14);
      Petal.render(ctx, { ...PetalDrift.place(petal, this.age, drag), size: petal.size * (0.7 + 0.3 * Math.min(1, left / fade)), color: petal.color, back, vein, line, opacity });
    }
  }
}
