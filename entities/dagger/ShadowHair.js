import { DAGGER_BODY } from '../../data/dagger/figure.js';
import { DAGGER_WIRE_ART } from '../../data/dagger/wire.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { FlameTongue } from './FlameTongue.js';

const { hair: WIRED } = DAGGER_WIRE_ART;
const TAU = Math.PI * 2;
const STILL = { x: 0, y: 0 };
const SWAY = 0.85;
const BACK = 0.58;
const SPREAD = 1.5;
const EMBERS = 2;
const FRINGE = [[0, 1], [1, 0.72], [2, 0.44]];

export class ShadowHair {
  constructor(settings) {
    this.settings = settings;
    const random = new SeededRandom(settings.seed);
    this.strands = Array.from({ length: settings.tongues }, (_, index) => ({
      across: settings.tongues === 1 ? 0 : (index / (settings.tongues - 1)) * 2 - 1,
      size: random.range(0.8, 1.22),
      rate: random.range(5, 7.5),
      phase: random.range(0, TAU),
      beat: random.range(7, 11),
      late: index * 2.1,
    }));
    this.fringe = Array.from({ length: 5 }, (_, index) => ({ place: index - 2, rate: random.range(2.5, 3.8), phase: random.range(0, TAU) }));
    this.embers = Array.from({ length: EMBERS }, () => ({ rate: random.range(0.7, 1.2), start: random.next(), side: random.range(-13, 13), phase: random.range(0, TAU) }));
  }

  layers(share) {
    const { layers, full } = this.settings;
    return share >= 1 ? [...layers.slice(0, -1), full] : layers;
  }

  rise(share) {
    const { least, grown } = DAGGER_BODY.hair;
    return least + grown * share;
  }

  strand({ across, size, rate, phase, beat, late }, layer, { rise, wind, clock }) {
    const root = Math.PI + across * SPREAD;
    const from = 12.5 - layer * 1.6;
    const rush = Math.min(1, Math.hypot(wind.x, wind.y));
    let direction = root + (Math.PI - root) * (BACK + 0.22 * rush);
    if (rush > 0) direction = Math.atan2(Math.sin(direction) * (1 - rush * 0.45) + wind.y * 0.75, Math.cos(direction) * (1 - rush * 0.45) + wind.x * 0.75);
    const swell = 1 + 0.12 * SWAY * Math.sin(clock * beat + late);
    return {
      x: -3 + Math.cos(root) * from * 0.6,
      y: Math.sin(root) * from,
      direction,
      length: this.settings.length * (1 - 0.42 * Math.abs(across)) * size * rise * swell * (1 - layer * 0.17) * (1 + DAGGER_BODY.hair.rush * rush),
      width: (6.2 - layer * 0.95) * (1 - 0.12 * Math.abs(across)),
      bend: -across * 0.35,
      phase,
      rate,
      sway: SWAY,
    };
  }

  traceLayer(ctx, layer, options) {
    ctx.beginPath();
    this.strands.forEach((strand) => FlameTongue.trace(ctx, this.strand(strand, layer, options), options.clock));
  }

  render(ctx, { share = 0, wind = STILL, clock = 0, flash = null, ink = this.settings.ink, out = 0, flare = 0, wired = false } = {}) {
    const { length, line } = this.settings;
    const rise = this.rise(share) * (1 - DAGGER_BODY.hair.out * out) * (1 + flare);
    const options = { rise, wind, clock };
    const layers = wired ? WIRED.layers : this.layers(share);
    layers.forEach((color, layer) => {
      this.traceLayer(ctx, layer, options);
      if (layer === 0) {
        ctx.strokeStyle = wired ? WIRED.ink : ink;
        ctx.lineWidth = line;
        ctx.stroke();
      }
      ctx.fillStyle = flash ?? color;
      ctx.fill();
      const cap = 14.5 - layer * 2.7;
      ctx.beginPath();
      ctx.ellipse(-5 - layer * 1.8, 0, cap * 0.72, cap, 0, 0, TAU);
      ctx.fill();
    });
    if (flash || out > 0) return;
    const opacity = ctx.globalAlpha;
    this.embers.forEach(({ rate, start, side, phase }, index) => {
      const t = (clock * rate + start) % 1;
      ctx.globalAlpha = opacity * (1 - t);
      ctx.fillStyle = index % 2 ? layers.at(-1) : layers[Math.min(2, layers.length - 1)];
      ctx.beginPath();
      FlameTongue.trace(ctx, { x: -14 - length * rise * (0.55 + t * 0.75) + wind.x * 6, y: side + Math.sin(clock * 4 + phase) * 3 + wind.y * length * 0.6, direction: Math.PI, length: 8 * (1 - t) + 2, width: 2.4 * (1 - t * 0.6), phase, rate: 6, sway: SWAY }, clock);
      ctx.fill();
    });
    ctx.globalAlpha = opacity;
  }

  renderFringe(ctx, { clock = 0, flash = null, inner, wired = false }) {
    const { layers } = wired ? WIRED : this.settings;
    for (const [layer, size] of FRINGE) {
      ctx.beginPath();
      this.fringe.forEach(({ place, rate, phase }) => FlameTongue.trace(ctx, {
        x: -1 - layer * 1.2,
        y: place * 5.2,
        direction: place * 0.26,
        length: (9.6 - Math.abs(place) * 0.9 + (place === 1 ? 2.4 : 0)) * size,
        width: 3.7 * size,
        bend: place % 2 ? 0.4 : -0.4,
        phase,
        rate,
        sway: SWAY,
      }, clock));
      if (layer === 0) {
        ctx.strokeStyle = inner;
        ctx.lineWidth = 2.4;
        ctx.stroke();
      }
      ctx.fillStyle = flash ?? layers[Math.min(layer, layers.length - 1)];
      ctx.fill();
    }
  }
}
