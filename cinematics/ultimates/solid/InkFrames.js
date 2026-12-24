import { CONFIG } from '../../../data/config.js';
import { SOLID_ULTIMATE } from '../../../data/ultimates/solid.js';
import { SeededRandom } from '../../../render/SeededRandom.js';
import { Comfort } from '../../../systems/Comfort.js';
import { Easing } from '../../Easing.js';
import { Tint } from '../../worldEnd/Tint.js';
import { ImpactFrames } from '../ImpactFrames.js';
import { BattleGround } from './BattleGround.js';

const { ink } = SOLID_ULTIMATE;
const TONES = {
  pale: { paper: 'paper', light: 'core', dark: 'dark', soft: 'deep', faint: 'mid', stroke: 'dark', outline: 'dark', halo: 'paper', mark: 'dark', hot: 'deep' },
  color: { paper: 'deep', light: 'core', dark: 'dark', soft: 'ink', faint: 'mid', stroke: 'dark', outline: 'dark', halo: 'core', mark: 'core', hot: 'mid' },
  dark: { paper: 'dark', light: 'core', dark: 'dark', soft: 'deep', faint: 'ink', stroke: 'core', outline: 'core', halo: 'dark', mark: 'core', hot: 'mid' },
  calm: { paper: 'dark', light: 'deep', dark: 'dark', soft: 'ink', faint: 'ink', stroke: 'ink', outline: 'deep', halo: 'dark', mark: 'deep', hot: 'ink' },
};

export class InkFrames {
  constructor(art) {
    this.art = art;
    this.marks = BattleGround.canvas(ink.marks.width, ink.marks.height);
    this.painted = null;
  }

  static style(index) {
    return ink.frames[index];
  }

  static tone(index) {
    if (Comfort.reduceFlashes) return 'calm';
    return InkFrames.style(index).tone ?? ImpactFrames.settings.frames[index].tone;
  }

  static beat(held) {
    return Math.floor(held / ink.beat + 1e-6);
  }

  static key(index, held) {
    return `${index}:${InkFrames.beat(held)}`;
  }

  paint(index) {
    if (this.painted === index) return false;
    const { marks, art } = this;
    const { x, y, mark = 0, turn = 0, beams = 0 } = InkFrames.style(index);
    const { width, height } = CONFIG.canvas;
    const ctx = marks.getContext('2d');
    ctx.save();
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, marks.width, marks.height);
    ctx.globalCompositeOperation = 'lighter';
    ctx.scale(marks.width / width, marks.height / height);
    ctx.translate(width * x, height * y);
    ctx.rotate(turn);
    [[mark, ink.marks.first, () => art.traceMark(ctx, mark * height)], [beams, ink.marks.second, () => art.traceBeams(ctx, ink.marks.reach, beams)]].filter(([size]) => size > 0).forEach(([, color, trace]) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      trace();
      ctx.fill();
    });
    ctx.restore();
    this.painted = index;
    return true;
  }

  lens(index, held) {
    const { x, y, burst, fine, front, dots, shape, line = 1 } = InkFrames.style(index);
    const { colors, settings } = this.art;
    const tone = InkFrames.tone(index);
    const fresh = 1 - Easing.out(Easing.clamp01(held / ink.settle));
    const paints = Object.entries(TONES[tone]).map(([name, color]) => [`u${name[0].toUpperCase()}${name.slice(1)}`, Tint.bytes(colors[color])]);
    const [count, near, wide, dry] = burst;
    return {
      ...Object.fromEntries(paints), uFocus: [x, 1 - y], uSeed: ((settings.art.seed + index * 7) % 23) + InkFrames.beat(held) * 5 + 1,
      uBurst: [count, near * (1 - ink.surge * fresh), wide * (1 + ink.swell * fresh), dry], uFine: fine, uFront: front, uDots: dots, uShape: shape,
      uLine: ink.line * line * (1 + 0.7 * fresh), uDetail: tone === 'calm' ? 0.4 : 1, uPrint: ink.print.map((shift) => shift * (0.4 + fresh)),
    };
  }

  static punch(index, held) {
    const { settle, zoom, kick, beat } = ink;
    const fresh = 1 - Easing.out(Easing.clamp01(held / settle));
    const random = new SeededRandom(index * 31 + InkFrames.beat(held) + 1);
    const power = InkFrames.style(index).punch ?? 1;
    const room = 1 + zoom * power * fresh + ink.margin * Comfort.shake;
    const reach = kick * power * Comfort.shake * (0.35 + fresh);
    return { zoom: room, x: random.range(-reach, reach), y: random.range(-reach, reach) * 0.7, beat };
  }

  static render(ctx, canvas, index, held) {
    const { width, height } = CONFIG.canvas;
    const { zoom, x, y } = InkFrames.punch(index, held);
    const room = [(width * (zoom - 1)) / 2, (height * (zoom - 1)) / 2];
    const clamp = (value, most) => Math.min(most, Math.max(-most, value));
    ctx.drawImage(canvas, clamp(x, room[0]) - room[0], clamp(y, room[1]) - room[1], width * zoom, height * zoom);
  }
}
