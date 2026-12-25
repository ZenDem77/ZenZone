import { SeededRandom } from '../../render/SeededRandom.js';
import { Easing } from '../Easing.js';
import { BeastMarks } from './BeastMarks.js';
import { Ribbon } from './Ribbon.js';
import { UltimateArt } from './UltimateArt.js';

export class HeartArt extends UltimateArt {
  constructor(ultimate) {
    super(ultimate);
    const { seed, rakes } = this.settings.art;
    const random = new SeededRandom(seed + 1);
    this.rakes = Array.from({ length: rakes }, (_, index) => ({ at: (index / rakes) * 0.72, angle: (index % 2 ? 1 : -1) * random.range(0.35, 1.2) + (index % 3) * 1.3, x: random.range(-110, 110), y: random.range(-90, 90), claws: index % 2 ? 4 : 3, bend: random.range(30, 80) * (index % 2 ? 1 : -1) }));
  }

  traceMark(ctx, size) {
    BeastMarks.cutHeart(ctx, size * 0.82);
  }

  renderRake(ctx, { angle, x, y, claws, bend }, age, length, width) {
    const { rakeGap } = this.settings.art;
    const { center } = this.ultimate;
    const head = Easing.out(Math.min(1, age * 2.2));
    const tail = Easing.in(age);
    ctx.save();
    ctx.translate(center.x + x, center.y + y);
    ctx.rotate(angle);
    for (let claw = 0; claw < claws; claw++) {
      const side = (claw - (claws - 1) / 2) * rakeGap * (width / 26);
      const reach = length * (1 - Math.abs(claw - (claws - 1) / 2) * 0.1);
      Ribbon.render(ctx, (t) => ({ x: (t * 2 - 1) * reach, y: side + Math.sin(t * Math.PI) * bend }), { from: tail, to: head, width, colors: this.colors, opacity: 1 - age ** 3 });
    }
    ctx.restore();
  }

  renderHeart(ctx, size, opacity) {
    if (opacity <= 0) return;
    const { x, y } = this.ultimate.center;
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = opacity;
    ctx.strokeStyle = this.colors.mid;
    ctx.lineWidth = size * 0.05;
    ctx.beginPath();
    BeastMarks.heart(ctx, size);
    ctx.stroke();
    ctx.restore();
  }

  renderGround(ctx, share) {
    const beat = (share * 3) % 1;
    this.renderHeart(ctx, this.settings.radius * (0.4 + 0.75 * Easing.out(beat)), (1 - beat) * 0.8);
  }

  renderStrikes(ctx, share) {
    const { rakeLife, rakeLength } = this.settings.art;
    this.rakes.forEach((rake) => {
      const age = (share - rake.at) / rakeLife;
      if (age > 0 && age < 1) this.renderRake(ctx, rake, age, rakeLength * 0.72, 26);
    });
  }

  renderFinish(ctx, age) {
    const { burstLife, rakeLength } = this.settings.art;
    const t = Easing.clamp01(age / burstLife);
    if (t >= 1) return;
    for (const angle of [0.72, Math.PI - 0.72]) this.renderRake(ctx, { angle, x: 0, y: 0, claws: 5, bend: 46 }, Math.min(0.999, t * 1.1), rakeLength * 1.25, 46);
    this.renderHeart(ctx, this.settings.radius * (0.5 + 0.7 * Easing.out(t)), 1 - t);
    this.renderBurst(ctx, age, this.settings.radius);
  }
}
