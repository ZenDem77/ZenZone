import { LAND } from '../../data/morning/land.js';
import { MORNING } from '../../data/morning/script.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { Track } from '../worldEnd/Track.js';

const random = new SeededRandom(LAND.seed);
const LATTICE = Float32Array.from({ length: LAND.noise ** 2 }, () => random.next());

export class Highlands {
  static noise(x, z) {
    const size = LAND.noise;
    const [column, row] = [Math.floor(x), Math.floor(z)];
    const soft = (t) => t * t * (3 - 2 * t);
    const [across, along] = [soft(x - column), soft(z - row)];
    const at = (dx, dz) => LATTICE[(((row + dz) % size) + size) % size * size + (((column + dx) % size) + size) % size];
    const top = at(0, 0) + (at(1, 0) - at(0, 0)) * across;
    const low = at(0, 1) + (at(1, 1) - at(0, 1)) * across;
    return top + (low - top) * along;
  }

  static rough(x, z) {
    return Highlands.noise(x, z) * 0.6 + Highlands.noise(x * 2.1 + 9, z * 2.1 + 4) * 0.28 + Highlands.noise(x * 4.3 + 21, z * 4.3 + 17) * 0.12;
  }

  static path(z) {
    const { start, length, across } = MORNING.path;
    return across * Track.smooth(-z, start, start + length);
  }

  static river(z) {
    const { sway, across } = LAND.river;
    return across + sway.reduce((sum, [wide, rate, phase]) => sum + wide * Math.sin(-z * rate + phase), 0);
  }

  static water(x, z) {
    const { from, to, width: [least, more] } = LAND.river;
    if (-z < from || -z > to) return 0;
    const half = (least + more * -z) * Track.smooth(-z, from, from + 25);
    return 1 - Track.smooth(Math.abs(x - Highlands.river(z)), half, half * 2.6 + 0.1);
  }

  static height(x, z) {
    const { slopes, rolls, bumps, peaks, behind, river } = LAND;
    const ahead = -z;
    const far = Math.hypot(x, z);
    const fall = slopes.reduce((sum, { from, to, drop }) => sum - drop * Track.smooth(ahead, from, to), 0);
    if (z > 0) {
      const rise = Track.smooth(z + Math.abs(x) * 0.35, behind.from, behind.to);
      return rise * (behind.high + behind.rough * (Highlands.rough(x / behind.wide, z / behind.wide) - 0.5));
    }
    const small = bumps.high * Track.smooth(far, bumps.from, bumps.to) * (Highlands.noise(x / bumps.wide + 5, z / bumps.wide) - 0.5);
    const hills = rolls.high * Track.smooth(ahead, rolls.from, rolls.to) * (Highlands.rough(x / rolls.wide, z / rolls.wide + 3) - 0.45);
    const high = peaks.high * Track.smooth(far, peaks.from, peaks.to) * Highlands.rough(x / peaks.wide + 11, z / peaks.wide) ** 1.6;
    return fall + small + hills * (1 - 0.85 * Highlands.water(x, z)) + high - river.deep * Highlands.water(x, z) * Track.smooth(ahead, river.from, river.from + 40);
  }

  static ground(x, z) {
    return [x, Highlands.height(x, z), z];
  }

  static kind(x, z) {
    const { snow, desert } = LAND;
    const share = x / Math.max(1, Math.hypot(x, z));
    const near = 1 - Track.smooth(Math.hypot(x, z), ...snow.near);
    const cold = Track.smooth(share, ...snow.side);
    const warm = Track.smooth(-share, ...desert) * (1 - near);
    return { snow: Math.max(near, cold), sand: warm };
  }

  static towns() {
    const spread = new SeededRandom(LAND.seed + 1);
    return LAND.towns.flatMap(({ at: [x, z], homes, spread: wide, size, roof }) => Array.from({ length: homes }, (_, index) => {
      const turn = index * 2.4;
      const far = wide * Math.sqrt((index + 0.6) / homes);
      return { at: Highlands.ground(x + Math.cos(turn) * far, z + Math.sin(turn) * far), size: spread.range(...size), turn: spread.range(0, 3), roof };
    }));
  }

  static trees() {
    const { count, near, far, wide, size, clear } = LAND.trees;
    const spread = new SeededRandom(LAND.seed + 2);
    const spots = [];
    while (spots.length < count) {
      const away = near + (far - near) * spread.next() ** 1.3;
      const x = spread.range(-wide, wide) * away;
      const z = -away;
      const tall = spread.range(...size);
      const open = Math.abs(x - Highlands.path(z)) < clear + away * 0.05 || Highlands.water(x, z) > 0 || Highlands.kind(x, z).sand > 0.3;
      const settled = LAND.towns.some(({ at, spread: reach }) => Math.hypot(x - at[0], z - at[1]) < reach + 3);
      if (!open && !settled) spots.push({ at: Highlands.ground(x, z), size: tall, turn: spread.range(0, 3) });
    }
    const { behind } = LAND.trees;
    for (let index = 0; index < behind.count; index++) {
      const z = behind.near + (behind.far - behind.near) * spread.next() ** 1.4;
      const x = (index % 2 ? 1 : -1) * (6 + spread.next() * z * behind.wide);
      spots.push({ at: Highlands.ground(x, z), size: spread.range(...size), turn: spread.range(0, 3) });
    }
    return spots;
  }
}
