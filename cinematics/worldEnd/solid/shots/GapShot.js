import { SeededRandom } from '../../../../render/SeededRandom.js';
import { GAP_SHOT } from '../../../../data/worldEnd/gapShot.js';
import { LENS } from '../../../../data/worldEnd/lens.js';
import { Jolt } from '../../Jolt.js';
import { Track } from '../../Track.js';
import { Vec } from '../gl/Vec.js';
import { Stage } from '../Stage.js';
import { Bolts } from '../shapes/Bolts.js';

const TAU = Math.PI * 2;
const FAR = 1000;

export class GapShot {
  constructor(stage) {
    this.stage = stage;
    const random = new SeededRandom(GAP_SHOT.seed);
    this.stones = [...this.scatter(random), ...this.fillCorridor(random)];
    this.dust = this.scatterDust(random);
    this.clouds = this.scatterClouds(random);
  }

  static room(y, z) {
    const { radius } = GAP_SHOT;
    const far = y * y + z * z;
    return far < radius * radius ? radius - Math.sqrt(radius * radius - far) : radius;
  }

  static way(random) {
    return [random.range(-1, 1), random.range(-1, 1), random.range(-1, 1)];
  }

  scatter(random) {
    const { count, deep, high, size, big, clear } = GAP_SHOT.rocks;
    const { at } = GAP_SHOT.hero;
    const stones = [];
    while (stones.length < count) {
      const z = random.range(...deep);
      const y = random.range(-high, high) * (z > 60 ? 0.8 : 1);
      const share = random.range(-1, 1);
      const room = GapShot.room(y, z);
      if (Math.hypot(share * (room + 2.4), y - at[1], z - at[2]) < clear) continue;
      stones.push({ share, y, z, room, size: Math.min(random.range(...size) * (random.next() < big ? 3.2 : 1) * (z > 95 ? 0.4 : 1), room * 0.5 + 0.3), axis: GapShot.way(random), phase: random.range(0, TAU), spin: random.range(-0.8, 0.8), rise: random.range(0.4, 2.4) });
    }
    return stones;
  }

  fillCorridor(random) {
    const { count, from, to, wide, size } = GAP_SHOT.rocks.corridor;
    return Array.from({ length: count }, () => {
      const share = random.next();
      const angle = random.range(0, TAU);
      const reach = 6 + wide * random.next() ** 1.4;
      return { fixed: Math.cos(angle) * reach, y: 20 + share * 26 + Math.sin(angle) * reach * 0.7, z: from + share * (to - from), size: random.range(...size), axis: GapShot.way(random), phase: random.range(0, TAU), spin: random.range(-1, 1), rise: random.range(0.4, 2) };
    });
  }

  scatterDust(random) {
    const { count, reach, deep, size, rate, colors } = GAP_SHOT.dust;
    return Array.from({ length: count }, (_, index) => {
      const side = index % 2 ? 1 : -1;
      return { side, y: random.range(-reach, reach), z: random.range(...deep), size: random.range(...size), rate: random.range(...rate), phase: random.next(), color: random.next() < 0.3 ? colors[2] : colors[side < 0 ? 0 : 1], drift: random.range(-0.5, 0.5) };
    });
  }

  scatterClouds(random) {
    const { count, reach, deep, size, rate } = GAP_SHOT.clouds;
    return Array.from({ length: count }, (_, index) => ({ side: index % 2 ? 1 : -1, y: random.range(-reach, reach), z: random.range(...deep), size: random.range(...size), rate: random.range(...rate), phase: random.next(), seed: random.range(0, 40), turn: random.range(0, TAU), drift: random.range(-1, 1) }));
  }

  local(time) {
    const { from, rate } = GAP_SHOT.slow;
    return time < from ? time : from + (time - from) * rate;
  }

  eye(time) {
    const { eye } = GAP_SHOT;
    const shake = Track.at(eye.shake, time) * 0.13;
    const jolt = (rate, seed) => Jolt.at(time, rate, seed, shake);
    const at = Vec.add(Track.at(eye.at, time), [jolt(31, 1), jolt(27, 2), 0]);
    return this.stage.see({ at, look: Track.at(eye.look, time), roll: Track.at(eye.roll, time) + jolt(19, 5) * 3, fov: Track.at(eye.fov, time) });
  }

  heroSpot(time) {
    const { at, sway } = GAP_SHOT.hero;
    return Vec.add(at, [Math.sin(time * 1.3) * sway, Math.sin(time * 1.9) * sway, 0]);
  }

  heroHeart(time) {
    return Vec.add(this.heroSpot(time), [0, 0.6, 0]);
  }

  settings(time) {
    const shot = GAP_SHOT;
    const at = (name) => Track.at(shot[name], time);
    const gap = at('gap');
    const { radius } = shot;
    return {
      gap,
      uWorldA: [-radius - gap, 0, 0, radius],
      uWorldB: [radius + gap, 0, 0, radius],
      uZenAt: shot.zen,
      uZenPower: shot.zenPower,
      uSunAt: shot.sun,
      uSunTint: shot.tint,
      uHeld: 0,
      uHeldColor: [1, 1, 1],
      uHurt: at('hurt'),
      uHot: at('hot'),
      uSeam: at('seam'),
      uLamps: at('lamps'),
      uFire: shot.fire,
      uNebula: 1,
      uZoomMap: 1,
      uBolt: at('bolt'),
      uBeams: at('beams'),
    };
  }

  strikes(time, { gap, uBolt, uHeld }) {
    if (uBolt <= 0 || uHeld) return [];
    const { bolts, strikes, seed } = GAP_SHOT;
    const { radius } = GAP_SHOT;
    const beat = this.local(time) * strikes;
    const age = beat % 1;
    const wall = (y, z) => radius + gap - Math.sqrt(Math.max(0, radius * radius - y * y - z * z));
    const ends = (random) => {
      const y = random.range(...bolts.high);
      const z = random.range(...bolts.deep);
      return [[-1, 1], [1, -1]].map(([side, tilt]) => {
        const [high, deep] = [y + tilt * random.range(...bolts.slope), z + random.range(-8, 8)];
        return [side * wall(high, deep), high, deep];
      });
    };
    const flicker = 0.62 + 0.38 * Math.sin(age * 41);
    return Array.from({ length: bolts.count }, (_, index) => ({ ...Bolts.strike(seed + Math.floor(beat) * 31 + index * 7, ends, bolts.shape), power: uBolt * (1 - age) ** 1.4 * flicker * (index ? 0.6 : 1) }));
  }

  light(settings, strikes, colors = {}) {
    const { light } = GAP_SHOT;
    const [first] = strikes;
    return {
      uKey: Vec.unit(light.toward),
      uKeyColor: light.key,
      uAmbient: light.ambient,
      uBounce: light.bounce,
      uRimColor: light.rim,
      uUnder: light.under,
      uHazeColor: [0, 0, 0],
      uHaze: 0,
      uFlat: 0,
      ...Stage.lamps({ at: [0, 0, 0], power: light.heart.power * (0.4 + settings.uHot * 4), color: light.heart.color }, { at: first?.heart ?? [0, 0, 0], power: (first?.power ?? 0) * light.flash.power, color: light.flash.color }, light.front),
      ...colors,
    };
  }

  render(time, { eye = this.eye(time), change = {}, guard = Track.smooth(time, 13.7, 14.3), lens = {}, bare = false, slab = true, alone = false } = {}) {
    const { stage } = this;
    const shot = GAP_SHOT;
    const { hero, streaks, programs, canvas } = stage;
    const inked = lens.uInk > 0;
    const local = this.local(time);
    const settings = { ...this.settings(time), ...change };
    const strikes = this.strikes(time, settings);
    const light = this.light(settings, strikes);
    const spot = this.heroSpot(time);
    hero.ready({ at: spot, scale: shot.hero.scale, time: local, wind: shot.hero.wind, guard, pitch: 0.1, ...change.pose });
    this.placeStones(local, settings.gap);
    stage.shine(light.uKey, Vec.add(spot, [0, 0.4, 0]), shot.shade, (uMatrix) => {
      if (!alone) stage.castHero(uMatrix);
      if (slab && !alone) stage.castPlates(uMatrix, stage.field.slab, { uShift: [...spot, shot.hero.scale] });
      stage.castRocks(uMatrix);
    });
    stage.begin(eye, local);
    stage.backdrop('gap', settings);
    const near = { ...eye.uniforms, ...light, ...stage.shading, uTime: local };
    if (slab && !alone) this.renderSlab(near, spot);
    if (!alone) hero.render(programs.hero, { ...near, uSoot: 0.5, uStand: spot[1] });
    stage.renderRocks(near, { uBase: shot.light.stone.dark, uBaseB: shot.light.stone.pale, uRimColor: light.uKeyColor, uHeat: settings.uHot });
    streaks.begin();
    if (!bare || inked) strikes.forEach((strike) => Bolts.draw(streaks, strike, { ...shot.bolts.look, power: strike.power }));
    if (!bare) {
      if (!alone) hero.glow(streaks);
      this.placeDust(local, settings.gap);
    }
    streaks.render(canvas, programs.streak, eye);
    const exposure = { uExposure: Track.at(shot.exposure, time), uGray: Track.at(shot.gray, time), ...lens };
    if (inked) return stage.finish(exposure);
    this.placeClouds(local, settings.gap);
    const zen = eye.project(Vec.add(eye.at, Vec.unit(shot.zen.slice(0, 3)), FAR));
    const [flash] = strikes;
    return stage.finish(exposure, {
      light,
      air: { name: 'airGap', settings: { ...settings, ...light, uMist: Track.at(shot.mist.thick, time), uMistColor: shot.mist.color, uFlash: [...(flash?.heart ?? [0, 0, 0]), (flash?.power ?? 0) * shot.mist.flash], uFlashColor: shot.light.flash.color } },
      motion: stage.motion(this.eye(time - LENS.motion.shutter), { spot: Vec.add(spot, [0, 0.4, 0]), size: 2 }),
      focus: Track.at(shot.focus.power, time) > 0 ? [Vec.length(Vec.sub(eye.at, spot)), Track.at(shot.focus.power, time), shot.focus.most] : null,
      rays: { source: [zen.x / eye.width, 1 - zen.y / eye.height], reach: shot.rays.reach, power: settings.uBeams * shot.rays.power },
    });
  }

  placeStones(time, gap) {
    const { rocks } = this.stage;
    rocks.begin();
    for (const { share, fixed, y, z, room, size, axis, phase, spin, rise } of this.stones) {
      const x = fixed ?? share * (room + gap) * 0.96;
      rocks.add([x, y + (time - 12) * rise * 0.7, z], size, axis, phase + time * spin);
    }
  }

  renderSlab(near, spot) {
    const { programs, field } = this.stage;
    const { hero, light } = GAP_SHOT;
    const settings = { ...near, uShift: [...spot, hero.scale], uSpace: 1, uPull: 0, uLit: 1, uRed: 0, uDawn: 0, uAfter: 0, uZen: [0, 0, -400, 40], uZenGlow: 1, uOmen: [0, 0, 0, 1], uPoolColors: { each: 4, all: new Float32Array(12) } };
    programs.plate.use(settings);
    field.slab.draw();
    programs.grass.use({ ...settings, uTall: 1, uWind: 1.4, uWindAt: near.uTime * 1.6, uBladeLight: light.blade });
    field.tufts.draw();
  }

  placeDust(time, gap) {
    const { streaks } = this.stage;
    const strength = 0.4 + 1 * Track.smooth(time, 11, 13.6);
    for (const { side, y, z, size, rate, phase, color, drift } of this.dust) {
      const life = (time * rate + phase) % 1;
      const wall = GapShot.room(y, z) + gap;
      const x = side * wall * (1 - life ** 1.7);
      const from = [x, y * (1 - life * 0.3) + drift * life * 9, z - life * life * 14];
      const to = Vec.add(from, [-side * (0.3 + life * 2.4), drift * 0.5, -life * 0.9]);
      streaks.add(from, to, size * 0.7, Vec.scale(color, Math.sin(life * Math.PI) * strength), 0.8, size * 0.2);
    }
  }

  placeClouds(time, gap) {
    const { dust } = this.stage;
    const { color, power } = GAP_SHOT.clouds;
    const strength = power * Track.smooth(time, 10.4, 13);
    for (const { side, y, z, size, rate, phase, seed, turn, drift } of this.clouds) {
      const life = (time * rate + phase) % 1;
      const wall = GapShot.room(y, z) + gap;
      dust.add([side * wall * (1 - life ** 1.5 * 0.9), y + drift * life * 6, z - life * 9], size * (0.4 + life), color[side < 0 ? 0 : 1], strength * Math.sin(life * Math.PI), seed, { turn: turn + time * drift * 0.12 });
    }
  }
}
