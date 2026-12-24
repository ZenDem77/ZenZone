import { ENDING_TIMING, ENDING_VIEW } from '../../data/ending.js';
import { COMPANION } from '../../data/companion.js';
import { ZEN_LINES } from '../../data/zenLines.js';
import { Song } from '../../systems/Song.js';
import { EndingScene } from './EndingScene.js';

const { zen, hero } = ENDING_VIEW;

export class LaughScene extends EndingScene {
  constructor(stage) {
    super(stage, ENDING_TIMING.laugh);
    const { speakAt, sheLaughs, praiseAt, heartbeat, heLaughs } = this.timing;
    this.cues = [
      [speakAt, () => this.say(ZEN_LINES.named)],
      [sheLaughs, () => stage.sound('snowLaughFour')],
      [praiseAt, () => this.say(ZEN_LINES.praise)],
      [heartbeat, () => stage.sound('heartbeat')],
      [heLaughs, () => stage.sound('zenLaugh')],
    ];
  }

  get score() {
    return this.time >= this.timing.heLaughs ? Song.score('home', ['zen']) : null;
  }

  draw(ctx) {
    const { stage, timing, time } = this;
    const laughing = time > timing.sheLaughs && time < timing.sheLaughs + 1.3;
    const his = time > timing.heLaughs && time < timing.heLaughs + 1.5;
    const lifted = this.span(timing.lookUpAt, 0.8);
    const warm = this.span(timing.heLaughs, 1.2);
    const shake = his ? Math.sin(time * 26) * 1.2 : 0;
    const snow = { x: zen.x + 6 + (laughing ? Math.sin(time * 30) * 1.4 : 0), y: zen.y + 72 - (laughing ? Math.abs(Math.sin(time * 9)) * 7 : 0) };
    stage.inWorld(ctx, { x: shake * 0.3, y: zen.y + 36, zoom: this.zoom }, () => {
      stage.floor(ctx);
      stage.laid(ctx);
      stage.glow(ctx, { x: 0, y: zen.y + 30 }, 240, COMPANION.colors.glow, 0.14 + 0.3 * warm);
      ctx.save();
      ctx.translate(shake, 0);
      stage.zen(ctx, { face: his ? 'zenLaugh' : warm > 0 ? 'zenPeace' : 'zenGrief', kneel: 1 - lifted * 0.35, look: { x: 0, y: 1 - lifted * 0.35 } });
      ctx.restore();
      stage.player(ctx, hero);
      stage.companion(ctx, { ...snow, face: laughing || his ? 'happy' : 'open', look: { x: 0, y: -1 } });
      stage.snowfall(ctx, 0.4 + warm * 0.3);
    });
  }
}
