import { COMPANION } from '../data/companion.js';
import { FIRE_REST } from '../data/storyScenes.js';
import { CinematicOverlay } from './CinematicOverlay.js';
import { Easing } from './Easing.js';
import { StoryScene } from './StoryScene.js';

export class FireRest extends StoryScene {
  constructor(world, spot, onEnd) {
    super(world, FIRE_REST.duration);
    this.spot = spot;
    this.onEnd = onEnd;
    this.cues = [[FIRE_REST.yawn, () => world.sound('snowYawn')]];
  }

  play() {
    const { spot } = this;
    const { player } = this.world;
    const asleep = this.time > FIRE_REST.yawn;
    player.aimAngle = Math.atan2(spot.y - player.y, spot.x - player.x);
    this.companion.puppet = { mood: 'scene', x: spot.x + COMPANION.rest.x, y: spot.y + COMPANION.rest.y, look: spot, face: asleep ? 'closed' : 'open', still: asleep, ease: 3 };
    this.frame({ x: spot.x, y: spot.y }, FIRE_REST.zoom);
  }

  finish() {
    this.onEnd();
  }

  renderScreen(ctx) {
    super.renderScreen(ctx);
    CinematicOverlay.renderFill(ctx, FIRE_REST.light, Easing.in(this.span(FIRE_REST.fadeAt, FIRE_REST.duration - FIRE_REST.fadeAt)));
  }
}
