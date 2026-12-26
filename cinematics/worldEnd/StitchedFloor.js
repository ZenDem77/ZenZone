import { SeededRandom } from '../../render/SeededRandom.js';
import { PictureShelf } from '../../render/PictureShelf.js';
import { FLOOR } from '../../data/worldEnd/floor.js';
import { CraterPaint } from './CraterPaint.js';
import { CraterPieces } from './CraterPieces.js';
import { Shatter } from './Shatter.js';
import { Track } from './Track.js';

const TAU = Math.PI * 2;

export class StitchedFloor {
  constructor(spot, worlds, room, version) {
    this.spot = spot;
    this.worlds = worlds;
    this.room = room;
    this.shelf = new PictureShelf();
    this.x = spot.x;
    this.y = spot.y;
    this.age = 0;
    this.version = version;
    this.crater = CraterPieces.of(version);
    this.thrown = version === 'flat' ? this.throwRocks(new SeededRandom(FLOOR.seed + 1)) : [];
    this.baked = false;
    this.size = this.picture.width;
    this.after = null;
  }

  get picture() {
    return this.shelf.take('floor', () => this.paint());
  }

  paint() {
    const { crater, worlds, spot } = this;
    this.baked = false;
    return new CraterPaint(crater, { room: this.room(), grounds: ['meadow', 'amber'].map((name) => worlds.take(name)), spot }).paint();
  }

  update(realDt) {
    this.age += realDt;
  }

  bake(picture) {
    const ctx = picture.getContext('2d');
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, this.size / 2, this.size / 2);
    this.renderGlow(ctx, 0);
    ctx.restore();
    this.baked = true;
  }

  throwRocks(random) {
    const { count, reach, high, size, time } = FLOOR.thrown;
    return Array.from({ length: count }, () => ({ angle: random.range(0, TAU), reach: random.range(...reach), high: random.range(...high), size: random.range(...size), spin: random.range(-9, 9), time: random.range(...time), color: random.pick(FLOOR.rubble.colors) }));
  }

  render(ctx) {
    const { age, picture, size, x, y } = this;
    if (!this.baked && age >= FLOOR.cool) this.bake(picture);
    const { from, speed } = FLOOR.reveal;
    const open = from + speed * age;
    ctx.save();
    ctx.translate(x, y);
    if (open < size * 0.72) {
      ctx.beginPath();
      ctx.arc(0, 0, open, 0, TAU);
      ctx.clip();
    }
    ctx.drawImage(picture, -size / 2, -size / 2);
    if (!this.baked) this.renderGlow(ctx, 1 - Track.smooth(age, 0.1, FLOOR.cool));
    ctx.restore();
    if (this.version === 'flat') this.renderImpact(ctx);
    this.after?.render(ctx, age);
  }

  renderGlow(ctx, heat) {
    const { list, reach } = this.crater;
    const { far, near, layers, patches, flicker, core, hot, mid, cold } = FLOOR.glow;
    const spread = reach * (near + (far - near) * heat);
    const close = list.filter(({ center }) => Math.hypot(center.x, center.y) < spread * 1.2);
    const fades = layers.map((_, index) => {
      const fade = ctx.createRadialGradient(0, 0, 0, 0, 0, spread);
      fade.addColorStop(0, heat > 0.45 ? (index === 2 ? core : hot) : mid);
      fade.addColorStop(0.42, heat > 0.2 ? mid : cold);
      fade.addColorStop(1, `${cold}00`);
      return fade;
    });
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.globalCompositeOperation = 'lighter';
    patches.forEach((strength, patch) => {
      const pulse = 1 + flicker * heat * Math.sin(this.age * (7 + patch * 3) + patch * 2);
      ctx.beginPath();
      close.filter(({ seed }) => Math.floor(seed * patches.length) === patch).forEach(({ outline }) => Shatter.trace(ctx, outline));
      layers.forEach(([width, fresh, old], index) => {
        ctx.globalAlpha = Math.min(1, (old + (fresh - old) * heat) * strength * pulse);
        ctx.strokeStyle = fades[index];
        ctx.lineWidth = width * (0.7 + 0.5 * heat);
        ctx.stroke();
      });
    });
    ctx.restore();
  }

  renderImpact(ctx) {
    const { age } = this;
    if (age >= FLOOR.settle) return;
    ctx.save();
    ctx.translate(this.x, this.y);
    [[0, 520, 26, FLOOR.glow.core], [0.08, 400, 14, FLOOR.glow.mid]].forEach(([late, reach, width, color]) => {
      const share = Track.ramp(age, late, late + 0.6);
      if (share <= 0 || share >= 1) return;
      ctx.globalAlpha = 1 - share;
      ctx.strokeStyle = color;
      ctx.lineWidth = width * (1 - share) + 1;
      ctx.beginPath();
      ctx.arc(0, 0, reach * Track.ease('out', share), 0, TAU);
      ctx.stroke();
    });
    this.thrown.forEach((rock) => this.renderThrown(ctx, rock));
    ctx.restore();
  }

  renderThrown(ctx, { angle, reach, high, size, spin, time, color }) {
    const { age } = this;
    const { shadow, line } = FLOOR.thrown;
    const share = Math.min(1, age / time);
    const fade = 1 - Track.ramp(age, 0.9, FLOOR.settle);
    const far = reach * Track.ease('rest', share);
    const lift = high * 4 * share * (1 - share);
    const [x, y] = [Math.cos(angle) * far, Math.sin(angle) * far];
    ctx.globalAlpha = 0.3 * fade;
    ctx.fillStyle = shadow;
    ctx.beginPath();
    ctx.ellipse(x, y + 4, size, size * 0.5, 0, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = fade;
    ctx.fillStyle = color;
    ctx.strokeStyle = line;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let corner = 0; corner < 5; corner++) {
      const turn = spin * share + (corner / 5) * TAU;
      const wide = size * (corner % 2 ? 0.75 : 1.05);
      ctx.lineTo(x + Math.cos(turn) * wide, y - lift + Math.sin(turn) * wide * 0.85);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}
