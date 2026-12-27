import { CONFIG } from '../../data/config.js';
import { AGONY_LIDS } from '../../data/reaper/agony.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { Easing } from '../Easing.js';
import { Track } from '../worldEnd/Track.js';

const TAU = Math.PI * 2;
const { width: WIDTH, height: HEIGHT } = CONFIG.canvas;
const GRAY = ['#3d4144', '#9a9d9c', '#1a1c1e'];
const RED = ['#5e0510', '#ff3b2a', '#170204'];

export class AgonyFlat {
  constructor(times) {
    this.times = times;
    const random = new SeededRandom(7331);
    this.fibers = Array.from({ length: 130 }, () => ({ turn: random.range(0, TAU), from: random.range(0.28, 0.5), to: random.range(0.75, 1), width: random.range(0.006, 0.02), light: random.next() < 0.45 }));
    this.veins = Array.from({ length: 15 }, (_, index) => ({ side: index % 2 ? 1 : -1, y: random.range(-0.2, 0.2), long: random.range(0.3, 0.75), bend: random.range(-0.1, 0.1), width: random.range(1, 3) }));
    this.clouds = Array.from({ length: 34 }, () => ({ turn: random.range(0, TAU), far: random.range(0.35, 1.3), at: random.next(), wide: random.range(90, 230), tone: random.next(), puffs: Array.from({ length: 6 }, () => ({ x: random.range(-1, 1), y: random.range(-0.35, 0.35), r: random.range(0.35, 0.7) })) }));
    this.shores = Array.from({ length: 28 }, (_, index) => ({ turn: (index / 28) * TAU, far: random.range(0.62, 0.92) }));
  }

  render(ctx, time) {
    const { flight } = this.times;
    ctx.save();
    ctx.fillStyle = AGONY_LIDS.color;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.translate(WIDTH / 2, HEIGHT / 2);
    if (time < flight) this.renderEye(ctx, time);
    else this.renderWorld(ctx, time);
    ctx.restore();
  }

  almond(ctx, long, open) {
    ctx.beginPath();
    ctx.moveTo(-long, 34);
    ctx.bezierCurveTo(-long * 0.5, -250 * open + 20, long * 0.42, -270 * open, long, -26);
    ctx.bezierCurveTo(long * 0.45, 210 * open, -long * 0.4, 215 * open, -long, 34);
    ctx.closePath();
  }

  renderEye(ctx, time) {
    const { snap, red, flight } = this.times;
    const open = time < snap ? 0.035 * Math.max(0, Math.sin(time * 19)) : Easing.out(Easing.clamp01((time - snap) / 0.1));
    if (open <= 0.004) return;
    const burnt = Track.smooth(time, red, red + (flight - red) * 0.55);
    const shaken = time > red ? (1 - burnt * 0.6) * 7 : 0;
    ctx.save();
    ctx.translate(Math.sin(time * 131) * shaken, Math.cos(time * 117) * shaken);
    const near = 1 + 0.1 * Track.smooth(time, snap, flight);
    ctx.scale(near, near);
    this.almond(ctx, 430, open);
    ctx.clip();
    const white = ctx.createRadialGradient(-30, -20, 60, 0, 0, 430);
    white.addColorStop(0, burnt > 0.5 ? '#6b3a38' : '#8f8984');
    white.addColorStop(0.55, burnt > 0.5 ? '#43181a' : '#4f4a49');
    white.addColorStop(1, '#0c0607');
    ctx.fillStyle = white;
    ctx.fillRect(-460, -280, 920, 560);
    this.renderVeins(ctx, 0.35 + 0.65 * burnt);
    this.renderIris(ctx, 172, { burnt, pupil: time < red ? 0.36 : 0.36 - 0.28 * Easing.out(Easing.clamp01((time - red) / 0.1)) });
    if (time < red) this.renderBlade(ctx, Easing.in(Easing.clamp01((time - snap) / (red - snap))));
    const shade = ctx.createLinearGradient(0, -240, 0, 60);
    shade.addColorStop(0, 'rgba(5, 1, 2, 0.95)');
    shade.addColorStop(1, 'rgba(5, 1, 2, 0)');
    ctx.fillStyle = shade;
    ctx.fillRect(-460, -280, 920, 400);
    ctx.fillStyle = 'rgba(232, 240, 248, 0.85)';
    ctx.beginPath();
    ctx.ellipse(-62, -58, 21, 15, -0.5, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  renderVeins(ctx, share) {
    ctx.strokeStyle = '#8a1420';
    ctx.lineCap = 'round';
    for (const { side, y, long, bend, width } of this.veins) {
      ctx.globalAlpha = 0.7 * share;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(side * 430, y * 430);
      ctx.bezierCurveTo(side * 350, (y + bend) * 430, side * (430 - long * 160), (y - bend) * 420, side * (430 - long * 270 * share), (y + bend * 0.4) * 360);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  renderIris(ctx, radius, { burnt, pupil }) {
    const [deep, light, rim] = burnt > 0.5 ? RED : GRAY;
    const fill = ctx.createRadialGradient(0, 0, radius * 0.1, 0, 0, radius);
    fill.addColorStop(0, light);
    fill.addColorStop(0.45, deep);
    fill.addColorStop(1, rim);
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    ctx.fill();
    for (const { turn, from, to, width, light: bright } of this.fibers) {
      ctx.fillStyle = bright ? light : rim;
      ctx.globalAlpha = bright ? 0.5 : 0.6;
      ctx.beginPath();
      ctx.moveTo(Math.cos(turn) * from * radius, Math.sin(turn) * from * radius);
      ctx.lineTo(Math.cos(turn - width) * to * radius, Math.sin(turn - width) * to * radius);
      ctx.lineTo(Math.cos(turn + width) * to * radius, Math.sin(turn + width) * to * radius);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#020001';
    ctx.beginPath();
    ctx.arc(0, 0, radius * pupil, 0, TAU);
    ctx.fill();
  }

  renderBlade(ctx, share) {
    const size = 40 + 130 * share;
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, 168, 0, TAU);
    ctx.clip();
    ctx.rotate(-0.35);
    ctx.fillStyle = '#171013';
    ctx.beginPath();
    ctx.moveTo(-size, size * 0.4);
    ctx.quadraticCurveTo(-size * 0.1, -size * 0.75, size * 0.95, -size * 0.32);
    ctx.quadraticCurveTo(size * 0.05, -size * 0.3, -size, size * 0.4);
    ctx.fill();
    ctx.strokeStyle = '#a01826';
    ctx.lineWidth = 2 + share * 4;
    ctx.beginPath();
    ctx.moveTo(size * 0.95, -size * 0.32);
    ctx.quadraticCurveTo(size * 0.05, -size * 0.3, -size, size * 0.4);
    ctx.stroke();
    ctx.fillStyle = '#1b1414';
    ctx.fillRect(size * 0.82, -size * 0.5, size * 0.07, size * 1.7);
    ctx.restore();
  }

  puff(ctx, x, y, radius, bright) {
    const tone = bright ? '176, 188, 206' : '92, 104, 124';
    const fill = ctx.createRadialGradient(x, y, 0, x, y, radius);
    fill.addColorStop(0, `rgba(${tone}, 0.6)`);
    fill.addColorStop(0.55, `rgba(${tone}, 0.32)`);
    fill.addColorStop(1, `rgba(${tone}, 0)`);
    ctx.fillStyle = fill;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  renderWorld(ctx, time) {
    const { flight, world, spread, blink } = this.times;
    const out = Easing.out(Easing.clamp01((time - flight) / (blink - flight)));
    const radius = 2600 * (1 - out) ** 2.6 + 250;
    const burnt = spread === undefined ? 0 : Track.smooth(time, spread, blink);
    const land = ctx.createRadialGradient(-radius * 0.35, -radius * 0.35, radius * 0.1, 0, 0, radius);
    land.addColorStop(0, '#46525e');
    land.addColorStop(0.7, '#1c242d');
    land.addColorStop(1, '#07090d');
    ctx.fillStyle = land;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(96, 104, 98, 0.5)';
    ctx.beginPath();
    const coast = this.shores.map(({ turn, far }) => ({ x: Math.cos(turn) * far * radius * 0.9, y: Math.sin(turn) * far * radius * 0.8 }));
    coast.forEach((spot, index) => {
      const next = coast[(index + 1) % coast.length];
      const middle = [(spot.x + next.x) / 2, (spot.y + next.y) / 2];
      if (index === 0) ctx.moveTo((coast.at(-1).x + spot.x) / 2, (coast.at(-1).y + spot.y) / 2);
      ctx.quadraticCurveTo(spot.x, spot.y, ...middle);
    });
    ctx.closePath();
    ctx.fill();
    if (burnt > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, radius * burnt, 0, TAU);
      ctx.clip();
      this.renderIris(ctx, radius * 0.92, { burnt: 1, pupil: 0.17 });
      ctx.restore();
    }
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 46);
    glow.addColorStop(0, 'rgba(255, 120, 90, 1)');
    glow.addColorStop(0.2, 'rgba(220, 20, 24, 0.8)');
    glow.addColorStop(1, 'rgba(140, 0, 10, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-46, -46, 92, 92);
    const speed = 1 - Track.smooth(time, world - 0.1, blink);
    for (const { turn, far, at, wide, tone, puffs } of this.clouds) {
      const share = (at + (time - flight) * 1.9) % 1;
      const away = far * (1 - share) ** 1.8 * 900 + 40;
      ctx.globalAlpha = speed * Math.sin(Math.PI * share) * 0.8;
      const size = wide * (0.35 + 1.5 * (1 - share) ** 1.8);
      for (const { x, y, r } of puffs) this.puff(ctx, Math.cos(turn) * away + x * size, Math.sin(turn) * away + y * size, r * size, tone > 0.5);
    }
  }
}
