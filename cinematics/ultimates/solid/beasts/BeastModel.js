import { BEAST_MODEL } from '../../../../data/ultimates/beastModel.js';
import { Tint } from '../../../worldEnd/Tint.js';
import { Frame } from '../../../worldEnd/solid/gl/Frame.js';
import { BeastShape } from './BeastShape.js';

const NONE = {};

export class BeastModel {
  constructor(shelf, kind, colors, trims = []) {
    const { limbs, parts } = BeastShape.build(kind);
    this.limbs = limbs;
    this.parts = parts.filter(({ trim }) => !trim || trims.includes(trim)).map(({ data, tone, ...part }) => ({ ...part, tone, mesh: shelf.mesh(data), color: Tint.linear(colors[tone]) }));
  }

  static stand({ at, yaw = 0, pitch = 0, roll = 0, scale = 1, stretch = [1, 1, 1], pivot = [0, 0, 0] }) {
    const turned = Frame.turned({ at, yaw, pitch, roll, scale, pivot });
    return Frame.join(turned, Frame.of({ x: [stretch[0], 0, 0], y: [0, stretch[1], 0], z: [0, 0, stretch[2]] }));
  }

  static gait(phase, reach) {
    const swing = (shift) => Math.sin(phase + shift) * reach;
    return { frontLeft: { pitch: swing(0) }, frontRight: { pitch: swing(-0.55) }, backLeft: { pitch: -swing(-0.25) }, backRight: { pitch: -swing(-0.85) } };
  }

  place(pose) {
    const body = BeastModel.stand(pose);
    const joints = pose.joints ?? NONE;
    const frames = {};
    Object.entries(this.limbs).forEach(([name, { at, on }]) => {
      const { pitch = 0, yaw = 0, roll = 0 } = joints[name] ?? NONE;
      frames[name] = Frame.join(on ? frames[on] : body, Frame.turned({ at, pitch, yaw, roll }));
    });
    return this.parts.map((part) => ({ ...part, frame: part.limb ? frames[part.limb] : body }));
  }

  render(gl, program, light, poses) {
    const { outline, glow } = BEAST_MODEL;
    const stands = poses.map((pose) => ({ pose, parts: this.place(pose) }));
    const bare = 1 - (light.uPlain ?? 0);
    program.use({ ...light, uEdge: 1, uShine: [0, 0, 0], uBase: Tint.linear(outline.color) });
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.FRONT);
    stands.forEach(({ pose, parts }) => parts.filter(({ bare: plain }) => !plain).forEach(({ mesh, frame }) => {
      program.set({ uModel: frame, uGrow: outline.grow * (pose.line ?? 1), uFade: pose.fade ?? 1 });
      mesh.draw();
    }));
    gl.disable(gl.CULL_FACE);
    program.set({ uEdge: 0, uGrow: 0 });
    stands.forEach(({ pose, parts }) => parts.forEach(({ mesh, frame, color, tone }) => {
      const lit = (glow[tone] ?? 0) * (tone === 'eye' ? pose.eyes ?? 1 : pose.heat ?? 1);
      program.set({ uModel: frame, uBase: color, uShine: Tint.scale(color, lit * bare), uFade: pose.fade ?? 1, uLight: pose.light ?? 0 });
      mesh.draw();
    }));
  }

  cast(program, poses) {
    poses.filter(({ fade = 1 }) => fade > 0.5).forEach((pose) => this.place(pose).forEach(({ mesh, frame }) => {
      program.set({ uModel: frame });
      mesh.draw();
    }));
  }
}
