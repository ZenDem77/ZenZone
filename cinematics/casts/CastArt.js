import { SeededRandom } from '../../render/SeededRandom.js';

export class CastArt {
  constructor(skill) {
    this.player = skill.player;
    this.skill = skill;
    this.settings = skill.settings.cast;
    this.colors = this.settings.colors;
    this.angle = skill.player.aimAngle;
    this.plan(new SeededRandom(this.settings.seed));
  }

  plan() {}

  lift() {
    return 0;
  }

  renderUnder() {}

  renderOver() {}

  renderRelease() {}
}
