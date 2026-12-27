import { REAPER_DRESS } from '../../../../data/reaper/model.js';
import { Tint } from '../../Tint.js';
import { Frame } from '../gl/Frame.js';
import { Vec } from '../gl/Vec.js';
import { HoodHead } from './HoodHead.js';
import { KatanaDress } from './KatanaDress.js';
import { Shapes } from './Shapes.js';

const TAU = Math.PI * 2;
const { halo: HALO, chain: CHAIN } = REAPER_DRESS;

export class ReaperDress extends KatanaDress {
  constructor(shelf, hero) {
    super(shelf, hero, ReaperDress.figure(hero.puppet.scythe));
    const { halo, chains } = hero.puppet.scythe;
    this.blades = halo ? { ...halo, mesh: shelf.mesh(this.blade(halo)), glow: Tint.linear(halo.color) } : null;
    this.links = chains ? Tint.linear(chains.color) : null;
  }

  static figure({ body, sleeve, foot, cloth, hood }) {
    return {
      head: REAPER_DRESS.scarf,
      hood,
      plate: null,
      halo: null,
      body: { sash: body.wrap },
      sleeve: { color: sleeve.color, cuff: sleeve.wrap },
      foot: { sole: foot.color, color: foot.wrap },
      cloth: cloth.map((strip) => ({ ...strip, end: 'cut' })),
    };
  }

  makeHead(shelf, { hood }) {
    return new HoodHead(shelf, hood);
  }

  blade({ length }) {
    const long = length / this.unit;
    const side = (deep) => Array.from({ length: 9 }, (_, index) => {
      const share = index / 8;
      return [(share - 0.5) * long * 1.3, Math.sin(share * Math.PI) * deep * long];
    });
    return Shapes.card([...side(0.42), ...side(0.12).reverse().slice(1, -1)], HALO.thick);
  }

  haloPiece(time, lit) {
    if (!this.blades || lit <= 0.02) return [];
    const { mesh, glow, radius, blades, gap, spin } = this.blades;
    const far = radius / this.unit;
    const frame = Frame.turned({ at: HALO.at, pitch: HALO.pitch, roll: Math.sin(time * 0.9) * HALO.sway });
    return Array.from({ length: blades }, (_, index) => index).filter((index) => !gap.includes(index)).map((index) => {
      const angle = (index / blades) * TAU + Math.sin(time * spin * TAU) * 0.2;
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
      const reach = far + Math.sin(time * 1.3 + index * 1.9) * 0.05;
      const place = Frame.of({ at: [cos * reach, 0, sin * reach], x: [-sin, 0, cos], y: [0, 1, 0], z: [cos, 0, sin] });
      return { mesh, frame: Frame.join(frame, place), color: lit < 1 ? Tint.scale(glow, lit) : glow, shine: HALO.shine * lit, edged: true };
    });
  }

  chainPieces(ball) {
    if (!this.links) return [];
    const { size: [x, y, z], from, to, sag } = CHAIN;
    return Array.from({ length: 11 }, (_, index) => {
      const share = index / 10;
      const at = Vec.add(Vec.mix(from, to, share), [0, -sag * Math.sin(share * Math.PI), -0.36 * Math.sin(share * Math.PI)]);
      return { mesh: ball, frame: Frame.of({ at, x: [x, 0, 0], y: [0, index % 2 ? y : z, 0], z: [0, 0, z] }), color: this.links, bold: true };
    });
  }

  pieces(ball, rise, time, state) {
    return [...super.pieces(ball, rise, time, state), ...this.chainPieces(ball)];
  }
}
