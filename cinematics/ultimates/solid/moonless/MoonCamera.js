import { Frame } from '../../../worldEnd/solid/gl/Frame.js';
import { Vec } from '../../../worldEnd/solid/gl/Vec.js';
import { Track } from '../../../worldEnd/Track.js';
import { ChaseCamera } from './ChaseCamera.js';
import { MoonStage } from './MoonStage.js';

const DEGREES = Math.PI / 180;
const ORIGIN = [0, 0, 0];

export class MoonCamera {
  constructor(play) {
    this.play = play;
    this.stage = play.stage;
    this.shots = play.script.shots;
    this.chase = this.planChase();
  }

  planChase() {
    const { play } = this;
    const [from, to] = play.script.hidden;
    const { steps, first, far, turn, high, ahead, early, eye, look } = this.shots.find(({ kind }) => kind === 'chasing');
    const goals = play.cuts.map(({ at, heart, flat, index }) => {
      const back = MoonStage.turnOf(Vec.scale(heart, -1)) + (index % 2 ? turn : -turn) * DEGREES;
      return { from: at - early, at: Vec.add([heart[0], high[index % high.length], heart[2]], MoonStage.way(back), far), look: Vec.add(heart, flat, ahead) };
    });
    return new ChaseCamera({ goals, from, to, steps, start: { at: play.local(first.at, ORIGIN), look: play.local(first.look, ORIGIN) } }, { eye, look });
  }

  shot(time) {
    const shot = this.play.shotAt(time);
    return this[shot.kind](shot, time);
  }

  opening({ far, hold, side, high, look, roll }, time) {
    const { play } = this;
    const away = Track.at(far, time);
    return { at: play.local([Track.at(side, time), Track.at(high, time), -away], ORIGIN), look: play.local([Track.at(side, time) * 0.4, Track.at(look, time), 12], ORIGIN), fov: (2 * Math.atan(hold / away)) / DEGREES, roll: Track.at(roll, time) };
  }

  guarding({ at, look, fov, roll }, time) {
    const frame = this.play.hipFrame(this.play.yaw(time));
    return { at: Frame.carry(frame, Track.at(at, time)), look: Frame.carry(frame, Track.at(look, time)), fov: Track.at(fov, time), roll: Track.at(roll, time) };
  }

  chasing({ fov, roll }, time) {
    return { ...this.chase.shot(time), fov: Track.at(fov, time), roll: Track.at(roll, time) };
  }

  circling({ wide, turn, far, high, look, fov, roll }, time) {
    const { play, stage } = this;
    const guard = this.guard;
    const heart = Vec.mix(guard, Vec.scale(stage.crowd, 0.5).with(1, Track.at(look, time)), Track.at(wide, time));
    const way = MoonStage.way(play.stillYaw + Math.PI + Track.at(turn, time) * DEGREES);
    return { at: Vec.add([heart[0], Track.at(high, time), heart[2]], way, Track.at(far, time)), look: heart, fov: Track.at(fov, time), roll: Track.at(roll, time) };
  }

  pulling({ far, high, look, lead, fov, roll }, time) {
    const { crowd } = this.stage;
    const { at, look: guard } = this.shot(this.play.beats.ink - 0.001);
    const back = Vec.sub(at, guard);
    const spot = Vec.add(at, Vec.unit(back), Track.at(far, time));
    return { at: [spot[0], spot[1] + Track.at(high, time), spot[2]], look: Vec.mix(guard, [crowd[0], Track.at(look, time), crowd[2]], Track.at(lead, time)), fov: Track.at(fov, time), roll: Track.at(roll, time) };
  }

  rising({ far, high, tilt, fov, roll }, time) {
    const { heart, seat, reach } = this.stage;
    const back = MoonStage.way(seat);
    const at = Vec.add([heart[0], Track.at(high, time), heart[2]], back, Track.at(far, time) * reach);
    const steep = Track.at(tilt, time) * DEGREES;
    return { at, look: Vec.add(Vec.add(at, back, -12 * Math.cos(steep)), [0, 12 * Math.sin(steep), 0]), fov: Track.at(fov, time), roll: Track.at(roll, time) };
  }

  get guard() {
    return Frame.carry(this.play.hipFrame(this.play.stillYaw), this.play.script.still.guard);
  }

  subject(time) {
    const { play } = this;
    const { kind, before } = play.shotAt(time);
    if (kind === 'chasing') {
      const { heart } = play.cuts.findLast(({ at }) => time >= at) ?? play.cuts[0];
      const back = Vec.sub(this.shot(time).at, heart);
      return Vec.add(heart, back, Math.min(0.5, before / Vec.length(back)));
    }
    if (kind === 'circling') return Vec.mix(this.guard, [0, 1, 0], 0.3);
    if (kind === 'pulling') return [0, 1.2, 0];
    if (kind === 'guarding') return play.mouth ?? [0, 1, 0];
    return [0, 1, 0];
  }

  sights(times) {
    return times.map((time) => this.shot(time));
  }
}
