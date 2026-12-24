import { MORNING } from '../../../data/morning/script.js';
import { SOLID_MORNING } from '../../../data/morning/solid.js';
import { SeededRandom } from '../../../render/SeededRandom.js';
import { Vec } from '../../worldEnd/solid/gl/Vec.js';
import { Streaks } from '../../worldEnd/solid/shapes/Streaks.js';
import { Highlands } from '../Highlands.js';
import { MorningPlay } from '../MorningPlay.js';

const { flakes, fire, wisp, windows: panes, door } = SOLID_MORNING;
const TRAIL = 16;

export class Sparks {
  constructor(gl) {
    const random = new SeededRandom(flakes.seed);
    this.streaks = new Streaks(gl);
    this.flakes = Array.from({ length: flakes.count }, () => ({ spot: flakes.area.map((size) => random.next() * size), speed: random.range(...flakes.speed), size: random.range(...flakes.size), phase: random.range(0, 6) }));
  }

  dot(at, size, color, soft = 1) {
    this.streaks.add(at, Vec.add(at, [0, 0.01, 0]), size, color, soft);
  }

  render(canvas, program, eye, { time, day, actors, hero, light, windows }) {
    const { streaks } = this;
    streaks.begin();
    if (actors.hero.shown) hero.glow(streaks);
    if (actors.snow.shown) this.trail(time, day, actors.snow);
    this.snowfall(time, eye, day, light.uniforms);
    if (day > 0) this.embers(time, Math.min(1, day * 3));
    this.gateDust(time);
    windows.forEach(({ at, size }) => at.forEach((spot) => this.dot(spot, panes.glow * size, Vec.scale(panes.color, 0.32 * (1 - day * 0.88)), 0.9)));
    streaks.render(canvas, program, eye);
  }

  trail(time, day, { at, glow }) {
    this.dot(at, 1.7, Vec.scale(wisp.bloom, (0.17 - day * 0.12) * (1 + glow)));
    for (let step = 1; step < TRAIL; step++) {
      const age = step / TRAIL;
      const past = MorningPlay.companion(time - step * 0.055);
      if (!past.shown) return;
      const spread = 0.09 + age * 0.26;
      const beat = Math.floor(time * 18) - step;
      const spot = Vec.add(past.at, [Math.sin(beat * 2.4) * spread, -0.18 - age * age * 0.55 + Math.cos(beat * 3.1) * spread * 0.6, Math.cos(beat * 1.7) * spread]);
      this.dot(spot, 0.05 * (1 - age * 0.6), Vec.scale(wisp.light, 1.1 * (1 - age) ** 1.5 * (1 - day * 0.55)), 0.7);
    }
  }

  snowfall(time, eye, day, { uSunColor, uSun, uDoor, uDoorLight, uWisp, uWispLight }) {
    const { area, night, day: bright, least } = flakes;
    const corner = Vec.sub(eye.at, Vec.scale(area, 0.5));
    const wrap = (value, size) => ((value % size) + size) % size;
    const base = night + (bright - night) * day;
    this.flakes.forEach(({ spot, speed, size, phase }) => {
      const drift = [spot[0] + Math.sin(time * 0.7 + phase) * 0.5 + time * 0.25, spot[1] - time * speed, spot[2] + Math.cos(time * 0.5 + phase * 2) * 0.35];
      const place = drift.map((value, axis) => corner[axis] + wrap(value - corner[axis], area[axis]));
      const away = Vec.sub(place, eye.at);
      const far = Vec.length(away);
      if (far < least) return;
      const toward = Math.max(0, Vec.dot(away, uSun) / far) ** 6;
      const lamp = (at, power) => power / (Vec.length(Vec.sub(place, at)) ** 2 + 2);
      const [fromDoor, fromWisp] = [lamp([uDoor[0], uDoor[1], 0], uDoor[3]) * 0.22, lamp(uWisp, uWisp[3]) * 0.5];
      const color = [0, 1, 2].map((part) => base * [0.24, 0.26, 0.36][part] + uSunColor[part] * (0.05 + toward * 0.55) + uDoorLight[part] * fromDoor + uWispLight[part] * fromWisp);
      this.streaks.add(place, Vec.add(place, [Math.sin(time + phase) * size * 0.4, size * 0.5, 0]), size * (1 + 0.5 / far), color, 0.6);
    });
  }

  embers(time, strength) {
    const [x, y, z] = Highlands.ground(...MORNING.fire.at);
    for (let index = 0; index < fire.embers; index++) {
      const life = (time * (0.24 + (index % 7) * 0.035) + index * 0.381) % 1;
      const at = (age) => {
        const curl = age * 5 + index * 2.4;
        return [x + Math.cos(index * 2.4) * 0.35 + Math.sin(curl) * 0.45 * age + age * age * 1.1, y + 0.6 + age * (3.2 + (index % 4)), z + Math.sin(index * 2.4) * 0.35 + Math.cos(curl) * 0.4 * age];
      };
      const flick = 0.6 + 0.4 * Math.sin(time * 23 + index * 5);
      this.streaks.add(at(life), at(Math.max(0, life - 0.02)), 0.03 * (1 - life * 0.6), Vec.scale([4.2, 1.35, 0.25], (1 - life) ** 1.4 * strength * flick), 0.6);
    }
  }

  gateDust(time) {
    const open = MorningPlay.door(time);
    if (open <= 0) return;
    const { center: [x, y], reach: [wide, tall] } = MORNING.door;
    for (let index = 0; index < 44; index++) {
      const life = (time * (0.12 + (index % 5) * 0.03) + index * 0.618) % 1;
      const angle = index * 2.4 + life * 1.3;
      const reach = 1.02 + (1 - life) * 0.75;
      const at = [x + Math.cos(angle) * (wide * Math.max(open, 0.08) + 0.05) * reach, y + Math.sin(angle) * tall * reach, -0.35 - Math.sin(life * Math.PI) * (0.5 + (index % 3) * 0.6)];
      this.dot(at, 0.028 + (index % 3) * 0.01, Vec.scale(door.light, 2.6 * Math.sin(life * Math.PI) * open), 0.6);
    }
  }

  free() {
    this.streaks.mesh.free();
  }
}
