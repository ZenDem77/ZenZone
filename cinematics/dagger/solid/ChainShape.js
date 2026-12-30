import { DAGGER_SOLID } from '../../../data/dagger/solid.js';
import { Frame } from '../../worldEnd/solid/gl/Frame.js';
import { Turn } from '../../worldEnd/solid/gl/Turn.js';
import { Vec } from '../../worldEnd/solid/gl/Vec.js';
import { LinkChain } from '../../worldEnd/solid/shapes/LinkChain.js';

const { link: LINK } = DAGGER_SOLID;
const STILL = Frame.of();

export class ChainShape {
  constructor(shelf, { color, shine }) {
    this.color = color;
    this.shine = shine;
    this.mesh = shelf.mesh(LinkChain.link());
    this.data = [];
  }

  static count(long, size) {
    return Math.max(2, Math.round(long / (size * LINK.spacing)) + 1);
  }

  begin() {
    this.data.length = 0;
  }

  add(pointAt, count, size) {
    const links = LinkChain.even(pointAt, count);
    links.forEach((link, index) => {
      const way = Vec.sub(links[Math.min(count - 1, index + 1)], links[Math.max(0, index - 1)]);
      this.data.push(...link, size, ...Turn.toward(way, index % 2 ? Math.PI / 2 : LINK.roll));
    });
  }

  load() {
    if (this.data.length) this.mesh.place(new Float32Array(this.data));
  }

  get piece() {
    return this.data.length ? { mesh: this.mesh, frame: STILL, color: this.color, shine: this.shine } : null;
  }
}
