import { FEATS, TITLE_TEXT } from '../data/titles.js';
import { TutorialText } from '../tutorial/TutorialText.js';

export class StillWater {
  constructor() {
    this.reset();
  }

  get settings() {
    return FEATS.still;
  }

  reset() {
    this.time = 0;
    this.spot = null;
  }

  update(dt, world) {
    const { resident, reach, tolerance, hushAt, need, title } = this.settings;
    const { player, settlements } = world;
    const { home } = settlements.residents.find(({ id }) => id === resident);
    const moved = !this.spot || Math.hypot(player.x - this.spot.x, player.y - this.spot.y) > tolerance;
    if (moved || Math.hypot(player.x - home.x, player.y - home.y) > reach) {
      this.time = 0;
      this.spot = { x: player.x, y: player.y };
      return;
    }
    const before = this.time;
    this.time += dt;
    if (before < hushAt && this.time >= hushAt) world.areaNotice.show(TutorialText.pick(TITLE_TEXT.hush, world.game.tutorialProgress.simpleMode));
    if (this.time >= need) world.awardTitle(title);
  }
}
