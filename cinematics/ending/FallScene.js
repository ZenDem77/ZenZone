import { ENDING_TIMING, ENDING_VIEW } from '../../data/ending.js';
import { Easing } from '../Easing.js';
import { EndingScene } from './EndingScene.js';

const { zen, hero, shoulder } = ENDING_VIEW;

export class FallScene extends EndingScene {
  constructor(stage) {
    super(stage, ENDING_TIMING.fall);
    const { kneelAt, leaveAt } = this.timing;
    this.cues = [
      [0.05, () => stage.startSound('endingWind')],
      [kneelAt, () => stage.sound('endingKneel')],
      [leaveAt, () => stage.sound('endingFloat')],
    ];
  }

  draw(ctx) {
    const { stage, timing } = this;
    const kneel = Easing.inOut(this.span(timing.kneelAt, timing.kneelTime));
    const travel = Easing.inOut(this.span(timing.leaveAt, timing.floatTime));
    const from = { x: hero.x + shoulder.x, y: hero.y + shoulder.y };
    const to = { x: zen.x + 6, y: zen.y + 72 };
    const snow = this.between(from, to, travel);
    snow.x += Math.sin(travel * Math.PI) * 26;
    const seen = this.time > timing.lookUpAt;
    stage.inWorld(ctx, { x: 0, y: 24 - 70 * Easing.inOut(this.span(timing.leaveAt, 4)), zoom: this.zoom }, () => {
      stage.floor(ctx);
      stage.laid(ctx);
      stage.zen(ctx, { face: seen ? 'zenGrief' : this.time > timing.kneelAt ? 'zenGriefLowered' : 'zenGrief', kneel, look: { x: 0, y: seen ? 1 : 0.4 } });
      stage.player(ctx, hero);
      stage.companion(ctx, { ...snow, face: travel > 0 ? 'open' : 'sad', look: { x: 0, y: -1 } });
      stage.snowfall(ctx, this.span(2, 5) * 0.4);
    });
  }
}
