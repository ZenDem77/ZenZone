import { FALL_SHOT } from '../../../data/worldEnd/fallShot.js';
import { INK } from '../../../data/worldEnd/ink.js';
import { ZEN_ULTIMATE } from '../../../data/zenUltimate.js';
import { SeededRandom } from '../../../render/SeededRandom.js';
import { InkShow } from '../InkShow.js';
import { SolidInk } from './SolidInk.js';
import { Stage } from './Stage.js';
import { ScreenFit } from '../../../systems/ScreenFit.js';

export class ImpactFrames {
  constructor(fall) {
    this.fall = fall;
  }

  covers(time) {
    return time >= FALL_SHOT.impact.from;
  }

  render(ctx, time) {
    const { frames, seed } = FALL_SHOT.impact;
    const index = Math.max(0, frames.findIndex(({ until }) => time < until));
    const frame = time < frames.at(-1).until ? frames[index] : frames.at(-1);
    const { cut, spikes, lines, cracks } = frame;
    const tones = InkShow.tones(frame, INK.colors);
    const random = new SeededRandom(seed + index * 17);
    const { x, y } = ZEN_ULTIMATE.spots.player;
    Stage.show(ctx, this.fall.render(time, false, { uInk: 1, uCut: cut, uPaper: SolidInk.screen(tones.paper), uLine: SolidInk.screen(tones.ink), uHalf: SolidInk.screen(tones.half) }));
    ctx.save();
    ctx.translate(ScreenFit.side + x, y);
    ctx.lineJoin = 'round';
    if (cracks) {
      InkShow.cracks(ctx, { share: cracks, color: tones.half, half: tones.half, random, width: 15 });
      InkShow.cracks(ctx, { share: cracks * 0.85, color: tones.ink, half: tones.ink, random, width: 8 });
    }
    if (spikes) InkShow.spikes(ctx, spikes, tones.ink, random);
    if (lines) InkShow.lines(ctx, lines, tones.half, random);
    ctx.restore();
  }
}
