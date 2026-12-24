import { LAND } from '../../../data/morning/land.js';
import { MORNING } from '../../../data/morning/script.js';
import { SOLID_MORNING } from '../../../data/morning/solid.js';
import { SeededRandom } from '../../../render/SeededRandom.js';
import { Frame } from '../../worldEnd/solid/gl/Frame.js';
import { MeshShelf } from '../../worldEnd/solid/gl/MeshShelf.js';
import { Shapes } from '../../worldEnd/solid/shapes/Shapes.js';
import { Highlands } from '../Highlands.js';
import { Clay, TRAIT } from './Clay.js';
import { GateShape } from './GateShape.js';
import { HomeShape } from './HomeShape.js';
import { PineShape } from './PineShape.js';

const { scenery, fire } = SOLID_MORNING;
const STILL = Frame.of();

export class Scenery {
  constructor(gl) {
    this.shelf = new MeshShelf(gl);
    this.things = [];
  }

  static places(spots) {
    return new Float32Array(spots.flatMap(({ at, size, turn }) => [...at, size, 0, 1, 0, -turn]));
  }

  add(data, spots = [{ at: [0, 0, 0], size: 1, turn: 0 }], shades = ['near', 'far']) {
    this.things.push({ mesh: this.shelf.mesh(data, { parts: [3, 3, 4], places: Scenery.places(spots), firstPlace: 3 }), shades });
  }

  plant() {
    const { pines, seed } = scenery;
    const spots = [...Highlands.trees(), ...this.moreTrees()];
    const close = spots.filter(({ at }) => Math.hypot(at[0], at[2]) < pines.near);
    const away = spots.filter(({ at }) => Math.hypot(at[0], at[2]) >= pines.near);
    [0, 1].forEach((kind) => this.add(PineShape.build({ tiers: pines.tiers, points: pines.points, seed: seed + kind }), close.filter((_, index) => index % 2 === kind)));
    this.add(PineShape.build({ tiers: pines.simple, points: pines.simplePoints, seed: seed + 2, under: false }), away, ['far']);
  }

  moreTrees() {
    const { count, near, far, wide, size } = scenery.more;
    const random = new SeededRandom(scenery.seed);
    const spots = [];
    for (let tries = 0; tries < count * 6 && spots.length < count; tries++) {
      const away = near + (far - near) * random.next() ** 0.9;
      const x = random.range(-wide, wide) * away;
      const grove = Highlands.noise(x * 0.021 + 40, away * 0.021);
      const high = random.range(...size);
      const turn = random.range(0, 3);
      const settled = LAND.towns.some(({ at, spread }) => Math.hypot(x - at[0], -away - at[1]) < spread + 5);
      if (grove < 0.52 || settled || Highlands.water(x, -away) > 0 || Highlands.kind(x, -away).sand > 0.25) continue;
      spots.push({ at: Highlands.ground(x, -away), size: high, turn });
    }
    return spots;
  }

  settle() {
    const towns = Highlands.towns();
    this.homes = towns;
    [...new Set(towns.map(({ roof }) => roof))].forEach((roof) => this.add(HomeShape.build(roof), towns.filter((home) => home.roof === roof)));
    this.windows = towns.map(({ at, size, turn }) => ({ size, at: [1, -1].map((side) => [at[0] + Math.sin(turn) * size * 0.56 * side, at[1] + size * 0.47, at[2] + Math.cos(turn) * size * 0.56 * side]) }));
    this.add(GateShape.build());
  }

  dress() {
    const random = new SeededRandom(scenery.seed + 9);
    const { rocks, reeds } = scenery;
    const rock = () => Clay.paint(Clay.boulder(2, random, { square: 2.8, rough: 0.2 }), Clay.color('rock'), TRAIT.stone);
    [0, 1].forEach(() => this.add(rock(), this.scatter(random, { ...rocks, count: rocks.count / 2 }, 5.2, 0.35), ['near']));
    this.add(Scenery.reed(random), this.scatter(random, reeds, 3), []);
    this.add(this.hearth(random), undefined, ['near']);
    this.hand = this.shelf.mesh(Clay.paint(Shapes.ball(2), Clay.color('hand')), { parts: [3, 3, 4], firstPlace: 3 });
  }

  scatter(random, { count, near, far, size }, clear, sunk = 0) {
    const spots = [];
    const [fireX, fireZ] = MORNING.fire.at;
    while (spots.length < count) {
      const away = near + (far - near) * random.next() ** 1.2;
      const x = random.range(-1, 1) * (6 + away * 0.8);
      const spot = { at: Highlands.ground(x, -away), size: random.range(...size), turn: random.range(0, 6) };
      spot.at[1] -= spot.size * sunk;
      const open = Math.abs(x - Highlands.path(-away) - MORNING.prints.second.aside / 2) > clear;
      if (open && Math.hypot(x - fireX, -away - fireZ) > 5.5) spots.push(spot);
    }
    return spots;
  }

  static reed(random) {
    const color = Clay.color('reed');
    return Array.from({ length: 7 }, () => {
      const [turn, lean, tall] = [random.range(0, 6.28), random.range(0.12, 0.55), random.range(0.6, 1.15)];
      const [x, z] = [Math.cos(turn), Math.sin(turn)];
      const bend = [[0, -0.1, 0], [x * lean * 0.3, tall * 0.55, z * lean * 0.3], [x * lean, tall, z * lean]];
      return Clay.paint(Shapes.tube(bend, [0.017, 0.013, 0.002], 4, [0.1, 0, 1]), color, TRAIT.leaf);
    }).flat();
  }

  hearth(random) {
    const [x, y, z] = Highlands.ground(...MORNING.fire.at);
    const stones = Array.from({ length: fire.stones }, (_, index) => {
      const angle = (index / fire.stones) * Math.PI * 2;
      const size = random.range(0.2, 0.29);
      return Clay.paint(Shapes.moved(Clay.boulder(2, random, { square: 3, rough: 0.14 }), Frame.of({ at: [x + Math.cos(angle) * 1.12, y + size * 0.4, z + Math.sin(angle) * 1.12], scale: size })), Clay.color('ash'), TRAIT.stone);
    });
    const logs = Array.from({ length: 5 }, (_, index) => {
      const turn = (index / 5) * Math.PI * 2 + 0.3;
      const [across, along] = [Math.cos(turn), Math.sin(turn)];
      return Clay.paint(Shapes.rod([[x + across * 0.86, y + 0.08, z + along * 0.86], [x - across * 0.08, y + 0.72, z - along * 0.08]], 0.105, [0, 1, 0]), Clay.color('log'), TRAIT.wood);
    });
    return [...stones, ...logs].flat();
  }

  draw(program, settings, layer = null) {
    program.use({ ...settings, uModel: STILL });
    this.things.filter(({ shades }) => !layer || shades.includes(layer)).forEach(({ mesh }) => mesh.draw());
  }

  wave(program, at, size) {
    program.set({ uModel: Frame.of({ at, scale: size }) });
    this.hand.draw();
  }

  free() {
    this.shelf.free();
  }
}
