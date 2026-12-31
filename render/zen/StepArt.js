import { Easing } from '../../cinematics/Easing.js';
import { ZEN_COLORS } from '../../data/zenSkills.js';
import { HAZARD_VIEW } from '../../data/dungeonBosses.js';
import { STYLE_ART } from '../../data/zenStyle.js';
import { SeededRandom } from '../SeededRandom.js';
import { WarningZone } from '../WarningZone.js';
import { RiftSpace } from './RiftSpace.js';
import { ShardBurst } from './ShardBurst.js';
import { TearArt } from './TearArt.js';

const { step: STEP } = STYLE_ART;

export class StepArt {
  static gash(ctx, { x, y }, open, seed, time) {
    if (open <= 0) return;
    const random = new SeededRandom(seed);
    const steps = 9;
    const trace = () => {
      ctx.beginPath();
      points.forEach((point) => ctx.lineTo(...point));
      ctx.closePath();
    };
    const side = (way) => Array.from({ length: steps + 1 }, (_, index) => {
      const share = index / steps;
      return [way * (STEP.wide * open * Math.sin(Math.PI * share) + random.range(0, 6) * open), (share * 2 - 1) * STEP.tall];
    });
    const points = [...side(1), ...side(-1).reverse()];
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(0.12 * Math.sin(seed));
    ctx.lineJoin = 'round';
    trace();
    ctx.strokeStyle = ZEN_COLORS.ink;
    ctx.lineWidth = 10;
    ctx.stroke();
    RiftSpace.fill(ctx, { x: -60, y: -STEP.tall, width: 120, height: STEP.tall * 2 }, seed, time);
    trace();
    ctx.strokeStyle = ZEN_COLORS.pale;
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.restore();
  }

  static windup(ctx, boss, exit) {
    const progress = Easing.clamp01((boss.time - boss.windupStartedAt) / (boss.hitAt - boss.windupStartedAt));
    const { radius, arcDegrees } = boss.move;
    const half = (arcDegrees * Math.PI) / 360;
    ctx.save();
    ctx.translate(exit.x, exit.y);
    ctx.rotate(exit.angle);
    WarningZone.paint(ctx, (share) => {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, radius * share, -half, half);
      ctx.closePath();
    }, HAZARD_VIEW.colors[boss.attackType], progress);
    ctx.restore();
    if (boss.tear) TearArt.crack(ctx, { ...exit, windupStartedAt: boss.windupStartedAt }, boss.tear, progress);
    const open = Easing.outBack(Easing.clamp01(progress / 0.5), 1.4);
    StepArt.gash(ctx, boss, open, 3, boss.time);
    StepArt.gash(ctx, exit, open, 8, -boss.time);
  }

  static trail(ctx, boss, { at, from, to }) {
    const progress = (boss.time - at) / STEP.trail;
    if (progress < 0 || progress >= 1) return;
    const shut = 1 - Easing.out(progress);
    StepArt.gash(ctx, from, shut, 3, boss.time);
    StepArt.gash(ctx, to, shut * 1.5, 8, boss.time);
    ShardBurst.render(ctx, to.x, to.y, progress, { ...STEP.burst, colors: [ZEN_COLORS.pale, ZEN_COLORS.edge, ZEN_COLORS.body], seed: 52 });
  }
}
