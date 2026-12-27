import { GAP_SHOT } from '../../../data/worldEnd/gapShot.js';
import { INK } from '../../../data/worldEnd/ink.js';
import { SOLID_INK } from '../../../data/worldEnd/solidInk.js';
import { InkShow } from '../InkShow.js';
import { Tint } from '../Tint.js';
import { Vec } from './gl/Vec.js';
import { Stage } from './Stage.js';
import { ScreenFit } from '../../../systems/ScreenFit.js';

export class SolidInk {
  constructor(scene) {
    this.scene = scene;
    this.heldColors = InkShow.heldColors(scene.hero);
  }

  static screen(color) {
    return Tint.bytes(color);
  }

  paint(ctx, frame, { tones, random, held }) {
    const angle = SOLID_INK.angles[frame.angle];
    const lens = { uInk: 1, uCut: angle.cut, uPaper: SolidInk.screen(tones.paper), uLine: SolidInk.screen(tones.ink), uHalf: SolidInk.screen(tones.half), uGray: 0 };
    Stage.show(ctx, frame.angle === 'far' ? this.far(angle, lens, held) : this.near(angle, lens, held, frame));
    if (held && !frame.slit) InkShow.shield(ctx, frame.angle === 'far' ? 150 : 250, tones);
    if (!frame.cracks && !frame.slit) return;
    ctx.save();
    ctx.translate(ScreenFit.middle, 372);
    if (frame.cracks) {
      InkShow.cracks(ctx, { share: 0.9, color: tones.half, half: tones.half, random, width: 20 });
      InkShow.cracks(ctx, { share: 0.75, color: tones.ink, half: tones.ink, random, width: 11 });
    }
    if (frame.slit && !held) InkShow.slit(ctx, frame.slit, tones, INK.colors, random);
    ctx.restore();
  }

  near({ spot: place, at, look, roll, fov, slab = true, bare = false, change: own = {} }, lens, held, { zoom = 1 }) {
    const { gap } = this.scene;
    const { time, change, held: holding } = SOLID_INK;
    const spot = place ?? gap.heroSpot(time);
    const eye = gap.stage.see({ at: Vec.add(spot, at), look: Vec.add(spot, look), roll, fov: fov / zoom });
    const { radius } = GAP_SHOT;
    const apart = held ? { ...holding.change, uHeldColor: this.scene.heldColor, uWorldA: [-radius - holding.gap, 0, 0, radius], uWorldB: [radius + holding.gap, 0, 0, radius], gap: holding.gap } : {};
    return gap.render(time, { eye, change: { ...change, ...own, ...apart, pose: { at: spot } }, guard: held ? 0.3 : 1, lens, bare: true, slab, alone: bare });
  }

  far({ time, at, look, roll, fov }, lens, held) {
    const { touch } = this.scene;
    return touch.render(time, { eye: touch.stage.see({ at, look, roll, fov }), held, lens });
  }
}
