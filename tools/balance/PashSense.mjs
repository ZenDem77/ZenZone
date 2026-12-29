const NOTICE = 0.34;
const SAME = 0.2;
const CLEAR = 45;

export class PashSense {
  constructor(foe, state) {
    this.foe = foe;
    this.state = state;
    this.lastLanding = -Infinity;
  }

  next(clock) {
    const [first] = this.foe.dangers(this.state).filter(({ at }) => at > -0.02).sort((a, b) => a.at - b.at);
    if (!first || first.at > NOTICE) return null;
    const landsAt = clock + first.at;
    const fresh = landsAt - this.lastLanding > SAME;
    if (fresh) this.lastLanding = landsAt;
    return { type: first.answer === 'dash' ? 'red' : 'gold', landsAt: this.lastLanding, fresh };
  }

  leaveStorm(player) {
    const { storm, x, y } = this.foe;
    if (!storm) return false;
    const [dx, dy] = [Math.cos(storm.angle), Math.sin(storm.angle)];
    const [px, py] = [player.x - x, player.y - y];
    const side = px * -dy + py * dx;
    if (Math.abs(side) > this.foe.kit.storm.width / 2 + player.radius + CLEAR) return true;
    const turn = (side < 0 ? -1 : 1) * 4.5;
    player.x += -dy * turn;
    player.y += dx * turn;
    this.state.map.resolveCircle(player);
    return true;
  }
}
