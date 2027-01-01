import { YORI_LOOK } from '../../../data/yori/look.js';
import { YORI_SCULPT } from '../../../data/yori/sculpt.js';
import { MaskArt } from '../../../render/bosses/MaskArt.js';
import { BattleGround } from '../../ultimates/solid/BattleGround.js';
import { Tint } from '../../worldEnd/Tint.js';
import { Frame } from '../../worldEnd/solid/gl/Frame.js';
import { Vec } from '../../worldEnd/solid/gl/Vec.js';
import { PashModel } from '../../pash/solid/PashModel.js';
import { Sculpt } from '../../pash/solid/Sculpt.js';

const { parts, shared, body, face: FACE, slit: SLIT, slots: SLOTS, neck, shoulder, outline, scale: SCALE } = YORI_SCULPT;
const HANDS = ['fist', 'palm'];
const FLAT = [0, 0, 0, 0];

export class YoriModel {
  static sculpted = new Map();

  static get names() {
    return [...Object.keys(parts), ...shared];
  }

  static sculpt(name) {
    if (!parts[name]) return PashModel.sculpt(name);
    if (!YoriModel.sculpted.has(name)) YoriModel.sculpted.set(name, Sculpt.mesh(parts[name]));
    return YoriModel.sculpted.get(name);
  }

  constructor(shelf) {
    const plain = { places: null };
    const mesh = (name) => shelf.mesh(YoriModel.sculpt(name), plain);
    this.meshes = Object.fromEntries(YoriModel.names.filter((name) => !HANDS.includes(name)).map((name) => [name, mesh(name)]));
    this.hands = Object.fromEntries(HANDS.map((name) => [name, [mesh(name), shelf.mesh(PashModel.flipped(YoriModel.sculpt(name)), plain)]]));
    this.tones = Object.fromEntries(Object.entries(YORI_LOOK).filter(([, value]) => typeof value === 'string').map(([name, value]) => [name, Tint.linear(value)]));
    this.edge = Tint.linear(outline.color);
  }

  static paintMasks() {
    const { cell, looks, reach, size } = FACE;
    const canvas = BattleGround.canvas(cell * looks.length, cell);
    const ctx = canvas.getContext('2d');
    looks.forEach((maskLook, index) => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(index * cell, 0, cell, cell);
      ctx.clip();
      MaskArt.render(ctx, { maskLook, state: 'windup', time: 1, angle: Math.PI / 2, radius: (size / reach) * (cell / 2), script: null }, { x: (index + 0.5) * cell, y: cell * 0.5 });
      ctx.restore();
    });
    return canvas;
  }

  static cell(look) {
    const { looks } = FACE;
    return [Math.max(0, looks.indexOf(look)) / looks.length, 0, 1 / looks.length, 1];
  }

  ready({ at, yaw, lean = 0, roll = 0, rise = 1, mask = 'whole', hands, head = {}, sway = [0, 0], flutter = 0, breath = 0, sink = 0, glow = 1 }) {
    const { meshes, tones } = this;
    const root = Frame.join(Frame.turned({ at: Vec.add(at, [0, -sink * SCALE, 0]), yaw, pitch: lean, roll, scale: SCALE }), Frame.of({ x: [1 + breath * 0.6, 0, 0], y: [0, rise * (1 + breath * 0.25), 0], z: [0, 0, 1 + breath] }));
    const headFrame = Frame.join(root, Frame.turned({ at: neck, yaw: head.yaw ?? 0, pitch: head.pitch ?? 0, roll: head.roll ?? 0 }));
    const cell = YoriModel.cell(mask);
    Object.assign(this, { root, head: headFrame, glow: glow * rise });
    const pieces = body.map(({ part, tone, on, sway: swing, loose = 1, ...own }, index) => ({
      ...own, mesh: meshes[part], frame: on === 'head' ? headFrame : root, color: tones[tone], cell,
      bend: swing ? [(sway[0] + flutter * Math.sin(index * 2.1)) * loose, (sway[1] + flutter * 0.6 * Math.cos(index * 1.7)) * loose, ...swing] : FLAT,
    }));
    this.palms = hands.map(({ at: spot, aim, up = [0, 1, 0], kind }, index) => {
      const side = index ? -1 : 1;
      const from = [shoulder[0] * side, shoulder[1], shoulder[2]];
      const { elbow, wrist } = PashModel.elbow(from, spot, side);
      const facing = Math.abs(Vec.unit(Vec.sub(spot, from))[2]) > 0.9 ? [0, 1, 0] : [0, 0, 1];
      const limb = (mesh, a, b, width, color) => pieces.push({ mesh, frame: Frame.join(root, PashModel.bone(a, b, width, facing)), color, cell, bend: FLAT, cloth: 1 });
      limb(meshes.arm, from, elbow, 1.2, tones.coat);
      limb(meshes.sleeve, elbow, Vec.mix(elbow, wrist, 1.02), 0.62, tones.coatShade);
      const held = Frame.join(root, PashModel.hold(wrist, aim, up));
      pieces.push({ mesh: this.hands[kind][index], frame: held, color: tones.glove, cell, bend: FLAT });
      return held;
    });
    this.pieces = pieces;
    return this;
  }

  slot(index) {
    const { at, angles, size, lean, away, gap } = SLOTS;
    const angle = angles[index];
    const along = [Math.cos(angle), -Math.sin(angle), lean];
    const x = Vec.unit(along);
    const side = index < 2 ? 1 : -1;
    const y = Vec.unit(Vec.cross([x[1] * side, -x[0] * side, 0], x));
    return Frame.join(this.root, Frame.of({ at: Vec.add(Vec.add(at, x, away), [0, 0, index * gap]), x, y, z: Vec.cross(x, y), scale: size }));
  }

  carry(spot) {
    return Frame.carry(this.root, spot);
  }

  shine(streaks, color) {
    const { at: [x, y, z], half, wide, power } = SLIT;
    const spots = [-half, 0, half].map((side) => Frame.carry(this.head, [x + side, y, z + Math.abs(side) * 0.3]));
    streaks.path(spots, wide * SCALE, Vec.scale(color, power * this.glow), 0.7);
  }

  render(gl, program, settings, { edged = true, light = 1 } = {}) {
    const { pieces, edge } = this;
    program.use({ ...settings, uKeyColor: Vec.scale(settings.uKeyColor, light), uGrow: 0, uEdge: 0, uEcho: 0, uGlow: 0, uWraps: 0, uHair: 0, uShadeColor: edge, uEyeColor: edge, uFaceSet: [FACE.reach, FACE.middle, -1, 0] });
    if (edged) {
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.FRONT);
      program.set({ uEdge: 1, uBase: edge });
      pieces.forEach(({ mesh, frame, bend }) => {
        program.set({ uModel: frame, uSway: bend, uGrow: (outline.grow * SCALE) / Math.hypot(frame[0], frame[1], frame[2]) });
        mesh.draw();
      });
      gl.disable(gl.CULL_FACE);
      program.set({ uEdge: 0, uGrow: 0 });
    }
    pieces.forEach(({ mesh, frame, bend, color, cell, cloth = 0, faced = false }) => {
      program.set({ uModel: frame, uSway: bend, uBase: color, uBaseB: color, uCell: cell, uCloth: cloth, uFaced: faced ? 1 : 0 });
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
