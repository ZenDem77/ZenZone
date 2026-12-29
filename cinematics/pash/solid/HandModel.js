import { STONE_PALM } from '../../../data/pash/palm.js';
import { PASH_SOLID } from '../../../data/pash/solid.js';
import { SOLID_ULTIMATE } from '../../../data/ultimates/solid.js';
import { Tint } from '../../worldEnd/Tint.js';
import { Frame } from '../../worldEnd/solid/gl/Frame.js';
import { Vec } from '../../worldEnd/solid/gl/Vec.js';
import { PashModel } from './PashModel.js';

const { unit } = SOLID_ULTIMATE;
const { heights, closed, room, samples, mound: MOUND, tones, tall } = PASH_SOLID.palm;

export class HandModel {
  constructor(shelf) {
    this.meshes = Object.fromEntries(['phalanx', 'stump', 'mound'].map((name) => [name, shelf.mesh(PashModel.sculpt(name), { places: null })]));
    this.colors = { uStone: Tint.linear(tones.stone), uStoneDark: Tint.linear(tones.dark), uMoss: Tint.linear(tones.moss) };
    this.fingers = [];
    this.hidden = new Map();
  }

  shape(center, curl) {
    this.hidden.clear();
    this.fingers = STONE_PALM.fingers.map(({ angle, width, reach, broken = false }, finger) => {
      const out = [Math.cos(angle), 0, Math.sin(angle)];
      const joints = reach.map((far, index) => {
        const high = (heights[index] + (closed[index] - heights[index]) * curl) * tall[finger];
        return Vec.add(Vec.add(center, out, (far + STONE_PALM.curled[index] * curl) / unit), [0, high, 0]);
      });
      return { out, broken, joints, sizes: reach.map((_, index) => (width / 2 / unit) * STONE_PALM.taper[index]) };
    });
  }

  gap({ joints, sizes }, eye, look) {
    let least = Infinity;
    for (let step = 0; step <= samples; step++) {
      const spot = Vec.mix(eye, look, step / samples);
      for (let index = 1; index < joints.length; index++) {
        const [from, to] = [joints[index - 1], joints[index]];
        const way = Vec.sub(to, from);
        const share = Math.max(0, Math.min(1, Vec.dot(Vec.sub(spot, from), way) / Vec.dot(way, way)));
        least = Math.min(least, Vec.length(Vec.sub(spot, Vec.mix(from, to, share))) - sizes[index - 1]);
      }
    }
    return least;
  }

  standing(play, time) {
    const { start } = play.shotAt(time);
    if (!this.hidden.has(start)) this.hidden.set(start, new Set());
    const hidden = this.hidden.get(start);
    const { at, look } = play.shot(time);
    this.fingers.forEach((finger) => {
      if (!hidden.has(finger) && this.gap(finger, at, look) < room) hidden.add(finger);
    });
    return this.fingers.filter((finger) => !hidden.has(finger));
  }

  ready(play, time, rise) {
    const flat = ([x, y, z]) => [x, y * rise, z];
    this.pieces = this.standing(play, time).flatMap(({ out, broken, joints, sizes }) => {
      const spots = joints.map(flat);
      const parts = spots.slice(1).map((to, index) => ({ mesh: this.meshes[broken ? 'stump' : 'phalanx'], creased: 1, frame: PashModel.bone(spots[index], to, sizes[index], out) }));
      const side = [-out[2], 0, out[0]];
      const [wide, high, long] = MOUND.size;
      const at = Vec.add(spots[0], out, MOUND.out);
      return [...parts, { mesh: this.meshes.mound, creased: 0, frame: Frame.of({ at: [at[0], 0, at[2]], x: Vec.scale(side, sizes[0] * wide), y: [0, high * rise, 0], z: Vec.scale(out, -long) }) }];
    });
    return this;
  }

  render(program, settings) {
    if (!this.pieces.length) return;
    program.use({ ...settings, ...this.colors, uGrow: 0, uSway: [0, 0, 0, 0] });
    this.pieces.forEach(({ mesh, frame, creased }) => {
      program.set({ uModel: frame, uCreased: creased });
      mesh.draw();
    });
  }
}
