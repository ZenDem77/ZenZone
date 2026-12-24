import { MORNING } from '../../../data/morning/script.js';
import { SOLID_MORNING } from '../../../data/morning/solid.js';
import { SeededRandom } from '../../../render/SeededRandom.js';
import { Mesh } from '../../worldEnd/solid/gl/Mesh.js';
import { Vec } from '../../worldEnd/solid/gl/Vec.js';
import { Highlands } from '../Highlands.js';
import { MorningPlay } from '../MorningPlay.js';

const { puffs } = SOLID_MORNING;
const WHITE = [0.9, 0.93, 1];
const SMOKE = [0.42, 0.4, 0.46];

export class Puffs {
  constructor(gl, homes) {
    this.gl = gl;
    this.mesh = new Mesh(gl, [-1, -1, 1, -1, -1, 1, 1, 1], { parts: [2], mode: gl.TRIANGLE_STRIP, places: new Float32Array(12), placeParts: [4, 4, 4] });
    this.random = new SeededRandom(puffs.seed);
    this.mist = this.make(puffs.mist.count, () => ({ x: this.random.range(...puffs.mist.x), z: this.random.range(...puffs.mist.z), high: this.random.range(...puffs.mist.high), size: this.random.range(...puffs.mist.size) }));
    this.drifts = this.make(puffs.drift.count, () => ({ x: this.random.next(), z: this.random.next(), speed: this.random.range(...puffs.drift.speed), size: this.random.range(...puffs.drift.size), high: this.random.range(...puffs.drift.high) }));
    this.chimneys = homes.filter((_, index) => index % Math.ceil(homes.length / puffs.chimney.homes) === 0);
    this.steps = MorningPlay.steps();
    this.list = [];
  }

  make(count, build) {
    return Array.from({ length: count }, () => ({ seed: this.random.range(0, 9), ...build() }));
  }

  add(at, size, color, strength, seed, stretch = 1, turn = 0) {
    if (strength > 0.002) this.list.push({ at, size, color, strength, seed, stretch, turn });
  }

  gather(time, { light, open, hero }) {
    this.list = [];
    this.layMist(time, light);
    this.blow(time);
    this.kick(time);
    if (time < puffs.breath.until && hero.shown) this.breathe(time);
    if (light > 0) this.smoke(time, light);
    if (open > 0) this.seep(time, open);
  }

  layMist(time, light) {
    const { night, day, drift } = puffs.mist;
    this.mist.forEach(({ x, z, high, size, seed }, index) => {
      const across = x + time * drift * (0.6 + (index % 5) * 0.2);
      this.add([across, Highlands.height(across, z) + high, z], size, WHITE, night + (day - night) * light, seed, 1.9);
    });
  }

  blow(time) {
    const { area, center, strength } = puffs.drift;
    this.drifts.forEach(({ x, z, speed, size, high, seed }) => {
      const run = (x + (time * speed) / area[0]) % 1;
      const at = [center[0] + (run - 0.5) * area[0], 0, center[1] + (z - 0.5) * area[1] + Math.sin(run * 9 + seed) * 0.6];
      this.add([at[0], Highlands.height(at[0], at[2]) + high, at[2]], size, WHITE, strength * Math.sin(run * Math.PI), seed, 2.6, 0.04);
    });
  }

  kick(time) {
    const { life, count, size: [small, big], strength, spread } = puffs.step;
    this.steps.forEach(({ time: landed, at }, index) => {
      const age = (time - landed) / life;
      if (age < 0 || age > 1) return;
      const open = 1 - (1 - age) ** 2;
      for (let puff = 0; puff < count; puff++) {
        const turn = puff * 2.4 + index;
        const spot = Vec.add(at, [Math.cos(turn) * spread * open, 0.06 + 0.32 * open - 0.16 * age * age, Math.sin(turn) * spread * open]);
        this.add(spot, small + (big - small) * open, WHITE, strength * (1 - age) ** 1.6, index + puff * 1.7);
      }
    });
  }

  breathe(time) {
    const { every, first, life, count, size: [small, big], strength } = puffs.breath;
    const last = Math.floor((time - first) / every);
    [last - 1, last].filter((index) => index >= 0).forEach((index) => {
      const from = first + index * every;
      const { at, yaw } = MorningPlay.hero(from);
      const ahead = [-Math.sin(yaw), 0, -Math.cos(yaw)];
      for (let puff = 0; puff < count; puff++) {
        const age = (time - from - puff * 0.09) / life;
        if (age <= 0 || age >= 1) continue;
        const out = 1 - (1 - age) ** 2.4;
        const spot = Vec.add(Vec.add(at, [0, 1.15 + out * 0.5, 0]), ahead, 1.05 + out * 0.9);
        this.add(Vec.add(spot, [Math.sin(puff * 2.1) * 0.14 * out, Math.cos(puff * 1.7) * 0.08, 0]), small + (big - small) * out, WHITE, strength * Math.min(1, age * 7) * (1 - age) ** 1.4, index + puff);
      }
    });
  }

  column(time, base, { count, life, rise, size: [small, big], strength, wind: [windX, windZ] }, seed, scale = 1) {
    for (let puff = 0; puff < count; puff++) {
      const age = (time / life + puff / count + seed * 0.13) % 1;
      const lean = age ** 1.7 * scale;
      const sway = Math.sin(age * 7 + seed + time * 0.3) * 0.12 * age * rise * 0.3;
      this.add(Vec.add(base, [windX * lean + sway, rise * scale * age ** 0.85, windZ * lean]), (small + (big - small) * age) * scale, SMOKE, strength * Math.min(1, age * 6) * (1 - age) ** 1.3, seed + puff * 0.7);
    }
  }

  smoke(time, light) {
    const [x, y, z] = Highlands.ground(...MORNING.fire.at);
    this.column(time, [x, y + 1.5, z], { ...puffs.smoke, strength: puffs.smoke.strength * light }, 1);
    this.chimneys.forEach(({ at, size, turn }, index) => {
      const [aside, back] = [0.33 * size, -0.23 * size];
      const top = [at[0] + Math.cos(turn) * aside - Math.sin(turn) * back, at[1] + size * 1.72, at[2] + Math.sin(turn) * aside + Math.cos(turn) * back];
      this.column(time, top, { ...puffs.chimney, strength: puffs.chimney.strength * light }, 2 + index, size / 4.2);
    });
  }

  seep(time, open) {
    const { count, life, size: [small, big], strength } = puffs.gate;
    const [wide] = MORNING.door.reach;
    for (let puff = 0; puff < count; puff++) {
      const age = (time / life + puff / count) % 1;
      const side = Math.sin(puff * 5.3);
      const at = [side * wide * open * (0.8 + age * 0.9), 0.15 + 0.35 * Math.abs(Math.cos(puff * 3.1)) * (1 + age), -0.2 - age * 4.2];
      this.add(at, small + (big - small) * age, [0.62, 0.45, 1], strength * open * Math.sin(age * Math.PI) ** 1.3, puff * 0.9, 1.7);
    }
  }

  render(canvas, program, eye, settings) {
    const { gl } = this;
    const near = this.list.map((puff) => ({ ...puff, away: Vec.dot(Vec.sub(puff.at, eye.at), eye.forward) })).filter(({ away, size }) => away > -size).sort((a, b) => b.away - a.away);
    if (!near.length) return;
    this.mesh.place(new Float32Array(near.flatMap(({ at, size, color, strength, seed, stretch, turn }) => [...at, size, ...color, strength, seed, stretch, turn, 0])));
    canvas.into(canvas.blended);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    program.use({ ...settings, ...eye.uniforms, uMatrix: eye.matrix });
    this.mesh.draw();
    gl.disable(gl.BLEND);
  }

  free() {
    this.mesh.free();
  }
}
