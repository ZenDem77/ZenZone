import { OLD_STAR } from '../../../data/yori/oldStar.js';
import { YORI_SOLID } from '../../../data/yori/solid.js';
import { SOLID_ULTIMATE } from '../../../data/ultimates/solid.js';
import { StarArt } from '../../../render/bosses/StarArt.js';
import { StarIron } from '../../../render/arena/StarIron.js';
import { SeededRandom } from '../../../render/SeededRandom.js';
import { PhoneSizes } from '../../../systems/PhoneSizes.js';
import { BattleGround } from '../../ultimates/solid/BattleGround.js';
import { Frame } from '../../worldEnd/solid/gl/Frame.js';
import { Vec } from '../../worldEnd/solid/gl/Vec.js';
import { StarShape } from './StarShape.js';

const { iron: IRON, old: OLD, cover: COVER } = YORI_SOLID;
const { unit } = SOLID_ULTIMATE;
const UP = [0, 1, 0];

export class OldStarModel {
  constructor(shelf) {
    const { gl } = shelf;
    this.disc = shelf.mesh([-1, 0, -1, 1, 0, -1, -1, 0, 1, 1, 0, 1], { parts: [3], mode: gl.TRIANGLE_STRIP, places: null });
    this.sand = shelf.mesh(StarShape.sand(), { places: null });
    this.wall = shelf.mesh(StarShape.wall(), { parts: [3], mode: gl.TRIANGLE_STRIP, places: null });
    this.blades = [];
  }

  static paintIron() {
    const { half } = IRON;
    const scale = PhoneSizes.on ? IRON.low : IRON.scale;
    const canvas = BattleGround.canvas(Math.round(half * 2 * scale), Math.round(half * 2 * scale));
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);
    ctx.translate(half, half);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    StarIron.hub(ctx, new SeededRandom(OLD_STAR.seed));
    return canvas;
  }

  static paintCover() {
    const canvas = BattleGround.canvas(COVER.mask, COVER.mask);
    const half = COVER.mask / 2;
    StarArt.silhouette(canvas.getContext('2d'), { x: half, y: half, radius: half * 0.92, turn: 0, color: '#000000', opacity: 1 });
    return canvas;
  }

  stand([x, , z]) {
    const middle = [x, 0, z];
    this.pool = [x, z, OLD_STAR.hub / unit, 0];
    const half = IRON.half / unit;
    this.patch = [x - half, z - half, half * 2, half * 2];
    const lying = OLD_STAR.blades.filter(({ broken }) => !broken).map(({ angle }) => {
      const out = [Math.cos(angle), 0, Math.sin(angle)];
      return Frame.of({ at: Vec.add(Vec.add(middle, out, OLD.from / unit), UP, OLD.high), x: out, z: [-out[2], 0, out[0]], scale: OLD.size / unit });
    });
    const { x: sx, y: sz, size, lean } = OLD_STAR.standing;
    const up = Vec.unit([Math.sin(lean), Math.cos(lean), 0]);
    const standing = Frame.of({ at: Vec.add(middle, [sx / unit, OLD.standing.high, sz / unit]), x: up, y: [0, 0, 1], z: Vec.cross(up, [0, 0, 1]), scale: (size / unit) * OLD.standing.grow });
    this.blades = [...lying, standing].map((frame) => ({ frame, old: 1, bright: 0, heat: 0 }));
  }

  render({ floor, sand, wall }, settings, { solid }) {
    floor.use(settings);
    this.disc.draw();
    sand.use(settings);
    this.sand.draw();
    if (!solid) return;
    wall.use({ ...settings, uIron: YORI_SOLID.steel.old, uRust: YORI_SOLID.steel.rust });
    this.wall.draw();
  }
}
