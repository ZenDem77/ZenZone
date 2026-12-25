import { Vec } from '../../../worldEnd/solid/gl/Vec.js';

export class MoonStage {
  constructor(marks, aim, { near, empty, share, lean, seat, room }) {
    const middle = marks.length ? Vec.scale(marks.reduce((sum, spot) => Vec.add(sum, spot), [0, 0, 0]), 1 / marks.length) : Vec.scale(aim, empty);
    const far = Math.hypot(middle[0], middle[2]);
    this.front = far >= near ? [middle[0] / far, 0, middle[2] / far] : aim;
    this.crowd = far >= near ? middle : Vec.scale(this.front, near);
    this.size = Math.max(0, ...marks.map((spot) => Math.hypot(spot[0] - middle[0], spot[2] - middle[2])));
    this.heart = Vec.scale(this.crowd, Math.min(share, lean / Math.max(far, near)));
    this.seat = this.findSeat((seat * Math.PI) / 180);
    this.reach = Math.max(1, ...marks.map((spot) => Math.hypot(spot[0] - this.heart[0], spot[2] - this.heart[2]) / room));
  }

  static turnOf([x, , z]) {
    return Math.atan2(x, z);
  }

  static within(angle) {
    return Math.atan2(Math.sin(angle), Math.cos(angle));
  }

  static way(angle) {
    return [Math.sin(angle), 0, Math.cos(angle)];
  }

  static aloft([x, , z], degrees) {
    const high = (degrees * Math.PI) / 180;
    return [x * Math.cos(high), Math.sin(high), z * Math.cos(high)];
  }

  get frontYaw() {
    return Math.atan2(-this.front[0], -this.front[2]);
  }

  findSeat(least) {
    const front = MoonStage.turnOf(this.front);
    if (Math.abs(front) >= least) return 0;
    return MoonStage.within(front - (Math.sign(front) || 1) * least);
  }

  static order(spots) {
    const left = spots.map((spot, index) => ({ spot, index }));
    const path = [];
    let here = [0, 0, 0];
    while (left.length) {
      const away = ({ spot }) => Math.hypot(spot[0] - here[0], spot[2] - here[2]);
      const next = left.reduce((best, entry) => (away(entry) < away(best) ? entry : best));
      left.splice(left.indexOf(next), 1);
      path.push(next.index);
      here = next.spot;
    }
    return path;
  }
}
