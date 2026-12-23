import { HERO_MODEL } from '../../data/heroModel.js';
import { Frame } from '../gl/Frame.js';
import { Mesh } from '../gl/Mesh.js';
import { Vec } from '../gl/Vec.js';
import { CapeCloth } from './CapeCloth.js';
import { Shapes } from './Shapes.js';
import { Tint } from '../../../../cinematics/worldEnd/Tint.js';

const DEGREES = Math.PI / 180;

export class HeroModel {
  constructor(gl, hero) {
    this.gl = gl;
    this.hero = hero;
    this.size = hero.radius / HERO_MODEL.unit;
    this.look = hero.puppet.look.look;
    this.outline = Tint.linear(HERO_MODEL.outline.color);
    this.skin = Tint.linear(hero.color);
    this.accent = Tint.linear(this.look.accent);
    this.ball = new Mesh(gl, Shapes.ball(4));
    this.cape = this.look.cape ? new CapeCloth(gl, this.look.cape) : null;
    this.wings = this.look.under.filter(({ shape }) => shape === 'blob' || shape === 'poly').map((part) => this.buildWing(part));
    this.pads = this.look.under.filter(({ shape }) => shape === 'circle');
    this.weapon = hero.puppet.sword ? this.buildSword(hero.puppet.sword.settings) : this.buildBow(hero.puppet.bow.settings);
  }

  static aimed(at, { forward, up }, size) {
    const z = Vec.scale(Vec.unit(forward), -1);
    const x = Vec.unit(Vec.cross(up, z));
    const y = Vec.cross(z, x);
    const heart = Vec.add(at, [0, size, 0]);
    return Frame.of({ at: Vec.add(heart, y, -size), x, y, z, scale: size });
  }

  static mirror(points) {
    return points.map(([x, y]) => [y, -x]);
  }

  buildWing(part) {
    const outline = HeroModel.mirror(part.shape === 'blob' ? Shapes.smoothLoop(part.points) : part.points);
    const { half } = HERO_MODEL.wing;
    const left = outline.map(([x, z]) => [-x, z]);
    return { root: HeroModel.mirror([part.at ?? [0, 0]])[0], color: Tint.linear(part.fill), right: new Mesh(this.gl, Shapes.card(outline, half)), left: new Mesh(this.gl, Shapes.card(left, half)) };
  }

  buildSword({ hand, pommel, grip, guard, blade }) {
    const { gl } = this;
    const reach = this.hero.puppet.reach / this.hero.radius - hand.distance;
    const length = reach - blade.start;
    const profile = (blade.profile ?? [[0, blade.width / 2], [blade.straightShare, blade.width / 2], [1, 0]]).map(([along, half]) => [along, half * 0.92]);
    const { fuller } = blade;
    const parts = [
      { mesh: new Mesh(gl, Shapes.blade(profile, blade.start, length, HERO_MODEL.sword.ridge)), color: Tint.linear(blade.upperColor), other: Tint.linear(blade.lowerColor), shine: 0.06 },
      { mesh: new Mesh(gl, Shapes.box({ y0: guard.start, y1: guard.end, w0: guard.width * 0.5, w1: guard.width * 0.46, d0: 0.13 })), color: Tint.linear(guard.color) },
      { mesh: new Mesh(gl, Shapes.box({ y0: 0, y1: grip.length, w0: grip.width * 0.5, d0: grip.width * 0.5 })), color: Tint.linear(grip.color) },
      { mesh: new Mesh(gl, Shapes.ball(2), { places: [0, -pommel.offset, 0, pommel.radius, 0, 1, 0, 0] }), color: Tint.linear(pommel.color) },
    ];
    if (fuller?.color) parts.push({ mesh: new Mesh(gl, Shapes.box({ y0: blade.start + length * (fuller.from ?? 0.12), y1: blade.start + length * (fuller.to ?? 0.72), w0: 0.05, d0: HERO_MODEL.sword.ridge + 0.02 })), color: Tint.linear(fuller.color), shine: 0.5 });
    const grow = HERO_MODEL.outline.grow;
    const shell = [new Mesh(gl, Shapes.blade(profile, blade.start, length, HERO_MODEL.sword.ridge, grow)), new Mesh(gl, Shapes.box({ y0: guard.start - grow, y1: guard.end + grow, w0: guard.width * 0.5 + grow, d0: 0.13 + grow }))];
    return { kind: 'sword', parts, shell, hand: Tint.linear(hand.color ?? '#dbe8f6'), length: reach, blade: [blade.start, reach], distance: hand.distance };
  }

  buildBow({ radius, color, stringColor, restArcDegrees, core, tips }) {
    const { gl } = this;
    const { steps, thickness, string, core: thin } = HERO_MODEL.bow;
    const reach = radius / this.hero.radius;
    const half = (restArcDegrees * DEGREES) / 2;
    const at = (share, bulge = 0) => {
      const angle = -half + share * half * 2;
      return [0, Math.sin(angle) * (reach + bulge), -Math.cos(angle) * (reach + bulge)];
    };
    const shares = Array.from({ length: steps + 1 }, (_, index) => index / steps);
    const widths = (scale, extra = 0) => shares.map((share) => scale * (0.45 + 0.75 * Math.sin(share * Math.PI)) + extra);
    const line = (scale, bulge, extra) => Shapes.tube(shares.map((share) => at(share, bulge)), widths(scale, extra));
    const parts = [
      { mesh: new Mesh(gl, line(thickness, 0)), color: Tint.linear(color) },
      { mesh: new Mesh(gl, line(thin, thickness * 0.8)), color: Tint.linear(core.color), shine: 0.9 },
      { mesh: new Mesh(gl, Shapes.tube([at(0), at(1)], string)), color: Tint.linear(stringColor), shine: 0.4 },
      { mesh: new Mesh(gl, Shapes.ball(2), { places: [...at(0.5), thickness * 2.1, 0, 1, 0, 0] }), color: Tint.linear(stringColor) },
    ];
    (tips ?? []).filter(({ shape }) => shape === 'blob' || shape === 'poly').forEach((tip) => {
      const outline = tip.shape === 'blob' ? Shapes.smoothLoop(tip.points, 3) : tip.points;
      [-1, 1].forEach((side) => {
        const end = at(side < 0 ? 0 : 1);
        const card = Shapes.card(outline.map(([x, y]) => [y * side * HERO_MODEL.bow.tip, -x * HERO_MODEL.bow.tip]), 0.02);
        const stood = [];
        for (let index = 0; index < card.length; index += 6) {
          const [x, y, z, nx, ny, nz] = card.slice(index, index + 6);
          stood.push(y + end[0], x + end[1], z + end[2], ny, nx, nz);
        }
        parts.push({ mesh: new Mesh(gl, stood), color: Tint.linear(tip.fill) });
      });
    });
    return { kind: 'bow', parts, shell: [new Mesh(gl, line(thickness, 0, HERO_MODEL.outline.thin))], hand: this.skin, reach, length: Math.sin(half) * reach };
  }

  weaponFrame(raise, guard) {
    const { kind, distance, reach } = this.weapon;
    const settings = HERO_MODEL[kind];
    const steps = [settings.flat, settings.raised, settings.guard];
    const blend = (values) => Vec.mix(Vec.mix(values[0], values[1], raise), values[2], guard);
    if (kind === 'sword') {
      const angle = settings.flat.degrees * DEGREES;
      const flat = [Math.cos(angle), 0, Math.sin(angle)];
      const hand = blend([[flat[0] * distance, HERO_MODEL.hands.right[1], flat[2] * distance], HERO_MODEL.hands.right, settings.guard.hand]);
      return { hand, frame: Frame.along(hand, blend([flat, settings.raised.along, settings.guard.along]), blend(steps.map(({ facing }) => facing))) };
    }
    const scale = 1 + (settings.grow - 1) * raise;
    const facing = Vec.unit(blend(steps.map((step) => step.facing)));
    const hand = blend([[0, 1, -reach], settings.raised.hand, settings.guard.hand]);
    const frame = Frame.along(Vec.add(hand, facing, reach * scale), blend(steps.map(({ along }) => along)), facing);
    for (let index = 0; index < 12; index++) if (index % 4 !== 3) frame[index] *= scale;
    return { hand, frame };
  }

  frameFor({ at, scale = 1, yaw = 0, pitch = 0, roll = 0, rise = 1, facing = null }) {
    const size = this.size * scale;
    const stand = facing ? HeroModel.aimed(at, facing, size) : Frame.turned({ at, yaw, pitch, roll, scale: size, pivot: [0, size, 0] });
    return Frame.join(stand, Frame.of({ y: [0, Math.max(HERO_MODEL.leastRise, rise), 0] }));
  }

  ready(pose) {
    const { rise = 1, guard = 0, time = 0, wind = 0 } = pose;
    this.cape?.update(time, wind);
    const model = this.frameFor(pose);
    const { hand, frame } = this.weaponFrame(rise, guard);
    const spot = (at, radius, thick = 1) => Frame.of({ at, x: [radius, 0, 0], y: [0, radius * thick, 0], z: [0, 0, radius] });
    const pieces = [{ mesh: this.ball, frame: spot([0, HERO_MODEL.center, 0], 1), color: this.skin, skin: true, bold: true }];
    const { pad, wing, hands } = HERO_MODEL;
    if (this.weapon.kind === 'sword') {
      const free = Vec.mix(Vec.mix([-0.82, hands.left[1], -0.45], hands.left, rise), [-0.5, 0.98, -1], guard);
      pieces.push({ mesh: this.ball, frame: spot(hand, hands.radius), color: this.weapon.hand, bold: true });
      if (rise > 0.25) pieces.push({ mesh: this.ball, frame: spot(free, hands.radius * Math.min(1, rise * 1.4)), color: this.weapon.hand, bold: true });
    } else if (rise > 0.25) {
      pieces.push({ mesh: this.ball, frame: spot(Vec.add(hand, [0, 0, 0.12]), hands.radius * rise), color: this.weapon.hand, bold: true });
      pieces.push({ mesh: this.ball, frame: spot(Vec.mix(hands.right, [0.5, 1.02, -0.92], guard), hands.radius * rise), color: this.weapon.hand, bold: true });
    }
    this.pads.forEach(({ x, y, r, fill }) => [-1, 1].forEach((side) => {
      const gem = r < pad.gem;
      pieces.push({ mesh: this.ball, frame: spot([y * side, gem ? pad.y + 0.3 : pad.y, -x], r, pad.thick), color: Tint.linear(fill), bold: !gem, shine: gem ? 0.25 : 0 });
    }));
    this.wings.forEach(({ root, color, left, right }) => [[1, right], [-1, left]].forEach(([side, mesh]) => {
      const beat = Math.sin(time * wing.flapRate) * wing.flap;
      const turned = Frame.turned({ at: [root[0] * side, wing.y, root[1]], roll: side * (wing.lift * rise + beat), yaw: side * wing.sweep * rise, pitch: wing.hang * rise, scale: 1 + (wing.grow - 1) * rise });
      pieces.push({ mesh, frame: turned, color, shine: 0.05, wing: true });
    }));
    this.weapon.parts.forEach(({ mesh, color, other, shine }) => pieces.push({ mesh, frame, color, other, shine }));
    this.model = model;
    this.weaponSpot = Frame.join(model, frame);
    this.pieces = pieces.map((piece) => ({ ...piece, frame: Frame.join(model, piece.frame) }));
    this.shell = this.weapon.shell.map((mesh) => ({ mesh, frame: this.weaponSpot }));
    return this;
  }

  tip(share = 1) {
    const { blade, kind, length } = this.weapon;
    return Frame.carry(this.weaponSpot, kind === 'sword' ? [0, blade[0] + (blade[1] - blade[0]) * share, 0] : [0, length * (share * 2 - 1), 0]);
  }

  heart() {
    return Frame.carry(this.model, [0, HERO_MODEL.center, 0]);
  }

  render(program, light) {
    const { gl, cape, look, outline } = this;
    const { grow, thin } = HERO_MODEL.outline;
    program.use({ ...light, uCel: 1, uSkin: 0, uSplitAt: -9, uFlat: 1, uShine: [0, 0, 0], uBase: outline, uGrow: 0 });
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.FRONT);
    this.pieces.filter(({ bold }) => bold).forEach(({ mesh, frame }) => {
      const size = Math.hypot(frame[0], frame[1], frame[2]);
      program.set({ uModel: frame, uGrow: (grow * this.size) / size });
      mesh.draw();
    });
    program.set({ uGrow: 0 });
    this.shell.forEach(({ mesh, frame }) => {
      program.set({ uModel: frame });
      mesh.draw();
    });
    program.set({ uGrow: thin });
    this.pieces.filter(({ wing }) => wing).forEach(({ mesh, frame }) => {
      program.set({ uModel: frame });
      mesh.draw();
    });
    gl.disable(gl.CULL_FACE);
    program.set({ uFlat: light.uFlat ?? 0, uGrow: 0 });
    if (cape) {
      program.set({ uModel: this.model, uBase: Tint.linear(look.cape.color), uShine: [0, 0, 0], uKeyColor: Tint.scale(light.uKeyColor, HERO_MODEL.cape.lining) });
      cape.cloth.draw();
      program.set({ uBase: Tint.linear(look.cape.trim), uShine: Tint.scale(Tint.linear(look.cape.trim), 0.04) });
      cape.hem.draw();
      program.set({ uKeyColor: light.uKeyColor });
    }
    this.pieces.forEach(({ mesh, frame, color, other, shine = 0, skin }) => {
      program.set({ uModel: frame, uBase: color, uBaseB: other ?? color, uSplitAt: other ? 0 : -9, uSkin: skin ? 1 : 0, uShine: Tint.scale(color, shine * (light.uFlat ? 1 - light.uFlat : 1)) });
      mesh.draw();
    });
  }
}
