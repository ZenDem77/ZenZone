import { ENDING_TIMING, ENDING_VIEW } from '../../data/ending.js';
import { WorldPortal } from '../../effects/WorldPortal.js';
import { CinematicOverlay } from '../CinematicOverlay.js';
import { Easing } from '../Easing.js';
import { EndingScene } from './EndingScene.js';

export class WalkOutScene extends EndingScene {
  constructor(stage) {
    super(stage, ENDING_TIMING.walkOut);
    const { walkAt, walkTime, steps } = this.timing;
    this.cues = [
      [0.05, () => stage.sound('endingGate')],
      [walkAt - 0.1, () => stage.startSound('endingSnow')],
      ...Array.from({ length: steps }, (_, index) => [walkAt + (index / steps) * walkTime, () => stage.sound('endingStep')]),
      [walkAt + walkTime, () => stage.sound('portalPass')],
    ];
  }

  dispose() {
    this.stage.stopSound('endingSnow');
  }

  draw(ctx) {
    const { stage, timing, time } = this;
    const walked = this.span(timing.walkAt, timing.walkTime);
    const passed = this.span(timing.walkAt + timing.walkTime - 0.1, timing.passTime);
    const hero = { x: 0, y: timing.from + (timing.portalY - timing.from) * walked };
    const { shoulder } = ENDING_VIEW;
    const ahead = Math.sin(walked * Math.PI) * 26;
    const snow = { x: hero.x + shoulder.x + Math.sin(time * 2.2) * 5, y: hero.y - 30 + ahead };
    const lookingBack = time < timing.walkAt + 0.8;
    stage.inWorld(ctx, { x: 0, y: 40 + 70 * walked, zoom: this.zoom }, () => {
      stage.floor(ctx);
      WorldPortal.render(ctx, { x: 0, y: timing.portalY }, Easing.out(this.span(0, timing.opening)), time, 'leave');
      stage.player(ctx, hero, Math.PI / 2, 1 - passed);
      stage.companion(ctx, { ...snow, opacity: 1 - this.span(timing.walkAt + timing.walkTime + 0.15, timing.passTime), face: lookingBack ? 'sad' : 'happy', look: { x: 0, y: lookingBack ? -1 : 1 } });
      stage.snowfall(ctx, 1);
    });
    CinematicOverlay.renderFill(ctx, ENDING_TIMING.title.back, this.span(timing.fadeAt, timing.fadeTime));
  }
}
