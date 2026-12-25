import { SeededRandom } from '../../render/SeededRandom.js';
import { Easing } from '../Easing.js';
import { MageMarks } from './MageMarks.js';
import { UltimateArt } from './UltimateArt.js';

const TAU = Math.PI * 2;
const STEPS = 24;
const FREEZE_AT = 0.68;

export class StillwaterArt extends UltimateArt {
  constructor(ultimate) {
    super(ultimate);
    const { seed, jets, facets, shards } = this.settings.art;
    const { length, width } = this.settings;
    const random = new SeededRandom(seed + 1);
    this.jets = Array.from({ length: jets }, (_, index) => ({ at: (index / jets) * 0.46, along: (0.08 + 0.86 * (index / jets)) * length, side: random.range(-0.42, 0.42) * width, tall: random.range(150, 260), wide: random.range(18, 30) }));
    this.lip = Array.from({ length: 15 }, (_, index) => ({ share: index / 14, curl: random.range(0.75, 1.2), dip: random.range(-1, 1) }));
    this.facets = Array.from({ length: facets }, () => ({ across: random.range(-0.95, 0.95), deep: random.range(0.05, 0.9), size: random.range(24, 60), turn: random.range(0, TAU) }));
    this.shards = Array.from({ length: shards }, () => ({ along: random.range(0.02, 1), side: random.range(-0.6, 0.6), size: random.range(12, 36), turn: random.range(0, TAU), spin: random.range(-7, 7), rise: random.range(40, 210), out: random.range(0.2, 1.3), pale: random.next() > 0.5 }));
  }

  traceMark(ctx, size) {
    MageMarks.crystal(ctx, size * 1.05);
  }

  inLane(ctx, draw) {
    const { origin, angle } = this.ultimate;
    ctx.save();
    ctx.translate(origin.x, origin.y);
    ctx.rotate(angle);
    draw();
    ctx.restore();
  }

  renderGround(ctx, share) {
    const { length, width } = this.settings;
    this.inLane(ctx, () => {
      ctx.globalAlpha = 0.62 * share;
      ctx.fillStyle = this.colors.dark;
      ctx.beginPath();
      ctx.roundRect(-120, -width / 2, (length + 120) * Math.min(1, share * 1.4), width, 60);
      ctx.fill();
      ctx.globalAlpha = 0.5 * share;
      ctx.strokeStyle = this.colors.mid;
      ctx.lineWidth = 3;
      for (let index = 0; index < 5; index++) {
        const y = ((index + 0.5) / 5 - 0.5) * width * 0.84;
        ctx.beginPath();
        for (let step = 0; step <= 20; step++) ctx.lineTo(-60 + (step / 20) * length * share * 1.05, y + Math.sin(step * 0.9 + share * 14 + index) * 7);
        ctx.stroke();
      }
    });
  }

  renderJets(ctx, share) {
    const { jetLife } = this.settings.art;
    const { angle } = this.ultimate;
    this.jets.forEach(({ at, along, side, tall, wide }) => {
      const t = (share - at) / jetLife;
      if (t <= 0 || t >= 1) return;
      const high = tall * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.8);
      ctx.save();
      ctx.translate(along, side);
      ctx.rotate(-angle);
      ctx.globalAlpha = Math.min(1, (1 - t) * 2.4);
      for (const [color, scale] of [[this.colors.deep, 1], [this.colors.mid, 0.68], [this.colors.core, 0.32]]) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(-wide * scale, 0);
        ctx.quadraticCurveTo(-wide * scale * 0.5, -high * 0.6, -wide * scale * 1.3, -high * scale);
        ctx.quadraticCurveTo(0, -high * (0.55 + 0.5 * scale), wide * scale * 1.3, -high * scale * 0.92);
        ctx.quadraticCurveTo(wide * scale * 0.5, -high * 0.6, wide * scale, 0);
        ctx.fill();
      }
      ctx.strokeStyle = this.colors.core;
      ctx.lineWidth = 5 * (1 - t);
      ctx.beginPath();
      ctx.ellipse(0, 0, wide * (1 + 2.4 * t), wide * (0.5 + 1.1 * t), 0, 0, TAU);
      ctx.stroke();
      ctx.restore();
    });
  }

  crestAt(side) {
    return Math.cos(side * Math.PI * 0.46);
  }

  traceCrest(ctx, front, from, to) {
    const half = (this.settings.width / 2) * 1.16;
    const { crest, bow } = this.settings.art;
    ctx.beginPath();
    for (let step = 0; step <= STEPS; step++) {
      const side = (step / STEPS) * 2 - 1;
      ctx.lineTo(front + bow * this.crestAt(side) - crest * from * this.crestAt(side), side * half);
    }
    for (let step = STEPS; step >= 0; step--) {
      const side = (step / STEPS) * 2 - 1;
      ctx.lineTo(front + bow * this.crestAt(side) - crest * to * this.crestAt(side), side * half);
    }
    ctx.closePath();
  }

  traceClaws(ctx, front, ice, grow) {
    const half = (this.settings.width / 2) * 1.12;
    const { bow, claw } = this.settings.art;
    ctx.beginPath();
    this.lip.forEach(({ share, curl, dip }) => {
      const side = share * 2 - 1;
      const x = front + bow * this.crestAt(side);
      const y = side * half;
      const reach = claw * curl * (0.45 + 0.55 * this.crestAt(side)) * grow * (1 + 0.55 * ice);
      const wide = (half / this.lip.length) * 1.25;
      const hook = wide * 1.5 * (1 - ice) * (dip > 0 ? 1 : -1);
      ctx.moveTo(x - 14, y - wide);
      ctx.quadraticCurveTo(x + reach * 0.7, y - wide * (0.9 - 0.6 * ice), x + reach, y + hook);
      ctx.quadraticCurveTo(x + reach * 0.45, y + hook * 0.2 + wide * 0.2, x - 14, y + wide);
      ctx.closePath();
    });
  }

  renderWave(ctx, front, ice, opacity) {
    const { crest, bow } = this.settings.art;
    const half = this.settings.width / 2;
    const frozen = Math.min(1, ice * 1.15);
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.globalAlpha = 0.6 * opacity;
    this.traceCrest(ctx, front + 46, -0.1, 0.9);
    ctx.fillStyle = this.colors.ink;
    ctx.fill();
    ctx.strokeStyle = this.colors.mid;
    this.facets.forEach(({ across, deep, size }) => {
      const x = front - crest * 0.6;
      ctx.globalAlpha = 0.5 * opacity * (1 - ice);
      ctx.lineWidth = size * 0.11;
      ctx.beginPath();
      ctx.moveTo(x, across * half);
      ctx.lineTo(x - 90 - deep * 190, across * half);
      ctx.stroke();
    });
    ctx.globalAlpha = opacity;
    for (const [color, from, to] of [[this.colors.deep, 0, 1], [this.colors.mid, 0, 0.62], [this.colors.deep, 0.1, 0.5], [this.colors.mid, 0.16, 0.32]]) {
      this.traceCrest(ctx, front, from, to);
      ctx.fillStyle = color;
      ctx.fill();
    }
    if (ice > 0) {
      ctx.save();
      this.traceCrest(ctx, front, 0, 1);
      ctx.clip();
      ctx.beginPath();
      ctx.rect(front - crest * 1.2, -half * 1.3, (crest * 1.2 + bow + 20) * frozen, half * 2.6);
      ctx.clip();
      ctx.fillStyle = this.colors.mid;
      ctx.fillRect(front - crest * 1.2, -half * 1.3, crest * 2.4, half * 2.6);
      ctx.strokeStyle = this.colors.deep;
      ctx.lineWidth = 3;
      this.facets.forEach(({ across, deep, size, turn }, index) => {
        const x = front + (bow - crest * deep) * this.crestAt(across);
        ctx.save();
        ctx.translate(x, across * half);
        ctx.rotate(turn);
        ctx.fillStyle = index % 2 ? this.colors.core : this.colors.paper;
        ctx.beginPath();
        ctx.moveTo(size * 1.2, 0);
        ctx.lineTo(-size * 0.2, size * 0.8);
        ctx.lineTo(-size * 0.8, size * 0.1);
        ctx.lineTo(-size * 0.3, -size * 0.7);
        ctx.closePath();
        ctx.globalAlpha = opacity * 0.8;
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });
      ctx.restore();
    }
    this.traceClaws(ctx, front, frozen, 1);
    ctx.strokeStyle = this.colors.deep;
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.fillStyle = this.colors.core;
    ctx.fill();
    ctx.fillStyle = this.colors.core;
    this.lip.forEach(({ share, curl }, index) => {
      const side = share * 2 - 1;
      ctx.globalAlpha = opacity * (1 - ice);
      ctx.beginPath();
      ctx.arc(front + bow * this.crestAt(side) + 78 + curl * 34 * (index % 3), side * half * 1.04 + (index % 2 ? 13 : -9), 4 + 5 * (curl - 0.6), 0, TAU);
      ctx.fill();
    });
    ctx.restore();
  }

  renderStrikes(ctx, share) {
    const { length } = this.settings;
    const run = Easing.clamp01((share - 0.14) / (FREEZE_AT - 0.14));
    const ice = Easing.clamp01((share - FREEZE_AT) / (0.94 - FREEZE_AT));
    this.inLane(ctx, () => {
      this.renderJets(ctx, share);
      if (run > 0) this.renderWave(ctx, -260 + (length + 170) * Easing.inOut(run), ice, Math.min(1, run * 5));
    });
  }

  renderFinish(ctx, age) {
    const { burstLife } = this.settings.art;
    const { length, width } = this.settings;
    const t = Easing.clamp01(age / burstLife);
    if (t >= 1) return;
    const out = Easing.out(t);
    this.inLane(ctx, () => {
      for (const [color, wide] of [[this.colors.deep, 1.25], [this.colors.mid, 0.85], [this.colors.core, 0.42]]) {
        ctx.fillStyle = color;
        ctx.globalAlpha = (1 - t) ** 1.6;
        ctx.beginPath();
        ctx.moveTo(-60, 0);
        ctx.quadraticCurveTo(length * 0.55, -width * wide * (1 - out * 0.6), length * 1.12, 0);
        ctx.quadraticCurveTo(length * 0.55, width * wide * (1 - out * 0.6), -60, 0);
        ctx.fill();
      }
      ctx.lineJoin = 'round';
      ctx.strokeStyle = this.colors.ink;
      ctx.lineWidth = 2.5;
      this.shards.forEach(({ along, side, size, turn, spin, rise, out: fly, pale }) => {
        const x = along * length + out * 130 * fly;
        const y = side * width * (1 + out * fly) - Math.sin(t * Math.PI) * rise * Math.cos(this.ultimate.angle);
        ctx.save();
        ctx.globalAlpha = 1 - t ** 3;
        ctx.translate(x, y);
        ctx.rotate(turn + spin * t);
        ctx.fillStyle = pale ? this.colors.core : this.colors.mid;
        ctx.beginPath();
        ctx.moveTo(size, 0);
        ctx.lineTo(size * 0.1, size * 0.42);
        ctx.lineTo(-size * 0.8, size * 0.16);
        ctx.lineTo(-size * 0.4, -size * 0.38);
        ctx.closePath();
        ctx.stroke();
        ctx.fill();
        ctx.restore();
      });
    });
  }
}
