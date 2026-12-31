import { HERO_MODEL } from '../../../../data/worldEnd/heroModel.js';
import { Tint } from '../../Tint.js';
import { Frame } from '../gl/Frame.js';
import { MeshShelf } from '../gl/MeshShelf.js';
import { Vec } from '../gl/Vec.js';
import { BookModel } from './BookModel.js';
import { BowModel } from './BowModel.js';
import { CapeCloth } from './CapeCloth.js';
import { DaggerDress } from './DaggerDress.js';
import { DaggerModel } from './DaggerModel.js';
import { HeroAura } from './HeroAura.js';
import { HeroGear } from './HeroGear.js';
import { KatanaDress } from './KatanaDress.js';
import { KatanaModel } from './KatanaModel.js';
import { ReaperDress } from './ReaperDress.js';
import { ScytheModel } from './ScytheModel.js';
import { Shapes } from './Shapes.js';
import { StaffModel } from './StaffModel.js';
import { SwordModel } from './SwordModel.js';

const WEAPONS = { sword: SwordModel, bow: BowModel, staff: StaffModel, book: BookModel, katana: KatanaModel, scythe: ScytheModel, dagger: DaggerModel };
const DRESSES = { katana: KatanaDress, scythe: ReaperDress, dagger: DaggerDress };
const STILL = [0, 0, 0, 0];
const flameOf = (flame) => (flame ? { uFlame: flame.kind, uFlames: flame.colors, uFlameLight: flame.light } : { uFlame: 0 });

export class HeroModel {
  constructor(gl, hero, { shelf = new MeshShelf(gl), detail = 4 } = {}) {
    const look = hero.puppet.look?.look ?? {};
    this.gl = gl;
    this.id = hero.id;
    this.size = hero.radius / HERO_MODEL.unit;
    this.skin = Tint.linear(hero.color);
    this.shelf = shelf;
    this.ball = this.shelf.mesh(Shapes.ball(detail));
    this.cape = look.cape ? new CapeCloth(this.shelf, look.cape) : null;
    const dress = Object.keys(DRESSES).find((name) => hero.puppet[name]);
    this.gear = dress ? new DRESSES[dress](this.shelf, hero) : new HeroGear(this.shelf, look, hero.radius);
    this.outline = Tint.linear(this.gear.outline ?? HERO_MODEL.outline.color);
    this.aura = new HeroAura(this.shelf, look.aura, hero.radius);
    this.weapon = new WEAPONS[Object.keys(WEAPONS).find((name) => hero.puppet[name])](this.shelf, hero);
  }

  static aimed(at, { forward, up }, size) {
    const z = Vec.scale(Vec.unit(forward), -1);
    const x = Vec.unit(Vec.cross(up, z));
    const y = Vec.cross(z, x);
    const heart = Vec.add(at, [0, size, 0]);
    return Frame.of({ at: Vec.add(heart, y, -size), x, y, z, scale: size });
  }

  static empty(swing) {
    const { right, rest, radius, reach } = HERO_MODEL.hands;
    return [[right, 1], [rest, -1]].map(([at, side]) => ({ at: Vec.add(at, [0, 0, swing * side * reach]), radius }));
  }

  free() {
    this.shelf.free();
  }

  frameFor({ at, scale = 1, yaw = 0, pitch = 0, roll = 0, facing = null }, rise) {
    const size = this.size * scale;
    const stand = facing ? HeroModel.aimed(at, facing, size) : Frame.turned({ at, yaw, pitch, roll, scale: size, pivot: [0, size, 0] });
    return Frame.join(stand, Frame.of({ y: [0, Math.max(HERO_MODEL.leastRise, rise), 0] }));
  }

  ready({ rise = 1, guard = 0, time = 0, wind = 0, side = 1, armed = true, swing = 0, grip = null, ring = 0, halo = 1, look = 0, ...pose }) {
    const { weapon } = this;
    const { hand, frame } = weapon.hold(rise, guard, side, grip, { time, ring });
    const hands = armed ? weapon.hands(hand, rise, guard, grip) : HeroModel.empty(swing);
    const ball = (at, scale, color) => ({ mesh: this.ball, frame: Frame.of({ at, scale }), color, bold: true });
    const pieces = [
      { ...ball([0, HERO_MODEL.center, 0], 1, this.skin), skin: true },
      ...hands.filter(({ radius }) => radius > HERO_MODEL.hands.least).map(({ at, radius }) => ball(at, radius, weapon.hand)),
      ...this.gear.pieces(this.ball, rise, time, { hands, wind, halo, look }),
      ...this.aura.pieces(rise, time),
      ...(armed ? weapon.parts : []).filter(({ string }) => !(string && grip?.drawn)).map((part) => ({ ...part, frame: part.frame ?? (part.place ? Frame.join(frame, part.place) : frame) })),
    ];
    this.cape?.update(time, wind);
    this.armed = armed;
    this.pose = { rise, time };
    this.held = frame;
    this.model = this.frameFor(pose, rise);
    this.pieces = pieces.map((piece) => ({ ...piece, frame: Frame.join(this.model, piece.frame) }));
    this.shell = Frame.join(this.model, frame);
    return this;
  }

  glow(streaks) {
    this.aura.glow(streaks, this.model, this.pose);
  }

  render(program, light) {
    this.renderOutline(program, light);
    this.cape?.render(program, this.model, light);
    this.pieces.forEach(({ mesh, frame, color, other, shine = 0, skin, steel, flow = STILL, flame }) => {
      program.set({ ...flameOf(flame), uFlow: flow, uModel: frame, uBase: color, uBaseB: other ?? color, uSplitAt: other ? 0 : -9, uSkin: skin ? 1 : 0, uSteel: steel ? 1 : 0, uShine: Tint.scale(color, shine * (1 - (light.uFlat ?? 0))) });
      mesh.draw();
    });
    program.set({ uFlame: 0, uFlow: STILL });
  }

  cast(program) {
    program.set({ uModel: this.model, uGrow: 0 });
    this.cape?.cloth.draw();
    this.pieces.forEach(({ mesh, frame, flow = STILL }) => {
      program.set({ uModel: frame, uFlow: flow });
      mesh.draw();
    });
    program.set({ uFlow: STILL });
  }

  renderOutline(program, light) {
    const { gl, outline, pieces, shell, weapon } = this;
    const { grow, thin, flat } = HERO_MODEL.outline;
    const extra = flat * (light.uFlat ?? 0);
    program.use({ ...light, uCel: 1, uSkin: 0, uFlame: 0, uSplitAt: -9, uFlat: 1, uShine: [0, 0, 0], uBase: outline });
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.FRONT);
    program.set({ uModel: shell, uGrow: thin * extra });
    if (this.armed) weapon.shell.forEach((mesh) => mesh.draw());
    pieces.filter(({ bold, edged }) => bold || edged).forEach(({ mesh, frame, bold, flow = STILL }) => {
      const size = Math.hypot(frame[0], frame[1], frame[2]);
      program.set({ uModel: frame, uFlow: flow, uGrow: (bold ? (grow * this.size) / size : thin) * (1 + extra) });
      mesh.draw();
    });
    gl.disable(gl.CULL_FACE);
    program.set({ uFlat: light.uFlat ?? 0, uGrow: 0 });
  }
}
