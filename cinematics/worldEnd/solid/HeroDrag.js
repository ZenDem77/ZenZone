import { HERO_MODEL } from '../../../data/worldEnd/heroModel.js';
import { MEADOW_SHOT } from '../../../data/worldEnd/meadowShot.js';
import { ZEN_ULTIMATE } from '../../../data/zenUltimate.js';
import { Track } from '../Track.js';

const TAU = Math.PI * 2;

export class HeroDrag {
  constructor({ x, y, angle, side }) {
    const { zen, player } = ZEN_ULTIMATE.spots;
    const { unit } = HERO_MODEL;
    const [across, back] = [(x - zen.x) / unit, (y - zen.y) / unit];
    this.zen = { x: (zen.x - player.x) / unit, z: (zen.y - player.y) / unit };
    this.home = -this.zen.z;
    this.far = Math.hypot(across, back);
    this.turn = Math.atan2(across, back);
    this.yaw = HeroDrag.shortest(Math.atan2(-Math.cos(angle), -Math.sin(angle)));
    this.side = side;
  }

  static shortest(angle) {
    return angle - TAU * Math.round(angle / TAU);
  }

  at(time) {
    const { slide, face } = MEADOW_SHOT.drag;
    const share = Track.at(slide, time);
    const turned = Track.at(face, time);
    const angle = this.turn * (1 - share);
    const far = this.far + (this.home - this.far) * share;
    return {
      at: [this.zen.x + Math.sin(angle) * far, 0, this.zen.z + Math.cos(angle) * far],
      yaw: this.yaw * (1 - turned),
      side: this.side + (1 - this.side) * turned,
    };
  }
}
