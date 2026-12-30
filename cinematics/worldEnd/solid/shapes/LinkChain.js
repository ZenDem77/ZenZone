import { DAGGER_MODEL } from '../../../../data/dagger/model.js';
import { Tint } from '../../Tint.js';
import { Frame } from '../gl/Frame.js';
import { Turn } from '../gl/Turn.js';
import { Vec } from '../gl/Vec.js';
import { Shapes } from './Shapes.js';

const TAU = Math.PI * 2;
const { chain: CHAIN } = DAGGER_MODEL;
const STILL = Frame.of();
const FINE = 40;

export class LinkChain {
  constructor(shelf, color, { count = CHAIN.links, size = CHAIN.size, shine = CHAIN.shine } = {}) {
    this.count = count;
    this.size = size;
    this.shine = shine;
    this.color = Tint.linear(color);
    this.mesh = shelf.mesh(LinkChain.link());
    this.links = [];
  }

  static link() {
    const { oval: [wide, long], thick, steps, sides } = CHAIN;
    const loop = Array.from({ length: steps + 1 }, (_, index) => {
      const angle = (index / steps) * TAU;
      return [Math.cos(angle) * wide, Math.sin(angle) * long, 0];
    });
    return Shapes.tube(loop, thick, sides, [0, 0, 1]);
  }

  static curve(from, middle, to) {
    return (share) => {
      const back = 1 - share;
      return Vec.add(Vec.add(Vec.scale(from, back * back), middle, 2 * back * share), to, share * share);
    };
  }

  static even(pointAt, count) {
    const spots = Array.from({ length: FINE + 1 }, (_, index) => pointAt(index / FINE));
    const far = [0];
    spots.slice(1).forEach((spot, index) => far.push(far[index] + Vec.length(Vec.sub(spot, spots[index]))));
    return Array.from({ length: count }, (_, index) => {
      const goal = (far.at(-1) * index) / (count - 1);
      const next = Math.max(1, far.findIndex((length) => length >= goal - 1e-9));
      const [low, high] = [far[next - 1], far[next]];
      return Vec.mix(spots[next - 1], spots[next], high > low ? (goal - low) / (high - low) : 0);
    });
  }

  hang(pointAt, count = this.count) {
    this.links = LinkChain.even(pointAt, count);
    const { links, size } = this;
    this.mesh.place(new Float32Array(links.flatMap((link, index) => {
      const way = Vec.sub(links[Math.min(count - 1, index + 1)], links[Math.max(0, index - 1)]);
      return [...link, size, ...Turn.toward(way, index % 2 ? Math.PI / 2 : 0.2)];
    })));
    return this;
  }

  piece() {
    return { mesh: this.mesh, frame: STILL, color: this.color, shine: this.shine, edged: true };
  }
}
