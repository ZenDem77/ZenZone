import { SeededRandom } from '../../render/SeededRandom.js';
import { Comfort } from '../../systems/Comfort.js';
import { INK } from '../../data/worldEnd/ink.js';
import { Tint } from './Tint.js';
import { ScreenFit } from '../../systems/ScreenFit.js';

const TAU = Math.PI * 2;

export class InkShow {
  constructor(frames, painter) {
    this.frames = frames;
    this.painter = painter;
  }

  indexAt(time) {
    let at = 0;
    for (let index = 0; index < this.frames.length; index++) {
      at += this.frames[index].hold;
      if (time < at) return index;
    }
    return this.frames.length - 1;
  }

  static heldColors({ puppet, accent, color }) {
    const { trail } = puppet.look?.weapon ?? {};
    const glow = trail?.accent ?? color;
    return { ...INK.colors, ...INK.held, mid: trail?.mid ?? accent, glow, deep: Tint.vivid(glow, INK.deepLight), vivid: Tint.vivid(glow, INK.vividLight) };
  }

  static tones({ tone }, colors) {
    if (tone === 'pale' && !Comfort.reduceFlashes) return { paper: colors.pale, ink: colors.ink, half: colors.mid };
    return { paper: colors.ink, ink: tone === 'dark' ? colors.pale : colors.vivid, half: colors.deep };
  }

  render(ctx, time, parried) {
    const index = this.indexAt(time);
    const frame = this.frames[index];
    const held = parried && index >= INK.heldFrom;
    const colors = held ? this.painter.heldColors : INK.colors;
    const tones = InkShow.tones(frame, colors);
    const random = new SeededRandom(INK.seed + index * 17);
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.fillStyle = tones.paper;
    ScreenFit.fill(ctx);
    this.painter.paint(ctx, frame, { tones, random, held, index });
    ctx.translate(ScreenFit.middle, 372);
    if (frame.spikes) InkShow.spikes(ctx, frame.spikes, tones.ink, random);
    if (frame.lines) InkShow.lines(ctx, frame.lines, tones.half, random);
    ctx.restore();
  }

  static spikes(ctx, width, color, random) {
    ctx.fillStyle = color;
    INK.spikeAngles.forEach((base) => {
      [[0, 1], [0.05, 0.24], [-0.06, 0.14]].forEach(([offset, scale]) => {
        const angle = base + offset + random.range(-0.03, 0.03);
        const half = width * scale * 0.5;
        const near = random.range(250, 340);
        const dx = Math.cos(angle);
        const dy = Math.sin(angle);
        ctx.beginPath();
        ctx.moveTo(dx * near, dy * near * 0.8);
        ctx.lineTo(dx * 1500 - dy * half, dy * 1500 + dx * half);
        ctx.lineTo(dx * 1500 + dy * half, dy * 1500 - dx * half);
        ctx.fill();
      });
    });
  }

  static lines(ctx, count, color, random) {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let index = 0; index < count; index++) {
      const angle = ((index + random.range(-0.4, 0.4)) / count) * TAU;
      const half = random.range(0.003, 0.017);
      const start = random.range(280, 480);
      ctx.moveTo(Math.cos(angle) * start, Math.sin(angle) * start * 0.8);
      ctx.lineTo(Math.cos(angle - half) * 1500, Math.sin(angle - half) * 1500);
      ctx.lineTo(Math.cos(angle + half) * 1500, Math.sin(angle + half) * 1500);
      ctx.closePath();
    }
    ctx.fill();
  }

  static cracks(ctx, { share, color, half, random, width = 9 }) {
    const arms = 11;
    for (let arm = 0; arm < arms; arm++) {
      let angle = (arm / arms) * TAU + random.range(-0.2, 0.2);
      let x = 0;
      let y = 0;
      const points = [[0, 0]];
      const long = 900 * share * random.range(0.7, 1.15);
      const steps = 9;
      for (let step = 1; step <= steps; step++) {
        angle += random.range(-0.34, 0.34);
        x += (Math.cos(angle) * long) / steps;
        y += (Math.sin(angle) * long) / steps;
        points.push([x, y]);
        if (step > 1 && step < steps && random.next() > 0.45) InkShow.taper(ctx, [[x, y], [x + Math.cos(angle + 0.9) * long * 0.16, y + Math.sin(angle + 0.9) * long * 0.16]], width * 0.5 * (1 - step / steps), half);
      }
      InkShow.taper(ctx, points, width * random.range(0.8, 1.7), color);
    }
  }

  static taper(ctx, points, width, color) {
    const last = points.length - 1;
    const edge = (index, side) => {
      const [bx, by] = points[Math.max(0, index - 1)];
      const [ax, ay] = points[Math.min(last, index + 1)];
      const length = Math.hypot(ax - bx, ay - by) || 1;
      const half = width * (1 - index / last) * side;
      return [points[index][0] - ((ay - by) / length) * half, points[index][1] + ((ax - bx) / length) * half];
    };
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let index = 0; index <= last; index++) ctx.lineTo(...edge(index, 1));
    for (let index = last; index >= 0; index--) ctx.lineTo(...edge(index, -1));
    ctx.fill();
  }

  static slit(ctx, width, tones, colors, random) {
    [[2.6, colors.deep, 0.5], [1.6, colors.mid, 1], [1, colors.pale, 1]].forEach(([scale, color, opacity]) => {
      ctx.globalAlpha = opacity;
      ctx.fillStyle = color;
      ctx.beginPath();
      const steps = 26;
      const rough = (index) => (width * scale) / 2 + random.range(-0.24, 0.24) * width * (index % 2 ? 1 : 0.3);
      for (let index = 0; index <= steps; index++) ctx.lineTo(-rough(index) * (0.55 + 0.9 * Math.abs(index / steps - 0.5)), -420 + (index / steps) * 840);
      for (let index = steps; index >= 0; index--) ctx.lineTo(rough(index) * (0.55 + 0.9 * Math.abs(index / steps - 0.5)), -420 + (index / steps) * 840);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  static shield(ctx, reach, tones) {
    ctx.save();
    ctx.translate(ScreenFit.middle, 372);
    for (const side of [-1, 1]) {
      [[1.5, tones.half], [1, tones.ink]].forEach(([grow, color]) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(side * reach * 0.36, -300 * (0.85 + grow * 0.15));
        ctx.quadraticCurveTo(side * (reach + 46 * grow), 0, side * reach * 0.36, 300 * (0.85 + grow * 0.15));
        ctx.quadraticCurveTo(side * (reach - 46 * grow), 0, side * reach * 0.36, -300 * (0.85 + grow * 0.15));
        ctx.fill();
      });
      ctx.fillStyle = tones.ink;
      for (let index = -3; index <= 3; index++) {
        const y = index * 62;
        const x = side * (reach * 0.92 - Math.abs(index) ** 2 * 12);
        ctx.beginPath();
        ctx.moveTo(x, y - 9);
        ctx.lineTo(x + side * (90 - Math.abs(index) * 14), y + index * 14);
        ctx.lineTo(x, y + 9);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}
