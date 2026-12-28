import { CONFIG } from '../../data/config.js';
import { KIYO_BODY } from '../../data/kiyo/body.js';
import { DEEP } from '../../data/kiyo/deep.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { DeepClock } from './DeepClock.js';
import { DeepHead } from './DeepHead.js';
import { DeepView } from './DeepView.js';
import { NightShore } from './NightShore.js';

const TAU = Math.PI * 2;
const { flat, shore } = DEEP;
const { colors, glints, flakes, rings } = flat;
const { ember, core } = KIYO_BODY.colors;

export class DeepFlat {
  static render(ctx, beat) {
    const { width, height } = CONFIG.canvas;
    const pose = { ...DeepClock.pose(beat), beat };
    const view = new DeepView(pose);
    ctx.save();
    ctx.fillStyle = colors.deep;
    ctx.fillRect(0, 0, width, height);
    DeepFlat.shore(ctx, view);
    DeepFlat.water(ctx, view, pose);
    DeepFlat.mirror(ctx, view, pose);
    DeepFlat.rings(ctx, view, pose);
    DeepFlat.sunkEyes(ctx, view, pose);
    DeepHead.draw(ctx, view, pose);
    DeepFlat.mist(ctx, view, pose);
    DeepFlat.snow(ctx, pose);
    DeepFlat.edges(ctx, pose);
    ctx.restore();
  }

  static panels({ eye }) {
    const { width } = CONFIG.canvas;
    const wide = (width * shore.wide) / (2 * eye.wide);
    const sides = wide < width ? [-1, 0, 1] : [0];
    return sides.map((side) => ({ middle: width / 2 + side * (wide - 1), wide, facing: side ? -1 : 1 }));
  }

  static shore(ctx, view) {
    const { horizon } = view;
    const picture = NightShore.painted();
    for (const { middle, wide, facing } of DeepFlat.panels(view)) {
      const tall = (wide * shore.height) / shore.width;
      ctx.save();
      ctx.translate(middle, horizon);
      ctx.scale(facing, 1);
      ctx.drawImage(picture, -wide / 2, -tall, wide, tall);
      ctx.scale(1, -1);
      ctx.globalAlpha = colors.mirror;
      ctx.drawImage(picture, 0, shore.height * 0.3, shore.width, shore.height * 0.7, -wide / 2, -tall * 0.7, wide, tall * 0.7);
      ctx.restore();
    }
  }

  static water(ctx, { eye, horizon }, { beat }) {
    const { width, height } = CONFIG.canvas;
    const shade = ctx.createLinearGradient(0, horizon, 0, height);
    colors.water.forEach(([at, color]) => shade.addColorStop(at, color));
    ctx.fillStyle = shade;
    ctx.fillRect(0, horizon, width, height - horizon);
    const moon = width * (0.5 + ((shore.moon.x - 0.5) * shore.wide) / (2 * eye.wide));
    const random = new SeededRandom(glints.seed);
    ctx.fillStyle = colors.shine;
    for (let index = 0; index < glints.count; index++) {
      const near = random.next() ** 1.7;
      const y = horizon + 3 + near * (height - horizon);
      const lit = index % 3 > 0;
      const x = (lit ? moon + (random.next() + random.next() - 1) * (70 + near * 190) : random.next() * width) + Math.sin(beat * 1.4 + index) * (3 + near * 12);
      const long = (14 + near * 120) * (0.5 + random.next() * 0.7);
      ctx.globalAlpha = (lit ? 0.42 : 0.1) * (0.35 + 0.65 * Math.sin(beat * (1.3 + random.next()) + index * 2.4) ** 2);
      ctx.beginPath();
      ctx.ellipse(x, y, long / 2, 0.7 + near * 3.4, 0, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  static sheet = null;

  static reflection(view, pose) {
    const { width, height } = CONFIG.canvas;
    const { share } = flat.mirror;
    if (DeepFlat.sheet?.width !== Math.round(width * share)) DeepFlat.sheet = Object.assign(document.createElement('canvas'), { width: Math.round(width * share), height: Math.round(height * share) });
    const ctx = DeepFlat.sheet.getContext('2d');
    ctx.setTransform(share, 0, 0, share, 0, 0);
    ctx.clearRect(0, 0, width, height);
    DeepHead.draw(ctx, view, pose, true);
    return DeepFlat.sheet;
  }

  static mirror(ctx, view, pose) {
    if (DeepHead.isUnder(view)) return;
    const { height, width } = CONFIG.canvas;
    const top = view.horizon;
    const { rows, opacity, share } = flat.mirror;
    const tall = (height - top) / rows;
    const picture = DeepFlat.reflection(view, pose);
    ctx.save();
    for (let row = 0; row < rows; row++) {
      const y = top + row * tall;
      ctx.globalAlpha = opacity * (1 - (0.75 * row) / rows);
      ctx.drawImage(picture, 0, y * share, width * share, tall * share, Math.sin(row * 1.7 + pose.beat * 3.1) * (1 + row * 0.5), y, width, tall + 0.5);
    }
    ctx.restore();
  }

  static ring(ctx, view, center, reach) {
    ctx.beginPath();
    for (let step = 0; step <= 72; step++) {
      const angle = (step / 72) * TAU;
      const { x, y } = view.ground(center[0] + Math.cos(angle) * reach, center[2] + Math.sin(angle) * reach * 1.25);
      if (step) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    ctx.stroke();
  }

  static rings(ctx, view, { beat, wave, head }) {
    ctx.save();
    ctx.strokeStyle = colors.shine;
    const under = beat - DEEP.closed;
    const [least, most] = rings.reach;
    for (let index = 0; index < rings.count; index++) {
      const age = under > 0 ? under * rings.closing - index * 0.24 : (beat * rings.rate + index / rings.count) % 1;
      if (age < 0) continue;
      ctx.globalAlpha = (under > 0 ? 0.5 * Math.exp(-age * 0.9) : 0.55 * wave * (1 - age));
      ctx.lineWidth = 2.4 - Math.min(1.6, age);
      DeepFlat.ring(ctx, view, head, under > 0 ? 0.15 + age * 1.5 : least + age * (most - least));
    }
    ctx.restore();
  }

  static sunkEyes(ctx, view, { eyes, head }) {
    if (eyes <= 0) return;
    for (const side of [-1, 1]) {
      const [x, y, z] = view.world([flat.head.pupil.at[0] * side, flat.head.pupil.at[1], flat.head.pupil.at[2]]);
      const deep = Math.max(0, -y);
      const shown = Math.min(1, Math.max(0, (0.08 - y) / 0.12)) * Math.exp(-deep * 1.5) * eyes;
      if (shown <= 0.01) continue;
      const at = view.ground(x + (x - head[0]) * deep * 0.3, z + deep * 0.5);
      ctx.save();
      ctx.translate(at.x, at.y + 4);
      ctx.rotate(side * -0.13);
      ctx.scale(1, 0.2);
      GlowDisc.render(ctx, 0, 0, at.scale * (0.62 + deep * 0.5), ember, 0.8 * shown);
      GlowDisc.render(ctx, 0, 0, at.scale * (0.42 + deep * 0.3), ember, 0.9 * shown);
      GlowDisc.render(ctx, 0, 0, at.scale * 0.22, core, 0.8 * shown);
      ctx.restore();
    }
  }

  static mist(ctx, view, { beat, breath }) {
    const { width } = CONFIG.canvas;
    for (let index = 0; index < 6; index++) {
      const x = ((index * 0.23 + beat * 0.014 * (index % 2 ? 1 : -1) + 1) % 1) * width * 1.3 - width * 0.15;
      ctx.save();
      ctx.translate(x, view.horizon + 2);
      ctx.scale(3.4, 0.3);
      GlowDisc.render(ctx, 0, 0, 110, colors.mist, 0.16);
      ctx.restore();
    }
    if (breath <= 0 || breath >= 1) return;
    for (const side of [-1, 1]) {
      const { x, y, scale } = view.spot([side * (0.08 + 0.22 * breath), 0.05 + 0.12 * breath, 0.94]);
      GlowDisc.render(ctx, x, y, scale * (0.12 + 0.7 * breath), colors.mist, 0.3 * Math.sin(breath * Math.PI));
    }
  }

  static snow(ctx, { beat }) {
    const { width, height } = CONFIG.canvas;
    const random = new SeededRandom(flakes.seed);
    ctx.fillStyle = colors.snow;
    for (let index = 0; index < flakes.count; index++) {
      const near = random.next();
      const fall = (random.next() + beat * (0.05 + 0.07 * near)) % 1;
      const x = (random.next() * width + Math.sin(beat * 0.8 + index) * 16 + width - beat * 9) % width;
      ctx.globalAlpha = 0.18 + 0.32 * near;
      ctx.beginPath();
      ctx.ellipse(x, fall * height, 1 + near * 2, 1.3 + near * 2.7, 0, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  static edges(ctx, { veil }) {
    const { width, height } = CONFIG.canvas;
    const dark = ctx.createRadialGradient(width / 2, height * 0.5, height * 0.42, width / 2, height * 0.5, width * 0.64);
    dark.addColorStop(0, 'rgba(0, 0, 0, 0)');
    dark.addColorStop(1, 'rgba(0, 0, 0, 0.8)');
    ctx.fillStyle = dark;
    ctx.fillRect(0, 0, width, height);
    ctx.globalAlpha = 1 - veil;
    ctx.fillStyle = DEEP.fade.color;
    ctx.fillRect(0, 0, width, height);
    ctx.globalAlpha = 1;
  }
}
