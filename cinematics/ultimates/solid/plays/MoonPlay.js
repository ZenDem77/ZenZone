import { SOLID_ULTIMATE } from '../../../../data/ultimates/solid.js';
import { Frame } from '../../../worldEnd/solid/gl/Frame.js';
import { Vec } from '../../../worldEnd/solid/gl/Vec.js';
import { Track } from '../../../worldEnd/Track.js';
import { SolidPlay } from '../SolidPlay.js';

export class MoonPlay extends SolidPlay {
  findCrowd() {
    const { marks, ground } = this;
    if (!marks.length) return Vec.add(this.heart, this.aim, this.script.cuts.empty);
    return Vec.scale(marks.reduce((sum, foe) => Vec.add(sum, ground.place(foe)), [0, 0, 0]), 1 / marks.length);
  }

  local([side, high, ahead], base) {
    return Vec.add(Vec.add([base[0], base[1] + high, base[2]], this.right, side), this.aim, ahead);
  }

  between({ at, look }, spot, high, top) {
    if (top <= 0) return { at, look };
    const away = Vec.sub(at, look);
    const flat = Math.hypot(away[0], away[2]);
    const [far, turn, steep] = [Vec.length(away), Math.atan2(away[0], away[2]), Math.atan2(away[1], flat)];
    const up = steep + (Math.PI / 2 - 0.002 - steep) * top;
    const angle = turn * (1 - Track.smooth(top, 0.12, 1));
    const reach = Math.exp(Math.log(far) + (Math.log(high) - Math.log(far)) * top);
    const heart = Vec.mix(look, spot, Track.ease('out', top));
    return { look: heart, at: Vec.add(heart, [Math.sin(angle) * Math.cos(up) * reach, Math.sin(up) * reach, Math.cos(angle) * Math.cos(up) * reach]) };
  }

  shotAt(time) {
    const { shots } = this.script;
    return shots.findLast(({ start }) => time >= start) ?? shots[0];
  }

  hero(time, top) {
    const pose = super.hero(time, top);
    const { hidden, hero } = this.script;
    if (this.inking || time < hidden[0]) return { ...pose, grip: { ...pose.grip, out: Track.at(hero.out, time), loose: 0, grab: Track.at(hero.grab, time) } };
    return this.sheathing(pose, time);
  }

  sheathing(pose, time) {
    const { out, home, worn, free } = this.script.still;
    const share = time >= this.tempo.snap ? 0 : Math.max(home, Track.at(out, this.tempo.since(time)));
    return { ...pose, grip: { ...pose.grip, out: share, loose: 0, grab: 1, worn, free } };
  }

  moon(time) {
    const { moon, turned, from } = this.shotAt(time);
    return turned || from === 'hip' ? this.local(moon, [0, 0, 0]) : moon;
  }

  light(time) {
    const light = super.light(time);
    const { high, face, gloom } = this.script.moon;
    const [x, , z] = Vec.unit(this.moon(time));
    const dark = Track.at(gloom, time);
    return { ...light, uKey: Vec.unit([x, high, z]), uHazeColor: Vec.scale(light.uHazeColor, dark), uFace: this.shotAt(time).turned || time >= this.beats.strikes ? Vec.unit(this.local(face, [0, 0, 0])) : light.uFace };
  }

  sky(time) {
    const { size, phase, ring, bright, gloom } = this.script.moon;
    return { ...super.sky(time), uOpen: [Track.at(this.script.open.stars, time), size], uBolt: [Track.at(phase, time), Track.at(ring, time), Track.at(bright, time), Track.at(gloom, time)], uTilt: this.moon(time) };
  }

  air(time) {
    const { thick, reach, power, bound } = this.script.mist;
    return { uHeart: this.heart, uShaft: [Track.at(thick, time), Track.at(reach, time), Track.at(power, time), 0], uAim: this.aim, uBound: bound };
  }

  gust(time) {
    return [this.heart[0], this.heart[2], this.at('gust', time), 0];
  }

  flare(streaks, eye, age, { size, color }) {
    if (this.inking || age <= 0 || age >= 1) return;
    SolidPlay.star(streaks, eye, this.mouth, size * Math.min(1, age * 8) * (1 - age) ** 1.5, color, 0.3 + age * 0.4);
  }

  renderTemper(streaks, { shell, weapon }, passed, out) {
    const { steps, waves, high, at, off, wide, color, shine } = this.script.slow.temper;
    if (out <= 0.03) return;
    [1, -1].forEach((side) => {
      const point = (step) => {
        const share = 0.02 + (out - 0.02) * (step / steps);
        const wave = Math.sin(share * waves * 9) * 0.6 + Math.sin(share * waves * 23 + 1.3) * 0.4;
        return Frame.carry(shell, [weapon.bend(share) + at + wave * high, share * weapon.length, side * off]);
      };
      for (let step = 0; step < steps; step++) {
        const lit = 1 + shine * Math.max(0, 1 - Math.abs(step / steps - ((passed * 0.7) % 1.4)) * 5);
        streaks.add(point(step), point(step + 1), wide, Vec.scale(color, lit), 0.4);
      }
    });
  }

  hipFrame(yaw) {
    return Frame.turned({ at: [0, 0, 0], yaw, scale: SOLID_ULTIMATE.hero });
  }
}
