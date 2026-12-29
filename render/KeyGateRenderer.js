import { CONFIG } from '../data/config.js';
import { DUNGEON_RANKS, DUNGEON_VIEW, GATE_RULES } from '../data/dungeons.js';
import { GATE_KEY, GATE_KEYS } from '../data/usableItems.js';
import { ItemIcon } from '../ui/ItemIcon.js';
import { SeededRandom } from './SeededRandom.js';

const TAU = Math.PI * 2;
const part = (value, [from, to]) => Math.max(0, Math.min(1, (value - from) / (to - from)));
const overshoot = (share) => 1 + 2.70158 * (share - 1) ** 3 + 1.70158 * (share - 1) ** 2;

export class KeyGateRenderer {
  static opening(age) {
    return age === null ? 1 : Math.max(0, overshoot(part(age, GATE_KEY.turning.open)));
  }

  static teeth(ctx, { x, y, rank }, time, opening) {
    const { count, reach, size, width, spin } = GATE_KEY.teeth;
    const radius = GATE_RULES.radius * reach * opening;
    if (opening < 0.02) return;
    const tall = size * Math.min(1, opening);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(time * spin);
    ctx.lineJoin = 'miter';
    for (const [color, line] of [[DUNGEON_VIEW.outline, width + 3], [DUNGEON_RANKS[rank].color, width]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = line;
      ctx.beginPath();
      for (let index = 0; index < count; index++) {
        const [from, middle, to] = [0, 0.55, 1].map((step) => ((index + step) / count) * TAU);
        const out = radius + (index % 3 === 2 ? tall * 0.5 : tall);
        ctx.arc(0, 0, radius, from, middle);
        ctx.lineTo(Math.cos(middle) * out, Math.sin(middle) * out);
        ctx.arc(0, 0, out, middle, to);
        ctx.lineTo(Math.cos(to) * radius, Math.sin(to) * radius);
      }
      ctx.closePath();
      ctx.stroke();
    }
    ctx.restore();
  }

  static cracks(ctx, { x, y, rank, seed }, age) {
    const { crack, open, cracks, reach } = GATE_KEY.turning;
    const grown = part(age, [crack, open[0]]) ** 0.6;
    const seen = 1 - part(age, [open[1], GATE_KEY.turning.time]);
    if (grown <= 0 || seen <= 0) return;
    const random = new SeededRandom(seed);
    ctx.save();
    ctx.globalAlpha *= seen;
    ctx.translate(x, y);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let index = 0; index < cracks; index++) {
      const angle = ((index + random.range(-0.3, 0.3)) / cracks) * TAU;
      const length = reach * random.range(0.6, 1) * grown;
      ctx.moveTo(0, 0);
      for (let step = 1; step <= 4; step++) {
        const bend = angle + random.range(-0.22, 0.22);
        ctx.lineTo(Math.cos(bend) * length * (step / 4), Math.sin(bend) * length * (step / 4) * 0.72);
      }
    }
    for (const [color, width] of [[DUNGEON_VIEW.outline, 8], [DUNGEON_RANKS[rank].color, 4.5], ['#ffffff', 1.6]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    }
    ctx.restore();
  }

  static key(ctx, { x, y, rank }, age) {
    const { rise, turn, back, height, size, crack, open } = GATE_KEY.turning;
    const up = overshoot(part(age, [0, rise]));
    const turned = part(age, turn);
    const eased = turned * turned * (3 - 2 * turned);
    const wind = Math.sin(Math.PI * part(age, [rise * 0.7, turn[0] + 0.08])) * back;
    const drop = part(age, [crack, open[0]]) ** 2;
    if (drop >= 1) return;
    ctx.save();
    ctx.translate(x, y - height * up * (1 - drop));
    ctx.scale(up * (1 - drop * 0.7), up * (1 - drop * 0.7));
    ctx.rotate((eased * Math.PI) / 2 - wind);
    ItemIcon.draw(ctx, GATE_KEYS[rank], 0, 0, size * (CONFIG.itemDrops.size.gateKey / 11));
    ctx.restore();
  }
}
