import { YORI_SOLID } from '../../../data/yori/solid.js';
import { YORI_LOOK } from '../../../data/yori/look.js';
import { Tint } from '../../worldEnd/Tint.js';
import { Vec } from '../../worldEnd/solid/gl/Vec.js';
import { StarShape } from './StarShape.js';

const { steel: STEEL } = YORI_SOLID;
const INK = Tint.linear(YORI_LOOK.ink);

export class StarModel {
  constructor(shelf) {
    const steel = { parts: [3, 3, 2], places: null };
    this.bladeMesh = shelf.mesh(StarShape.blade(), steel);
    this.hubMesh = shelf.mesh(StarShape.hub(), steel);
    this.trail = shelf.mesh(StarShape.trail(YORI_SOLID.trail.steps), { parts: [2], mode: shelf.gl.TRIANGLE_STRIP, places: null });
  }

  static pieces({ star, loose = [], hub = null, stowed = [] }) {
    const own = star ? [...star.blades.map((frame) => ({ frame, heat: star.heat, wide: star.wide, curl: star.curl })), { frame: star.hub, heat: star.heat, hub: true }] : [];
    return [...own, ...loose, ...(hub ? [{ ...hub, hub: true }] : []), ...stowed.map((frame) => ({ frame, heat: 0 }))];
  }

  draw(program, { frame, hub = false, wide = 1, curl = 1 }) {
    program.set({ uModel: frame, uShape: [wide, curl] });
    (hub ? this.hubMesh : this.bladeMesh).draw();
  }

  static sizeOf(frame) {
    return Math.hypot(frame[0], frame[1], frame[2]);
  }

  render(gl, { steel, outline }, settings, pieces, { edge, edged = true, light = 1 }) {
    if (!pieces.length) return;
    gl.disable(gl.CULL_FACE);
    steel.use({ ...settings, uKeyColor: Vec.scale(settings.uKeyColor, light), uGrow: 0, uEdgeColor: edge, uIron: STEEL.iron, uFacet: STEEL.face, uRust: STEEL.rust });
    pieces.forEach((piece) => {
      steel.set({ uSteel: [piece.heat ?? 0, piece.bright ?? 1, piece.glow ?? 1, piece.old ?? 0], uGrowth: StarModel.sizeOf(piece.frame) });
      this.draw(steel, piece);
    });
    if (!edged) return;
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.FRONT);
    outline.use({ ...settings, uEdgeColor: INK });
    pieces.filter(({ frame }) => StarModel.sizeOf(frame) < 8).forEach((piece) => {
      outline.set({ uGrow: 0.03 / StarModel.sizeOf(piece.frame) });
      this.draw(outline, piece);
    });
    gl.disable(gl.CULL_FACE);
  }

  cast(program, pieces) {
    pieces.filter(({ frame }) => StarModel.sizeOf(frame) < 8).forEach((piece) => this.draw(program, piece));
  }

  sweep(canvas, program, settings, star, trails, edge) {
    if (!trails.length) return;
    program.use({ ...settings, uModel: star.flat, uEdgeColor: edge });
    canvas.glowing(() => trails.forEach((values) => {
      program.set(values);
      this.trail.draw();
    }));
  }
}
