import { COMPANION } from '../data/companion.js';
import { COMPANION_TEXT } from '../data/companionText.js';
import { VIOLET_CHARM } from '../data/storyScenes.js';
import { StoryScene } from './StoryScene.js';

export class VioletCharm extends StoryScene {
  constructor(world, target) {
    super(world, VIOLET_CHARM.duration);
    this.target = target;
    this.cues = [[VIOLET_CHARM.sound, () => world.sound('charmViolet')]];
  }

  start() {
    this.world.game.run.story.violet = true;
    this.play();
  }

  get glow() {
    const { rise, fall, duration } = VIOLET_CHARM;
    return Math.min(this.span(0.1, rise), 1 - this.span(duration - fall, fall));
  }

  play() {
    const { player } = this.world;
    const { back, lift } = COMPANION.follow;
    this.companion.puppet = { mood: 'scene', x: player.x - back, y: player.y - lift - 12, look: this.target, face: 'open', still: true, violet: this.glow };
    this.frame({ x: player.x - back / 2, y: player.y - lift }, VIOLET_CHARM.zoom);
  }

  finish() {
    const { world } = this;
    world.tell(COMPANION_TEXT.fearless);
    world.game.saveRun();
  }
}
