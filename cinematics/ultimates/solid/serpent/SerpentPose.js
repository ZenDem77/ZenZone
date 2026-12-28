import { SERPENT } from '../../../../data/ultimates/serpent.js';
import { SOLID_ULTIMATE } from '../../../../data/ultimates/solid.js';
import { Shapes } from '../../../worldEnd/solid/shapes/Shapes.js';
import { Vec } from '../../../worldEnd/solid/gl/Vec.js';
import { Track } from '../../../worldEnd/Track.js';

const { unit } = SOLID_ULTIMATE;
const { rise: RISE, life: LIFE, flinch: FLINCH, neck: NECK } = SERPENT;
const UP = [0, 1, 0];

export class SerpentPose {
  constructor({ skull, stations, limp, lake }, ground) {
    this.size = skull.radius / unit;
    this.at = ground.place(skull, skull.rise * this.size * 0.5);
    this.ahead = [Math.cos(skull.angle), 0, Math.sin(skull.angle)];
    this.hidden = skull.rise < -0.6;
    this.raises = !this.hidden && !limp;
    this.lying = stations.slice(0, NECK.stations).map(({ x, y, z, radius }) => ({ at: ground.place({ x, y }, (z * radius) / unit), radius: radius / unit }));
    this.base = this.findBase(stations, lake, ground);
  }

  findBase(stations, lake, ground) {
    const spots = stations.map((station) => ({ station, at: ground.place(station) })).filter(({ station }) => lake.contains(station));
    const far = ({ at }) => Vec.length(Vec.sub(at, this.at).with(1, 0));
    const spot = spots.find((entry) => far(entry) >= RISE.base) ?? spots.at(-1);
    return spot ? [spot.at[0], 0, spot.at[2]] : Vec.add(this.at, this.ahead, -RISE.base).with(1, 0);
  }

  get back() {
    const away = Vec.sub(this.base, this.at).with(1, 0);
    return Vec.length(away) < 0.01 ? Vec.scale(this.ahead, -1) : Vec.unit(away);
  }

  flinch(time, play) {
    const age = play.hits(this.enemy) && !play.inking ? time - play.beats.land : -1;
    return age < 0 ? 0 : (1 - Track.ramp(age, 0, FLINCH.life)) ** 2 * Math.min(1, 0.45 + age * 9);
  }

  stand(time, play, { raised, lift = 0, lean = 0 }) {
    const { size, back } = this;
    const share = this.raises ? raised : 0;
    const clock = play.flow(time);
    const flinch = this.flinch(time, play) * share;
    const hiss = Track.smooth(time, play.beats.strikes - 0.9, play.beats.strikes);
    const sway = Math.sin(clock * LIFE.rate) * LIFE.sway;
    const across = [-this.ahead[2], 0, this.ahead[0]];
    const high = RISE.high + Math.sin(clock * LIFE.rate * 1.7) * LIFE.breath + hiss * LIFE.rear + lift * LIFE.lift + flinch * FLINCH.up;
    const lifted = Vec.add(Vec.add(this.at, back, RISE.back + flinch * FLINCH.back), across, sway).with(1, high);
    const at = Vec.mix(this.at, lifted, share);
    const away = Vec.sub([0, 1, 0], at);
    const pitch = share * (Math.min(RISE.most, Math.atan2(-away[1], Math.max(1, Math.hypot(away[0], away[2]))) * RISE.look) - flinch * FLINCH.pitch);
    const forward = Vec.unit(Vec.add(Vec.scale(this.ahead, Math.cos(pitch)), UP, -Math.sin(pitch)));
    const side = Vec.unit(Vec.cross(forward, UP));
    const roll = share * (lean * LIFE.lean + Math.sin(clock * LIFE.rate + 1) * LIFE.roll);
    const right = Vec.turn(side, forward, roll);
    const top = Vec.cross(right, forward);
    return { at, forward, top, right, size, share, gape: share * Math.min(1, Math.max(LIFE.calm + LIFE.hiss * hiss, flinch * FLINCH.gape)), spine: this.spine({ at, forward, top }, share) };
  }

  spine({ at, forward, top }, share) {
    const { size, lying, base, back } = this;
    const nape = Vec.add(Vec.add(at, forward, -0.72 * size), top, 0.2 * size * share);
    const { arch, bulge, bend, under } = RISE;
    const raised = SerpentPose.even(Shapes.bend([
      nape,
      Vec.add(nape, forward, -arch),
      Vec.add(Vec.add(base, UP, at[1] * bend), back, bulge),
      Vec.add(base, UP, 0.3),
      Vec.add(Vec.add(base, UP, -under), back, -0.9),
      Vec.add(base, UP, -under * 8),
    ], 6), lying.length);
    const points = lying.map(({ at: spot, radius }, index) => [...Vec.mix(index === 0 ? nape : spot, raised[index], share), radius * (1 - (1 - NECK.slim) * share)]);
    let along = 0;
    return Shapes.bend(points, NECK.steps).map(([x, y, z, radius], index, all) => {
      if (index) along += Math.hypot(x - all[index - 1][0], y - all[index - 1][1], z - all[index - 1][2]);
      return { at: [x, y, z], radius, along };
    });
  }

  static even(points, count) {
    const step = 34 / unit;
    const marks = [0];
    for (let index = 1; index < points.length; index++) marks.push(marks[index - 1] + Vec.length(Vec.sub(points[index], points[index - 1])));
    return Array.from({ length: count }, (_, index) => {
      const goal = Math.min(marks.at(-1), index * step);
      const next = Math.max(1, marks.findIndex((mark) => mark >= goal));
      return Vec.mix(points[next - 1], points[next], (goal - marks[next - 1]) / (marks[next] - marks[next - 1] || 1));
    });
  }
}
