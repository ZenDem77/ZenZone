import { PASH_LOOK } from '../../../data/pash/look.js';
import { PASH_SCULPT } from '../../../data/pash/sculpt.js';
import { FaceRenderer } from '../../../render/FaceRenderer.js';
import { Tint } from '../../worldEnd/Tint.js';
import { Frame } from '../../worldEnd/solid/gl/Frame.js';
import { Vec } from '../../worldEnd/solid/gl/Vec.js';
import { Sculpt } from './Sculpt.js';

const { parts, body, face, neck, shoulder, arm, hand, outline, scale: SCALE } = PASH_SCULPT;
const HANDS = ['fist', 'palm', 'point'];
const FLAT = [0, 0, 0, 0];

export class PashModel {
  static sculpted = new Map();

  static sculpt(name) {
    if (!PashModel.sculpted.has(name)) PashModel.sculpted.set(name, Sculpt.mesh(parts[name]));
    return PashModel.sculpted.get(name);
  }

  static flipped(data) {
    const copy = new Float32Array(data.length);
    for (let corner = 0; corner < data.length; corner += 6) {
      const step = (corner / 6) % 3;
      const to = corner + (step === 0 ? 0 : step === 1 ? 6 : -6);
      copy.set(data.subarray(corner, corner + 6), to);
      copy[to] *= -1;
      copy[to + 3] *= -1;
    }
    return copy;
  }

  constructor(shelf) {
    const plain = { places: null };
    const names = new Set([...Object.values(body).flat().map(({ part }) => part), 'arm', 'sleeve']);
    this.meshes = Object.fromEntries([...names].map((name) => [name, shelf.mesh(PashModel.sculpt(name), plain)]));
    this.hands = Object.fromEntries(HANDS.map((name) => [name, [shelf.mesh(PashModel.sculpt(name), plain), shelf.mesh(PashModel.flipped(PashModel.sculpt(name)), plain)]]));
    this.tones = Object.fromEntries(Object.entries(PASH_LOOK).filter(([, value]) => typeof value === 'string').map(([name, value]) => [name, Tint.linear(value)]));
    this.edge = Tint.linear(outline.color);
    this.dark = Tint.linear(PASH_LOOK.echo.dark);
    this.eye = Tint.linear(PASH_LOOK.echo.eye);
  }

  twin() {
    return Object.assign(Object.create(PashModel.prototype), this);
  }

  static paintFaces(look) {
    const { cell, columns, rows, ids, reach, size } = face;
    const canvas = Object.assign(document.createElement('canvas'), { width: cell * columns, height: cell * rows });
    const ctx = canvas.getContext('2d');
    ids.forEach((id, index) => {
      ctx.save();
      ctx.beginPath();
      ctx.rect((index % columns) * cell, Math.floor(index / columns) * cell, cell, cell);
      ctx.clip();
      FaceRenderer.render(ctx, id, ((index % columns) + 0.5) * cell, (Math.floor(index / columns) + 0.5) * cell, (size / reach) * (cell / 2), { time: 1, look });
      ctx.restore();
    });
    return canvas;
  }

  static cell(id) {
    const { columns, rows, ids } = face;
    const index = Math.max(0, ids.indexOf(id));
    return [(index % columns) / columns, Math.floor(index / columns) / rows, 1 / columns, 1 / rows];
  }

  static bone(from, to, width, facing) {
    const way = Vec.sub(to, from);
    const long = Vec.length(way) || 0.001;
    const y = Vec.scale(way, 1 / long);
    const x = Vec.unit(Vec.cross(y, facing));
    const matrix = Frame.of({ at: from, x: Vec.scale(x, width), y: Vec.scale(y, long), z: Vec.scale(Vec.cross(x, y), width) });
    return matrix;
  }

  static elbow(from, to, side) {
    const { upper, lower } = arm;
    const way = Vec.sub(to, from);
    const far = Math.min(Vec.length(way), (upper + lower) * 0.995) || 0.001;
    const dir = Vec.unit(way);
    const along = (upper * upper - lower * lower + far * far) / (2 * far);
    const out = Math.sqrt(Math.max(0, upper * upper - along * along));
    const pole = [side * 0.75, -0.8, 0.45];
    const bend = Vec.unit(Vec.add(pole, dir, -Vec.dot(pole, dir)));
    return { elbow: Vec.add(Vec.add(from, dir, along), bend, out), wrist: Vec.add(from, dir, far) };
  }

  static hold(at, aim, up) {
    const z = Vec.scale(Vec.unit(aim), -1);
    const steady = Math.abs(Vec.dot(Vec.unit(up), z)) > 0.97 ? [z[1], z[2], -z[0]] : up;
    const x = Vec.unit(Vec.cross(steady, z));
    return Frame.of({ at, x, y: Vec.cross(z, x), z, scale: hand });
  }

  ready({ at, yaw, lean = 0, roll = 0, rise = 1, scale = 1, robed = true, echo = 0, expression = 'calm', hands, head = {}, sway = [0, 0], flutter = 0, breath = 0, glow = 1 }) {
    const root = Frame.join(Frame.turned({ at, yaw, pitch: lean, roll, scale: SCALE * scale }), Frame.of({ x: [1 + breath * 0.6, 0, 0], y: [0, rise * (1 + breath * 0.25), 0], z: [0, 0, 1 + breath] }));
    const headFrame = Frame.join(root, Frame.turned({ at: neck, yaw: head.yaw ?? 0, pitch: head.pitch ?? 0, roll: head.roll ?? 0 }));
    const cell = PashModel.cell(expression);
    const { tones, meshes } = this;
    this.head = headFrame;
    this.root = root;
    this.echo = echo;
    this.glow = glow;
    const pieces = [...body[robed ? 'robe' : 'bare'], ...body.both].map(({ part, tone, on, sway: swing, loose = 1, ...own }, index) => ({
      ...own, mesh: meshes[part], frame: on === 'head' ? headFrame : root, color: tones[tone], other: tone === 'hair' ? tones.hairShade : tones[tone], cell,
      bend: swing ? [(sway[0] + flutter * Math.sin(index * 2.1)) * loose, (sway[1] + flutter * 0.6 * Math.cos(index * 1.7)) * loose, ...swing] : FLAT,
    }));
    this.palms = hands.map(({ at: spot, aim, up = [0, 1, 0], kind }, index) => {
      const side = index ? -1 : 1;
      const from = [shoulder[0] * side, shoulder[1], shoulder[2]];
      const { elbow, wrist } = PashModel.elbow(from, spot, side);
      const facing = Math.abs(Vec.unit(Vec.sub(spot, from))[2]) > 0.9 ? [0, 1, 0] : [0, 0, 1];
      const limb = (mesh, a, b, width, color, cloth) => pieces.push({ mesh, frame: Frame.join(root, PashModel.bone(a, b, width, facing)), color, other: color, cell, bend: FLAT, cloth });
      if (robed) {
        limb(meshes.arm, from, elbow, 1.35, tones.robe, 1);
        limb(meshes.sleeve, elbow, Vec.mix(elbow, wrist, 1.02), 0.74, tones.robe, 1);
      } else {
        limb(meshes.arm, from, elbow, 1.12, tones.skin, 0);
        limb(meshes.arm, elbow, wrist, 0.98, tones.skin, 0);
      }
      const held = PashModel.hold(wrist, aim, up);
      pieces.push({ mesh: this.hands[kind][index], frame: Frame.join(root, held), color: tones.skin, other: tones.wrap, cell, bend: FLAT, wraps: 1 });
      return Frame.join(root, held);
    });
    this.pieces = pieces;
    return this;
  }

  tip(index = 0, spot = [0.33, 0.12, -1.86]) {
    return Frame.carry(this.palms[index], spot);
  }

  get face() {
    return Frame.carry(this.head, [0, 0.55, -0.75]);
  }

  render(gl, program, settings, { edged = true } = {}) {
    const { pieces, echo, glow, edge, dark, eye } = this;
    const { reach, size } = face;
    program.use({ ...settings, uGrow: 0, uEdge: 0, uEcho: echo, uGlow: glow, uShadeColor: dark, uEyeColor: eye, uFaceSet: [reach, 0.65, -1, size * 0.55] });
    if (edged) {
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.FRONT);
      program.set({ uEdge: 1, uBase: edge });
      pieces.forEach(({ mesh, frame, bend }) => {
        const wide = Math.hypot(frame[0], frame[1], frame[2]);
        program.set({ uModel: frame, uSway: bend, uGrow: (outline.grow * SCALE) / wide });
        mesh.draw();
      });
      gl.disable(gl.CULL_FACE);
      program.set({ uEdge: 0, uGrow: 0 });
    }
    pieces.forEach(({ mesh, frame, bend, color, other, cell, hair = 0, cloth = 0, wraps = 0, face: faced = false }) => {
      program.set({ uModel: frame, uSway: bend, uBase: color, uBaseB: other, uCell: cell, uHair: hair, uCloth: cloth, uWraps: wraps, uFaced: faced ? 1 : 0 });
      mesh.draw();
    });
  }

  cast(program) {
    this.pieces.forEach(({ mesh, frame, bend }) => {
      program.set({ uModel: frame, uSway: bend, uGrow: 0 });
      mesh.draw();
    });
  }
}
