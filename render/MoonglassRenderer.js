import { MOONGLASS_VIEW } from '../data/arena.js';
import { ARENA_TEXT } from '../data/arenaText.js';
import { GlowDisc } from '../effects/GlowDisc.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { OutlinedText } from '../ui/OutlinedText.js';
import { BossPicture } from './BossPicture.js';
import { PropPainter } from './PropPainter.js';
import { SeededRandom } from './SeededRandom.js';

const TAU = Math.PI * 2;

export class MoonglassRenderer {
  constructor(landscape) {
    this.place = landscape.moonglass;
    this.stones = landscape.props.filter(({ kind }) => kind === 'moonstone');
    this.random = new SeededRandom(MOONGLASS_VIEW.seed);
    this.slabs = this.laySteps();
    this.rubble = this.layPath();
    const { pool } = this.place;
    this.stars = Array.from({ length: MOONGLASS_VIEW.stars }, () => {
      const angle = this.random.next() * TAU;
      const reach = Math.sqrt(this.random.next()) * pool * 0.95;
      return { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach, size: this.random.range(0.7, 1.9), phase: this.random.next() * TAU };
    });
  }

  laySteps() {
    const { rings, gap, wear } = MOONGLASS_VIEW.steps;
    const { random } = this;
    return [...rings].reverse().flatMap(({ radius, count, depth, missing }) => Array.from({ length: count }, (_, index) => {
      const gone = random.next() < missing;
      const from = ((index + gap / 2) / count) * TAU;
      const to = ((index + 1 - gap / 2) / count) * TAU;
      const rough = () => random.range(-wear, wear);
      const corner = (angle, reach) => [Math.cos(angle) * (reach + rough()), Math.sin(angle) * (reach + rough())];
      const points = [corner(from, radius - depth / 2), corner((from + to) / 2, radius - depth / 2), corner(to, radius - depth / 2), corner(to, radius + depth / 2), corner(from, radius + depth / 2)];
      return gone ? null : { points, light: random.next() };
    })).filter(Boolean);
  }

  layPath() {
    const { from, to, spread, size } = MOONGLASS_VIEW.path;
    const { path } = this.place;
    const { random } = this;
    const legs = path.slice(1).map(([bx, by], index) => ({ ax: path[index][0], ay: path[index][1], bx, by, length: Math.hypot(bx - path[index][0], by - path[index][1]) }));
    const total = legs.reduce((sum, { length }) => sum + length, 0);
    const stones = [];
    let at = 0;
    while (at < total) {
      let left = at;
      const leg = legs.find(({ length }) => (left < length ? true : ((left -= length), false))) ?? legs.at(-1);
      const share = Math.min(1, left / leg.length);
      const angle = random.next() * TAU;
      const reach = random.next() * spread;
      const sides = random.int(5, 7);
      const radius = random.range(...size) * (0.8 + (0.5 * at) / total);
      stones.push({
        x: leg.ax + (leg.bx - leg.ax) * share + Math.cos(angle) * reach,
        y: leg.ay + (leg.by - leg.ay) * share + Math.sin(angle) * reach,
        lit: random.next() < 0.45,
        radius,
        points: Array.from({ length: sides }, (_, index) => {
          const turn = (index / sides) * TAU;
          const out = radius * random.range(0.75, 1.15);
          return [Math.cos(turn) * out, Math.sin(turn) * out * 0.72];
        }),
      });
      at += from + (to - from) * (at / total);
    }
    return stones;
  }

  static shape(ctx, points) {
    ctx.beginPath();
    points.forEach(([x, y], index) => (index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
  }

  render(ctx, system, world) {
    const { time } = world.map.visuals;
    this.renderPath(ctx, time);
    ctx.save();
    ctx.translate(this.place.x, this.place.y);
    this.renderSteps(ctx);
    ctx.beginPath();
    ctx.arc(0, 0, this.place.pool, 0, TAU);
    ctx.save();
    ctx.clip();
    this.renderWater(ctx, system, world, time);
    ctx.restore();
    this.renderRim(ctx, time);
    ctx.restore();
  }

  renderPath(ctx, time) {
    const { colors, path } = MOONGLASS_VIEW;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2;
    ctx.strokeStyle = colors.ink;
    for (const { x, y, points, lit, radius } of this.rubble) {
      if (lit) GlowDisc.render(ctx, x, y, path.glow + radius, colors.glow, 0.3 + 0.08 * Math.sin(time * 1.3 + x));
      ctx.save();
      ctx.translate(x, y + radius * 0.3);
      MoonglassRenderer.shape(ctx, points);
      ctx.fillStyle = colors.stepSide;
      ctx.fill();
      ctx.stroke();
      ctx.translate(0, -radius * 0.3);
      MoonglassRenderer.shape(ctx, points);
      ctx.fillStyle = lit ? colors.stepLight : colors.step;
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  renderSteps(ctx) {
    const { colors } = MOONGLASS_VIEW;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2;
    ctx.strokeStyle = colors.ink;
    for (const { points, light } of this.slabs) {
      ctx.save();
      ctx.translate(0, 5);
      MoonglassRenderer.shape(ctx, points);
      ctx.fillStyle = colors.stepSide;
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      MoonglassRenderer.shape(ctx, points);
      ctx.fillStyle = light > 0.72 ? colors.stepLight : colors.step;
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  renderWater(ctx, system, world, time) {
    const { colors } = MOONGLASS_VIEW;
    const { pool } = this.place;
    const { sight, glimpse } = system;
    const depth = ctx.createRadialGradient(0, 0, pool * 0.1, 0, 0, pool);
    depth.addColorStop(0, colors.water);
    depth.addColorStop(1, colors.deep);
    ctx.fillStyle = depth;
    ctx.fillRect(-pool, -pool, pool * 2, pool * 2);
    this.renderStars(ctx, time);
    this.renderMoon(ctx, time, sight ? 0 : 1);
    if (glimpse && !sight) this.renderGlimpse(ctx, glimpse, world.game.run);
    this.renderStones(ctx);
    if (sight) sight.renderMirror(ctx, pool);
    else this.renderSelf(ctx, system.late, world);
    MoonglassRenderer.ripples(ctx, system.rings, this.place, colors.star);
  }

  renderStars(ctx, time) {
    ctx.save();
    ctx.fillStyle = MOONGLASS_VIEW.colors.star;
    for (const { x, y, size, phase } of this.stars) {
      ctx.globalAlpha = 0.45 + 0.35 * Math.sin(time * 0.9 + phase);
      ctx.fillRect(x - size / 2, y - size / 2, size, size);
    }
    ctx.restore();
  }

  renderMoon(ctx, time, stir) {
    const { moon, colors } = MOONGLASS_VIEW;
    const { x, y, radius, strip, wobble, rate, craters } = moon;
    GlowDisc.render(ctx, x, y, radius * 2.3, colors.glow, 0.42);
    if (stir === 0) {
      MoonglassRenderer.stillMoon(ctx, colors.moon, colors.shade);
      return;
    }
    ctx.save();
    for (let row = -radius; row < radius; row += strip) {
      const middle = row + strip / 2;
      const half = Math.sqrt(Math.max(0, radius ** 2 - middle ** 2));
      const sway = Math.sin(time * rate + row * 0.13) * wobble * stir * (0.4 + (0.6 * (row + radius)) / (radius * 2));
      ctx.fillStyle = colors.moon;
      ctx.fillRect(x - half + sway, y + row, half * 2, strip + 0.6);
      ctx.fillStyle = colors.shade;
      for (const [cx, cy, reach] of craters) {
        const wide = reach ** 2 - (middle - cy) ** 2;
        if (wide > 0) ctx.fillRect(x + cx - Math.sqrt(wide) + sway, y + row, Math.sqrt(wide) * 2, strip + 0.6);
      }
    }
    ctx.restore();
  }

  static stillMoon(ctx, face, shade) {
    const { moon } = MOONGLASS_VIEW;
    [[0, 0, moon.radius, face], ...moon.craters.map((crater) => [...crater, shade])].forEach(([x, y, radius, color]) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(moon.x + x, moon.y + y, radius, 0, TAU);
      ctx.fill();
    });
  }

  renderGlimpse(ctx, { entry, angle, age }, run) {
    const { time, scale, opacity, color, reach } = MOONGLASS_VIEW.glimpse;
    const share = age / time;
    const along = (share - 0.5) * 2 * reach;
    const { half } = BossPicture.of(entry, run, color);
    ctx.save();
    ctx.globalAlpha = opacity * Math.sin(Math.PI * share);
    const size = half * 2 * scale;
    BossPicture.draw(ctx, entry, run, Math.cos(angle) * along, Math.sin(angle) * along * 0.7, size, color);
    ctx.restore();
  }

  renderStones(ctx) {
    const { reflection } = MOONGLASS_VIEW;
    ctx.save();
    ctx.globalAlpha = reflection.stone;
    this.stones.forEach((stone) => {
      ctx.save();
      ctx.translate((stone.x - this.place.x) * 0.72, (stone.y - this.place.y) * 0.72);
      ctx.scale(0.9, -0.9);
      PropPainter.paint(ctx, stone, null);
      ctx.restore();
    });
    ctx.restore();
  }

  renderSelf(ctx, late, { player, game }) {
    if (!late || !player.alive) return;
    const { opacity, drop } = MOONGLASS_VIEW.reflection;
    MoonglassRenderer.mirrored(ctx, player, game.clock, { x: late.x - this.place.x, y: late.y - this.place.y + player.radius * drop }, opacity);
  }

  static mirrored(ctx, player, clock, { x, y }, opacity) {
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.translate(x, y);
    ctx.scale(1, -1);
    ctx.translate(-player.x, -player.y);
    player.renderSilhouette(ctx, clock);
    ctx.restore();
  }

  static ripples(ctx, list, from, color) {
    const { rings } = MOONGLASS_VIEW;
    const strength = ctx.globalAlpha;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = rings.width;
    for (const { x, y, age } of list) {
      const share = age / rings.time;
      const radius = rings.from + (rings.to - rings.from) * (1 - (1 - share) ** 2);
      ctx.globalAlpha = strength * rings.opacity * (1 - share);
      ctx.beginPath();
      ctx.ellipse(x - from.x, y - from.y, radius, radius * 0.62, 0, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }

  renderRim(ctx, time) {
    const { colors } = MOONGLASS_VIEW;
    const { pool } = this.place;
    ctx.save();
    ctx.strokeStyle = colors.ink;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(0, 0, pool, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = colors.rim;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.65 + 0.2 * Math.sin(time * 1.1);
    ctx.beginPath();
    ctx.arc(0, 0, pool - 4, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  renderLight(ctx, time, dimming) {
    const { light, colors } = MOONGLASS_VIEW;
    const { x, y } = this.place;
    const strength = (1 - dimming) * (0.9 + 0.1 * Math.sin(time * 0.8));
    if (strength <= 0) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    GlowDisc.render(ctx, x, y, light.glow, colors.glow, light.glowOpacity * strength);
    const beam = ctx.createLinearGradient(0, y - light.height, 0, y + 40);
    beam.addColorStop(0, `${colors.glow}00`);
    beam.addColorStop(1 - light.foot * 2 / light.height, colors.glow);
    beam.addColorStop(1, `${colors.glow}00`);
    ctx.fillStyle = beam;
    for (const [wide, share] of [[1, 0.5], [0.6, 0.8]]) {
      ctx.globalAlpha = light.opacity * strength * share;
      ctx.beginPath();
      ctx.moveTo(x - light.width * wide * 0.8, y - light.height);
      ctx.lineTo(x + light.width * wide * 0.8, y - light.height);
      ctx.lineTo(x + light.width * wide, y);
      ctx.quadraticCurveTo(x, y + 60 * wide, x - light.width * wide, y);
      ctx.fill();
    }
    ctx.fillStyle = colors.star;
    for (let index = 0; index < light.motes; index++) {
      const rise = (time * light.rate * (0.5 + ((index * 7) % 5) / 8) * 0.3 + index / light.motes) % 1;
      ctx.globalAlpha = 0.7 * Math.sin(Math.PI * rise) * strength;
      ctx.beginPath();
      ctx.arc(x + Math.sin(index * 4.7 + rise * 3) * light.width * 0.85, y - rise * light.height * 0.5, 1.8, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  static label(ctx, { x, y }, simple) {
    const { name, hint, drop, gap } = MOONGLASS_VIEW.label;
    const pick = (entry) => TutorialText.pick(entry, simple, TutorialText.values());
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    OutlinedText.render(ctx, pick(ARENA_TEXT.name), x, y + drop, name);
    OutlinedText.render(ctx, pick(ARENA_TEXT.look), x, y + drop + gap, hint);
    ctx.restore();
  }
}
