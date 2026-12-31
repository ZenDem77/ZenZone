import { DAGGER_DRESS, DAGGER_HEAD } from '../../../../data/dagger/model.js';
import { Tint } from '../../Tint.js';
import { Frame } from '../gl/Frame.js';
import { Turn } from '../gl/Turn.js';
import { Vec } from '../gl/Vec.js';
import { DaggerHair } from './DaggerHair.js';
import { KatanaDress } from './KatanaDress.js';
import { Shapes } from './Shapes.js';

const TAU = Math.PI * 2;
const { sleeve: SLEEVE, strap: STRAP, collar: COLLAR, pad: PAD, wrap: WRAP, scarf: SCARF } = DAGGER_DRESS;
const { eyes: EYES, tongue: TONGUE, light: LIGHT } = DAGGER_HEAD;
const STILL = Frame.of();
const HEART = [0, 1, 0];
const FAR = 0.02;

export class DaggerDress extends KatanaDress {
  constructor(shelf, hero) {
    const { dagger } = hero.puppet;
    super(shelf, hero, DaggerDress.figure(dagger), SLEEVE);
    const { body, scarf, cuff, chain, shoulders, head } = dagger;
    this.outline = DAGGER_DRESS.outline[hero.puppet.body.figure.id];
    this.still = [
      this.piece(Shapes.moved(KatanaDress.band(STRAP.band), Frame.turned({ at: [0, 0, 0], roll: STRAP.roll, pitch: STRAP.pitch, pivot: HEART })), body.strap, { edged: true }),
      this.piece(this.collar(), scarf.color, { edged: true }),
    ];
    this.cloths.forEach(({ strip }) => { strip.round = SCARF.round; });
    this.pads = shoulders.map((side) => ({ side, color: Tint.linear(body.strap), trim: Tint.linear(cuff) }));
    this.rings = { mesh: shelf.mesh(DaggerDress.ring()), color: Tint.linear(chain.color) };
    this.eye = { color: Tint.linear(head.eye), ink: Tint.linear(head.mask) };
    this.burning = scarf.burn > 0 ? { mesh: shelf.mesh(DaggerHair.flame(SCARF.slim)), length: (scarf.length * scarf.burn) / hero.radius, colors: DaggerDress.embers(scarf.flames, dagger.hair) } : null;
    this.fill(DAGGER_DRESS.share);
  }

  static figure({ body, sleeve, cuff, foot, scarf, hair }) {
    const burnt = scarf.burn > 0 ? SCARF.shorter : 1;
    return {
      head: 'hair',
      hair,
      plate: null,
      halo: null,
      body: { sash: body.strap },
      sleeve: { color: sleeve.color, cuff },
      foot: { sole: foot, color: body.strap },
      cloth: [{ at: scarf.at, length: scarf.length * burnt, width: scarf.width.map((wide) => wide * 1.25), end: scarf.end, color: scarf.color, shade: scarf.shade, hang: scarf.hang, seed: scarf.seed }],
    };
  }

  collar() {
    const { rounds, steps, folds, uneven } = COLLAR;
    const turns = Array.from({ length: steps + 1 }, (_, index) => (index / steps) * TAU);
    return rounds.flatMap(({ y, radius, thick, tilt, turn }) => Shapes.tube(turns.map((angle) => [Math.cos(angle) * radius, y + Math.sin(angle + turn) * tilt, Math.sin(angle) * radius]), turns.map((angle) => thick * (1 - uneven + uneven * Math.sin(angle * folds + turn))), 10, [0, 1, 0]));
  }

  static ring() {
    const { radius, thick, sides } = WRAP;
    return Shapes.tube(Array.from({ length: sides + 1 }, (_, index) => [Math.cos((index / sides) * TAU) * radius, 0, Math.sin((index / sides) * TAU) * radius]), thick, 6, [0, 1, 0]);
  }

  static embers([outer, inner], { layers }) {
    const colors = [layers[0], outer, inner, layers.at(-1)].map((color) => Tint.linear(color));
    return { each: 3, all: new Float32Array(colors.flat()) };
  }

  makeHead(shelf, { hair }, radius) {
    this.hair = new DaggerHair(shelf, hair, radius);
    return this.hair;
  }

  fill(share) {
    this.hair.fill(share);
    return this;
  }

  wraps(hand) {
    const { mesh, color } = this.rings;
    const from = SLEEVE.shoulder;
    const middle = Vec.add(Vec.mix(from, hand, 0.5), [WRAP.out, -0.05, 0.05]);
    const spot = (t) => Vec.add(Vec.add(Vec.scale(from, (1 - t) ** 2), middle, 2 * t * (1 - t)), hand, t * t);
    mesh.place(new Float32Array(WRAP.at.flatMap((share, index) => [...spot(share), 1 - index * 0.1, ...Turn.toward(Vec.sub(spot(share + FAR), spot(share - FAR)), index)])));
    return { mesh, frame: STILL, color, edged: true };
  }

  padPieces(ball) {
    const { at: [x, y, z], size: [wide, high, long], roll, trim } = PAD;
    return this.pads.flatMap(({ side, color, trim: line }) => {
      const place = (spot, [across, tall, deep]) => Frame.join(Frame.turned({ at: [spot[0] * side, spot[1], spot[2]], roll: roll * side }), Frame.of({ x: [across, 0, 0], y: [0, tall, 0], z: [0, 0, deep] }));
      return [
        { mesh: ball, frame: place([x, y, z], [wide, high, long]), color, bold: true },
        { mesh: ball, frame: place(trim.at, trim.size), color: line },
      ];
    });
  }

  eyePieces(ball, look = 0) {
    const turned = Frame.turned({ at: [0, 0, 0], yaw: -look, pivot: HEART });
    const { at: [x, y, z], size: [wide, high, deep], roll, shine, ink } = EYES;
    return [1, -1].flatMap((side) => [
      { grow: ink, back: 0.03, color: this.eye.ink, shine: 0 },
      { grow: 1, back: 0, color: this.eye.color, shine },
    ].map(({ grow, back, ...look }) => ({ mesh: ball, frame: Frame.join(Frame.join(turned, Frame.turned({ at: [x * side, y, z + back], roll: roll * side, pitch: 0.34 })), Frame.of({ x: [wide * grow, 0, 0], y: [0, high * (grow > 1 ? 1.22 : 1), 0], z: [0, 0, deep] })), ...look })));
  }

  burn(time, wind) {
    const [{ strip }] = this.cloths;
    if (!this.burning) return [];
    const { mesh, length, colors } = this.burning;
    mesh.place(new Float32Array(SCARF.burn.flatMap(({ at, size }) => {
      const from = strip.heart(at, time, wind);
      return [...from, length * size, ...Turn.toward(Vec.sub(strip.heart(Math.min(1, at + 0.12), time, wind), strip.heart(at - 0.12, time, wind)))];
    })));
    return [{ mesh, frame: STILL, color: this.hair.color, flow: [time, TONGUE.wave * 0.8, 0.12, 0], flame: { kind: 1, colors, light: LIGHT }, edged: true }];
  }

  pieces(ball, rise, time, { hands, wind, look }) {
    this.cloths.forEach(({ strip }) => strip.update(time, wind));
    return [
      ...this.still,
      ...this.hair.pieces(time, wind),
      ...this.eyePieces(ball, look),
      ...this.sleevePieces(hands, wind, time),
      this.wraps(hands[0].at),
      ...this.footPieces(ball),
      ...this.padPieces(ball),
      ...this.cloths.flatMap(({ strip, color, shade }) => [{ mesh: strip.top, frame: STILL, color, edged: true }, { mesh: strip.low, frame: STILL, color: shade, edged: true }]),
      ...this.burn(time, wind),
    ];
  }
}
