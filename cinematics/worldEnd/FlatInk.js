import { INK } from '../../data/worldEnd/ink.js';
import { FLAT } from '../../data/worldEnd/flat.js';
import { InkShow } from './InkShow.js';
import { ZenFace } from './ZenFace.js';
import { GiantHand } from './GiantHand.js';
import { ScreenFit } from '../../systems/ScreenFit.js';

const TAU = Math.PI * 2;

export class FlatInk {
  constructor(scene) {
    this.scene = scene;
    this.heldColors = InkShow.heldColors(scene.hero);
  }

  paint(ctx, frame, look) {
    this[frame.picture](ctx, frame, look);
  }

  hatch(ctx, x, y, radius, side, color, random) {
    ctx.strokeStyle = color;
    for (let index = 0; index < 26; index++) {
      const share = index / 25;
      const reach = radius * (0.97 - share * 0.42);
      const from = random.range(0.1, 0.9);
      ctx.lineWidth = 7 * (1 - share) + 1;
      ctx.beginPath();
      ctx.arc(x, y, reach, (side < 0 ? 0 : Math.PI) - 0.75 * (1 - share * 0.5) * from, (side < 0 ? 0 : Math.PI) + 0.75 * (1 - share * 0.4));
      ctx.stroke();
    }
  }

  worlds(ctx, { gap }, { tones, random, held }) {
    const radius = 980;
    const wide = held ? gap * 2.1 : gap;
    for (const side of [-1, 1]) {
      const x = ScreenFit.middle + side * (radius + wide * 420);
      ctx.fillStyle = tones.ink;
      ctx.beginPath();
      ctx.arc(x, 372, radius, 0, TAU);
      ctx.fill();
      this.hatch(ctx, x, 372, radius, side, tones.half, random);
      ctx.save();
      ctx.translate(ScreenFit.middle + side * wide * 420, 372);
      this.scatter(ctx, tones.paper, random, side);
      ctx.restore();
    }
    this.hero(ctx, { zoom: held ? 1.1 : 0.72 }, { tones, held });
    if (held) InkShow.shield(ctx, wide * 420, tones);
  }

  shards(ctx, frame, { tones, random, held }) {
    ctx.save();
    ctx.translate(ScreenFit.middle, 372);
    this.scatter(ctx, tones.half, random, 0);
    this.scatter(ctx, tones.ink, random, 0);
    ctx.restore();
    this.hero(ctx, { zoom: 0.9 }, { tones, held });
  }

  scatter(ctx, color, random, side) {
    ctx.fillStyle = color;
    for (let index = 0; index < (side ? 22 : 46); index++) {
      const angle = side ? (side < 0 ? Math.PI : 0) + random.range(-1.2, 1.2) : random.range(0, TAU);
      const reach = random.range(30, side ? 330 : 760);
      const size = random.range(10, side ? 38 : 130) * (0.45 + reach / 640);
      const x = Math.cos(angle) * reach;
      const y = Math.sin(angle) * reach;
      ctx.beginPath();
      for (let corner = 0; corner < 4; corner++) {
        const turn = angle + (corner / 4) * TAU + random.range(-0.4, 0.4);
        ctx.lineTo(x + Math.cos(turn) * size * random.range(0.4, 1.2), y + Math.sin(turn) * size * random.range(0.3, 0.9));
      }
      ctx.fill();
    }
  }

  hero(ctx, { zoom }, { tones, held }) {
    const { hero } = this.scene;
    ctx.save();
    ctx.shadowColor = tones.half;
    ctx.shadowBlur = 36;
    hero.render(ctx, ScreenFit.middle, 372, zoom * 2.6, { ink: { paper: tones.paper, ink: tones.half } });
    ctx.restore();
    hero.render(ctx, ScreenFit.middle, 372, zoom * 2.6, { ink: { paper: tones.paper, ink: tones.ink } });
    if (held) InkShow.shield(ctx, 330, tones);
  }

  eyes(ctx, { zoom }, { tones, random }) {
    ctx.save();
    ctx.translate(ScreenFit.middle, 330);
    ctx.fillStyle = tones.half;
    ctx.save();
    ctx.translate(random.range(-12, 12), 10);
    ZenFace.eyes(ctx, 0, 0, 470 * zoom, 1.12);
    ctx.restore();
    ctx.fillStyle = tones.ink;
    ZenFace.eyes(ctx, 0, 0, 470 * zoom, 1);
    ctx.restore();
  }

  cracks(ctx, { share }, { tones, random }) {
    ctx.save();
    ctx.translate(ScreenFit.middle, 372);
    InkShow.cracks(ctx, { share: share * 1.2, color: tones.half, half: tones.half, random, width: 24 });
    InkShow.cracks(ctx, { share, color: tones.ink, half: tones.ink, random, width: 13 });
    ctx.restore();
    this.hero(ctx, { zoom: 0.8 }, { tones });
  }

  fists(ctx, { gap }, { tones, held }) {
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(ScreenFit.middle + side * (330 + gap * 420), 380);
      ctx.scale(330 * -side, 330);
      ctx.rotate(-0.12);
      const { palm, fingers, thumb } = GiantHand.parts(FLAT.pose.push);
      [[0.1, tones.half], [0.03, tones.ink]].forEach(([width, color]) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        [...palm, ...fingers, ...thumb].forEach((part) => ctx.stroke(GiantHand.path([part])));
      });
      ctx.fillStyle = tones.paper;
      [...palm, ...fingers, ...thumb].forEach((part) => ctx.fill(GiantHand.path([part])));
      ctx.strokeStyle = tones.ink;
      ctx.lineWidth = 0.016;
      [...fingers, ...thumb].forEach((part) => ctx.stroke(GiantHand.path([part])));
      ctx.restore();
    }
    this.hero(ctx, { zoom: 0.9 }, { tones, held });
  }

  slit(ctx, { width }, { tones, random, held }) {
    const colors = held ? this.heldColors : INK.colors;
    ctx.save();
    ctx.translate(ScreenFit.middle, 360);
    InkShow.slit(ctx, width, tones, colors, random);
    ctx.restore();
    if (width < 200) this.hero(ctx, { zoom: 0.8 }, { tones: { paper: tones.paper, ink: colors.pale, half: colors.mid }, held });
  }
}
