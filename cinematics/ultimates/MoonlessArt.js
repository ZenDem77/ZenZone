import { MOON } from '../../data/katana/moon.js';
import { KatanaFigure } from '../../entities/katana/KatanaFigure.js';
import { KatanaPose } from '../../entities/katana/KatanaPose.js';
import { LineCut } from '../../effects/katana/LineCut.js';
import { MoonCut } from '../../effects/katana/MoonCut.js';
import { MoonShape } from '../../render/MoonShape.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { Comfort } from '../../systems/Comfort.js';
import { CONFIG } from '../../data/config.js';
import { Easing } from '../Easing.js';
import { UltimateArt } from './UltimateArt.js';

const TAU = Math.PI * 2;
const STEP = 1 / 60;

export class MoonlessArt extends UltimateArt {
  constructor(ultimate) {
    super(ultimate);
    const { seed, night, clouds } = this.settings.art;
    const random = new SeededRandom(seed + 3);
    this.stars = Array.from({ length: night.stars }, () => ({ angle: random.range(0, TAU), far: Math.sqrt(random.next()), size: random.range(0.6, 2.2), beat: random.range(0, TAU) }));
    this.sky = Array.from({ length: night.sky }, () => ({ x: random.next(), y: random.next(), size: random.range(0.8, 2.6), beat: random.range(0, TAU) }));
    this.clouds = Array.from({ length: clouds.count }, () => ({ y: random.range(...clouds.high), wide: random.range(...clouds.wide), tall: random.range(...clouds.tall), speed: random.range(...clouds.speed), from: random.range(-0.4, 1.1), opacity: random.range(0.25, 0.7) }));
    this.passed = 0;
  }

  planStrikes(random) {
    const { count, first, last, reach: [near, far], lean, turn: spread, moves } = this.settings.art.strikes;
    const { center, targets, angle } = this.ultimate;
    const reach = this.settings.radius;
    return Array.from({ length: count }, (_, index) => {
      const mark = index < targets.length * 2 ? targets[index % targets.length] : null;
      const turn = random.range(0, TAU);
      const away = reach * 0.6 * Math.sqrt(random.next());
      const half = random.range(near, far);
      const way = angle + Math.PI / 2 + index * spread + random.range(-lean, lean);
      return { at: first + ((last - first) * index) / count, x: mark?.x ?? center.x + Math.cos(turn) * away, y: mark?.y ?? center.y + Math.sin(turn) * away, way, dx: Math.cos(way) * half, dy: Math.sin(way) * half, move: moves[index % moves.length], seed: 1 + index * 7 };
    });
  }

  get hidesPlayer() {
    return true;
  }

  traceMark(ctx, size) {
    const { turn, gap, slip } = this.settings.art.mark;
    const [dx, dy] = [Math.cos(turn), Math.sin(turn)];
    for (const side of [1, -1]) {
      const x = (dx * slip - dy * gap) * size * side;
      const y = (dy * slip + dx * gap) * size * side;
      ctx.moveTo(x + dx * size * side, y + dy * size * side);
      ctx.arc(x, y, size, turn + (side > 0 ? 0 : Math.PI), turn + (side > 0 ? Math.PI : TAU));
      ctx.closePath();
    }
  }

  poseFigure(puppet) {
    puppet.fillMoon();
    puppet.heavy.beginCharge(this.settings.art.closeUp.early);
  }

  renderBackdrop(ctx, time, share) {
    const { width, height } = CONFIG.canvas;
    const { moon } = this.settings.art.closeUp;
    const waned = Easing.inOut(Easing.clamp01((share - moon.from) / (moon.to - moon.from)));
    ctx.fillStyle = this.colors.core;
    this.sky.forEach(({ x, y, size, beat }) => {
      ctx.globalAlpha = (0.25 + 0.75 * waned) * (0.55 + 0.45 * Math.sin(time * 5 + beat));
      ctx.beginPath();
      ctx.arc(x * width, y * height, size, 0, TAU);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.translate(width * moon.x, height * moon.y - share * moon.drift);
    const glow = ctx.createRadialGradient(0, 0, moon.radius * 0.8, 0, 0, moon.radius * 1.9);
    glow.addColorStop(0, this.colors.mid);
    glow.addColorStop(1, `${this.colors.mid}00`);
    ctx.globalAlpha = 0.4 * (1 - waned);
    ctx.fillStyle = glow;
    ctx.fillRect(-width, -height, width * 2, height * 2);
    ctx.globalAlpha = 1;
    MoonShape.render(ctx, moon.radius, 1 - waned, { colors: MOON.colors, tilt: moon.tilt, line: moon.line, back: 1 });
    ctx.restore();
    this.clouds.forEach(({ y, wide, tall, speed, from, opacity }) => {
      const x = (from + time * speed) * width;
      const veil = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      veil.addColorStop(0, this.colors.ink);
      veil.addColorStop(1, `${this.colors.ink}00`);
      ctx.save();
      ctx.globalAlpha = opacity;
      ctx.translate(x, y * height);
      ctx.scale(wide * width, tall * height);
      ctx.fillStyle = veil;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    });
  }

  renderGround(ctx, share) {
    const { night } = this.settings.art;
    const { x, y } = this.ultimate.center;
    const open = Easing.out(Easing.clamp01(share / night.open));
    const radius = this.settings.radius * (0.7 + 0.3 * open);
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = open;
    const dark = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
    dark.addColorStop(0, this.colors.ink);
    dark.addColorStop(0.72, this.colors.dark);
    dark.addColorStop(1, this.colors.dark);
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    ctx.fill();
    ctx.fillStyle = this.colors.core;
    this.stars.forEach(({ angle, far, size, beat }) => {
      ctx.globalAlpha = open * (0.3 + 0.4 * Math.sin(share * 9 + beat) ** 2);
      ctx.beginPath();
      ctx.arc(Math.cos(angle) * far * radius * 0.97, Math.sin(angle) * far * radius * 0.97, size, 0, TAU);
      ctx.fill();
    });
    this.strokeRing(ctx, radius, open);
    ctx.restore();
  }

  strokeRing(ctx, radius, opacity, width = 1) {
    [[this.colors.deep, 14, 0.35], [this.colors.mid, 5, 0.6], [this.colors.core, 1.8, 1]].forEach(([color, line, share]) => {
      ctx.globalAlpha = opacity * share;
      ctx.strokeStyle = color;
      ctx.lineWidth = line * width;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, TAU);
      ctx.stroke();
    });
  }

  static sliver(ctx, from, to, half) {
    const [dx, dy] = [to.x - from.x, to.y - from.y];
    const long = Math.hypot(dx, dy) || 1;
    const [nx, ny] = [(-dy / long) * half, (dx / long) * half];
    const [mx, my] = [(from.x + to.x) / 2, (from.y + to.y) / 2];
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.quadraticCurveTo(mx + nx * 2, my + ny * 2, to.x, to.y);
    ctx.quadraticCurveTo(mx - nx * 2, my - ny * 2, from.x, from.y);
    ctx.fill();
  }

  renderStrikes(ctx, share) {
    const { draw, glow, show } = this.settings.art.strikes;
    const near = Easing.in(Easing.clamp01((share - 0.8) / 0.2));
    ctx.save();
    this.strikes.forEach((cut) => {
      const age = share - cut.at;
      if (age <= 0) return;
      const head = Easing.out(Math.min(1, age / draw)) * 2 - 1;
      const from = { x: cut.x - cut.dx, y: cut.y - cut.dy };
      const to = { x: cut.x + cut.dx * head, y: cut.y + cut.dy * head };
      const fresh = Math.max(0, 1 - age / glow) ** 2;
      if (fresh > 0) {
        ctx.fillStyle = this.colors.deep;
        ctx.globalAlpha = 0.7 * fresh;
        MoonlessArt.sliver(ctx, from, to, 15 * fresh);
        ctx.fillStyle = this.colors.mid;
        ctx.globalAlpha = fresh;
        MoonlessArt.sliver(ctx, from, to, 7 * fresh);
      }
      ctx.fillStyle = this.colors.core;
      ctx.globalAlpha = Math.min(1, 0.5 + fresh + near * 0.5);
      MoonlessArt.sliver(ctx, from, to, 0.7 + 2.6 * fresh + near * 1.1);
    });
    this.renderSweep(ctx, share, near);
    const now = this.strikes.findLast(({ at }) => share >= at);
    if (now && share - now.at < show) this.renderFlash(ctx, now, (share - now.at) / show);
    if (share >= this.settings.art.sheathe.from) this.renderSheathing(ctx, share);
    ctx.restore();
  }

  renderSweep(ctx, share, near) {
    const { from, to, arc } = this.settings.art.sweep;
    const drawn = Easing.out(Easing.clamp01((share - from) / (to - from)));
    if (drawn <= 0) return;
    const { x, y } = this.ultimate.center;
    const half = (arc * Math.PI) / 360;
    const fresh = Math.max(0, 1 - (share - from) / 0.12) ** 2;
    ctx.globalAlpha = Math.min(1, 0.7 + fresh + near * 0.3);
    ctx.strokeStyle = this.colors.core;
    ctx.lineCap = 'round';
    ctx.lineWidth = 2.2 + 5 * fresh + near * 1.5;
    ctx.beginPath();
    ctx.arc(x, y, this.settings.radius * 0.93, this.ultimate.angle - half, this.ultimate.angle - half + half * 2 * drawn);
    ctx.stroke();
  }

  figureFor(cut) {
    const { player } = this.ultimate;
    const { place, slide } = this.settings.art.strikes;
    const action = KatanaPose.action(cut.move);
    const pose = KatanaPose.sample(action, action.hit + 0.03, KatanaPose.named('home'));
    const figure = new KatanaFigure();
    figure.wear(player.body.figure.id);
    const spot = (back) => ({ x: cut.x + cut.dx * place - Math.cos(cut.way) * back, y: cut.y + cut.dy * place - Math.sin(cut.way) * back, radius: player.radius });
    for (let step = 0; step <= 10; step++) figure.update(STEP, spot(slide * (1 - step / 10) ** 2), pose, cut.way, step * STEP);
    return { figure, pose, at: spot(0) };
  }

  renderFlash(ctx, cut, share) {
    cut.shown ??= this.figureFor(cut);
    const { figure, pose, at } = cut.shown;
    ctx.globalAlpha = share < 0.7 ? 1 : 1 - (share - 0.7) / 0.3;
    figure.render(ctx, at, pose, cut.way, { color: this.ultimate.player.color });
  }

  renderSheathing(ctx, share) {
    const { player, center } = this.ultimate;
    const { from, start, until } = this.settings.art.sheathe;
    const passed = Easing.clamp01((share - from) / (1 - from));
    const action = KatanaPose.action('sheathe');
    const pose = KatanaPose.sample(action, start + (until - start) * passed, KatanaPose.named('ready'));
    this.calm ??= player.body.figure.still(center.x - player.x, center.y - player.y);
    ctx.globalAlpha = Easing.clamp01(passed / 0.12);
    this.calm.render(ctx, { x: center.x, y: center.y, radius: player.radius }, pose, player.body.facing, { color: player.color, light: 1 });
  }

  openCuts() {
    const { open, sweep } = this.settings.art;
    const { center, angle } = this.ultimate;
    const [thin, thick] = open.thick;
    const cuts = this.strikes.map((cut, index) => new LineCut({
      from: { x: cut.x - cut.dx, y: cut.y - cut.dy }, to: { x: cut.x + cut.dx, y: cut.y + cut.dy }, seed: cut.seed, night: index % 2 === 0, dust: open.dust,
      settings: { wait: index * open.late, line: 0, open: open.grow, close: open.close, thick: index % 2 ? thin : thick },
    }));
    const moon = new MoonCut({ x: center.x, y: center.y, angle, reach: this.settings.radius, arcDegrees: sweep.arc, phase: 3, seed: 5 });
    moon.age = moon.opensAt;
    return { cuts, moon };
  }

  renderFinish(ctx, age) {
    const { flash, burstLife, open } = this.settings.art;
    const { x, y } = this.ultimate.center;
    const { radius } = this.settings;
    this.opened ??= this.openCuts();
    const { cuts, moon } = this.opened;
    const step = (age - this.passed) * open.pace;
    this.passed = age;
    [...cuts, moon].forEach((effect) => effect.update(step));
    const share = Easing.clamp01(age / burstLife);
    ctx.save();
    ctx.translate(x, y);
    const light = Comfort.flash(flash.opacity) * (1 - Easing.clamp01(age / flash.life)) ** 1.5;
    if (light > 0) {
      ctx.globalAlpha = light;
      ctx.fillStyle = this.colors.paper;
      ctx.beginPath();
      ctx.arc(0, 0, radius * (1 + 0.1 * share), 0, TAU);
      ctx.fill();
    }
    if (share < 1) this.strokeRing(ctx, radius * (1 + flash.grow * Easing.out(share)), (1 - share) ** 1.4, 1 + 2 * (1 - share));
    ctx.restore();
    if (moon.alive) moon.renderUnder(ctx);
    cuts.filter(({ alive }) => alive).forEach((cut) => cut.render(ctx));
    if (moon.alive) moon.render(ctx);
  }

  renderScreen(ctx, age) {
    const { life, lines, width } = this.settings.art.slits;
    if (age >= life) return;
    const { width: wide, height } = CONFIG.canvas;
    const left = 1 - age / life;
    ctx.save();
    ctx.globalAlpha = left * Comfort.flash(1);
    ctx.fillStyle = this.colors.core;
    lines.forEach(({ turn, at }) => {
      const [dx, dy] = [Math.cos(turn) * wide, Math.sin(turn) * wide];
      const [x, y] = [wide / 2 - Math.sin(turn) * at * height, height / 2 + Math.cos(turn) * at * height];
      MoonlessArt.sliver(ctx, { x: x - dx, y: y - dy }, { x: x + dx, y: y + dy }, width * left);
    });
    ctx.restore();
  }
}
