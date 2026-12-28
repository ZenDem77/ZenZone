import { SERPENT } from '../../../../data/ultimates/serpent.js';
import { KiyoHeadArt } from '../../../../render/kiyo/KiyoHeadArt.js';
import { Tint } from '../../../worldEnd/Tint.js';
import { Frame } from '../../../worldEnd/solid/gl/Frame.js';
import { Vec } from '../../../worldEnd/solid/gl/Vec.js';
import { SerpentPose } from './SerpentPose.js';
import { SerpentShape } from './SerpentShape.js';

const { colors, jaw: JAW, fangs: FANGS, paint: PAINT } = SERPENT;
const FORM = { parts: [3, 3, 3], places: null };
const STILL = Frame.of();

export class SerpentModel {
  constructor(shelf) {
    this.skull = shelf.mesh(SerpentShape.skull(), FORM);
    this.jaw = shelf.mesh(SerpentShape.jaw(), FORM);
    this.gullet = shelf.mesh(SerpentShape.gullet(), FORM);
    this.fangs = SerpentShape.fangs().map(({ data, ...fang }) => ({ ...fang, mesh: shelf.mesh(data, FORM) }));
    this.neck = shelf.mesh([0, 0, 0, 0, 1, 0, 0, 0, 0], FORM);
    this.tints = Object.fromEntries(Object.entries({ uSkinLow: colors.skin, uSkinHigh: colors.high, uBelly: colors.belly, uLine: colors.line, uEmber: colors.ember, uCore: colors.core, uSlit: colors.slit, uGum: colors.gum, uThroat: colors.throat, uFang: colors.fang, uFoam: colors.foam }).map(([name, color]) => [name, Tint.linear(color)]));
    this.pose = null;
  }

  static paint() {
    const { size, reach } = PAINT;
    const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size });
    const ctx = canvas.getContext('2d');
    ctx.translate(size / 2, size / 2);
    ctx.scale(size / 2 / reach, size / 2 / reach);
    KiyoHeadArt.top(ctx);
    return canvas;
  }

  meet(foes, ground) {
    const enemy = foes.find(({ serpent }) => serpent);
    this.pose = enemy ? Object.assign(new SerpentPose(enemy.serpent, ground), { enemy }) : null;
  }

  stand(time, play, moves) {
    this.stance = this.pose.stand(time, play, moves);
    const { at, forward, top, right, size, gape, spine } = this.stance;
    this.neck.fill(SerpentShape.neck(spine, top));
    const head = Frame.of({ at, x: forward, y: top, z: right, scale: size });
    const [hingeX, hingeY] = JAW.hinge;
    const swung = (lift, angle) => Frame.turned({ at: [0, lift, 0], roll: angle, pivot: [hingeX, hingeY, 0] });
    const upper = Frame.join(head, swung(0, gape * JAW.lift));
    const lower = Frame.join(head, swung(0, -gape * JAW.open));
    const folded = (1 - Math.min(1, gape * 1.6)) * FANGS.fold;
    this.pieces = [
      { mesh: this.neck, frame: STILL, head: 0 },
      { mesh: this.skull, frame: upper, head: 1 },
      { mesh: this.jaw, frame: lower, head: 0.6 },
      { mesh: this.gullet, frame: Frame.join(head, swung(0, -gape * JAW.open * 0.4)), head: 0.6 },
      ...this.fangs.map(({ mesh, at: spot, upper: isUpper }) => ({ mesh, head: 0.6, frame: Frame.join(isUpper ? upper : lower, Frame.turned({ at: spot, roll: isUpper ? -folded : folded })) })),
    ];
    return this.stance;
  }

  cast(program) {
    this.pieces.forEach(({ mesh, frame }) => {
      program.set({ uModel: frame });
      mesh.draw();
    });
  }

  render(gl, program, settings, { flash = 0, seam = 0, cut = null, eyes = 1 }) {
    const { at, forward } = this.stance;
    const plane = cut ? Vec.unit(Vec.cross(cut, forward)) : [0, 1, 0];
    gl.disable(gl.CULL_FACE);
    program.use({ ...settings, ...this.tints, uReach: PAINT.reach, uFlash: flash, uSeam: seam, uCut: [...plane, Vec.dot(plane, at)], uEyes: eyes });
    this.pieces.forEach(({ mesh, frame, head }) => {
      program.set({ uModel: frame, uHead: head });
      mesh.draw();
    });
  }
}
