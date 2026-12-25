import { LAND_SHOT } from '../../../../data/worldEnd/landShot.js';
import { ZEN_ULTIMATE } from '../../../../data/zenUltimate.js';
import { SeededRandom } from '../../../../render/SeededRandom.js';
import { Track } from '../../Track.js';
import { Vec } from '../gl/Vec.js';
import { Stage } from '../Stage.js';

const TAU = Math.PI * 2;
const UP = [0, 1, 0];
const NORTH = -Math.PI / 2;

export class LandShot {
  constructor(stage, heldColor) {
    this.stage = stage;
    this.heldColor = heldColor;
    const random = new SeededRandom(LAND_SHOT.seed);
    this.stones = this.scatter(random);
    this.flying = this.fling(random);
    this.embers = this.spark(random);
    this.puffs = this.stir(random);
    this.meteors = this.follow(random);
    const { player, zen } = ZEN_ULTIMATE.spots;
    this.parted = [(zen.x - player.x) / LAND_SHOT.unit, (zen.y - player.y) / LAND_SHOT.unit, LAND_SHOT.blast.parted];
  }

  static paced(age) {
    const { start, hold, slow, join } = LAND_SHOT.pace;
    if (age >= join) return age;
    const held = start + Math.min(age, hold) * slow;
    return held + (join - held) * Track.ramp(age, hold, join);
  }

  static way(angle, reach = 1, y = 0) {
    return [Math.cos(angle) * reach, y, Math.sin(angle) * reach];
  }

  static axis(random) {
    return [random.range(-1, 1), random.range(-1, 1), random.range(-1, 1)];
  }

  scatter(random) {
    const { count, from, out, up, size, small, spin, clear } = LAND_SHOT.stones;
    return Array.from({ length: count }, () => {
      const share = random.next() ** small;
      const strong = random.next();
      const angle = random.range(NORTH, NORTH + TAU);
      const past = Math.min(angle - NORTH, NORTH + TAU - angle) < clear[0];
      const pace = out[0] + (out[1] - out[0]) * strong * (1 - share * 0.5);
      return { angle, from: random.range(...from), out: past ? Math.min(pace, clear[1]) : pace, up: up[0] + (up[1] - up[0]) * random.next() ** 1.5 * (1 - share * 0.4), size: size[0] + (size[1] - size[0]) * share, axis: LandShot.axis(random), phase: random.range(0, TAU), spin: random.range(-spin, spin) * (1 - share * 0.6), late: random.range(0, 0.05) };
    });
  }

  fling(random) {
    const { count, out, up, size } = LAND_SHOT.lens;
    return Array.from({ length: count }, (_, index) => ({ angle: ((index + random.range(-0.3, 0.3)) / count) * TAU, out: random.range(...out), up: random.range(...up), size: random.range(...size), axis: LandShot.axis(random), phase: random.range(0, TAU), spin: random.range(-14, 14) }));
  }

  spark(random) {
    const { count, out, up, life, size } = LAND_SHOT.embers;
    return Array.from({ length: count }, () => ({ angle: random.range(0, TAU), out: random.range(...out), up: random.range(...up), life: random.range(...life), size: random.range(...size), sway: random.range(-1, 1), late: random.range(0, 0.12) }));
  }

  stir(random) {
    const make = (count) => Array.from({ length: count }, (_, index) => ({ angle: ((index + random.range(-0.4, 0.4)) / count) * TAU, share: random.next(), seed: random.range(0, 40), turn: random.range(0, TAU), spin: random.range(-0.5, 0.5), late: random.range(0, 0.18) }));
    return { ring: make(LAND_SHOT.puffs.count), plume: make(LAND_SHOT.plume.count) };
  }

  follow(random) {
    const { list, sparks, out, up, puffs } = LAND_SHOT.meteors;
    return list.map(([x, z, hit, size]) => ({
      at: [x, 0, z], hit, size, axis: LandShot.axis(random), spin: random.range(-20, 20),
      sparks: Array.from({ length: sparks }, (_, index) => ({ angle: ((index + random.range(-0.4, 0.4)) / sparks) * TAU, out: random.range(...out), up: random.range(...up) })),
      puffs: Array.from({ length: puffs }, (_, index) => ({ angle: ((index + random.range(-0.3, 0.3)) / puffs) * TAU, seed: random.range(0, 40), share: random.next() })),
    }));
  }

  static flight(time, up, gravity, bounce) {
    let start = 0;
    let speed = up;
    for (let round = 0; round < 3; round++) {
      const air = (2 * speed) / gravity;
      if (time < start + air) return { y: speed * (time - start) - (gravity * (time - start) ** 2) / 2, rested: 0, round };
      start += air;
      speed *= bounce;
    }
    return { y: 0, rested: time - start, round: 3, start };
  }

  pose(age, held, { aim, side }) {
    const { crash, leap, hop, crouch, turn, wind, parry } = LAND_SHOT.hero;
    const share = Track.smooth(age, ...turn);
    const swing = Math.atan2(Math.sin(aim - NORTH), Math.cos(aim - NORTH)) * share;
    const front = LandShot.way(NORTH + swing);
    if (held) return { at: [0, 0, 0], rise: (parry.low + (1 - parry.low) * Track.ease('out', Track.ramp(age, 0, parry.stand))) * (1 - Track.smooth(age, ...LAND_SHOT.flat)), guard: Track.at(parry.guard, age), wind: Track.at(wind, age), facing: { forward: front, up: UP }, side };
    const arc = ({ from, to, high }) => {
      const way = Track.ramp(age, from, to);
      return 4 * high * way * (1 - way);
    };
    const roll = ((leap.lying + leap.roll * Track.ease('rest', Track.ramp(age, leap.from, leap.to))) * Math.PI) / 180;
    const [cos, sin] = [Math.cos(roll), Math.sin(roll)];
    const facing = { up: Vec.add(Vec.scale(UP, cos), front, -sin), forward: Vec.add(Vec.scale(UP, sin), front, cos) };
    const low = age < crouch.from ? 1 : crouch.low + (1 - crouch.low) * Track.smooth(age, crouch.from, crouch.to);
    const down = 1 - Track.smooth(age, ...LAND_SHOT.flat);
    return { at: [0, arc(leap) + arc(hop), 0], scale: 1 + crash.flat * Math.exp(-age / crash.fade), rise: low * down, guard: 0, wind: Track.at(wind, age), facing, side };
  }

  glow(held) {
    const { hot, glow } = LAND_SHOT.lamp;
    return held ? [Vec.scale(this.heldColor, 1.6), Vec.scale(this.heldColor, 1.4)] : [hot, glow];
  }

  light(age, held, force) {
    const { light, lamp, toward } = LAND_SHOT;
    const [hot, rest] = this.glow(held);
    const [core, glow] = [lamp.core, lamp.rest].map(([power, fade]) => power * Math.exp(-age / fade) * force);
    return {
      uKey: Vec.unit(toward), uKeyColor: light.key, uAmbient: light.ambient, uBounce: light.bounce, uRimColor: held ? Vec.scale(this.heldColor, 2) : light.rim, uHazeColor: [0, 0, 0], uHaze: 0, uFlat: 0,
      ...Stage.lamps({ at: [0, lamp.high, 0], power: core, color: hot }, { at: [0, lamp.high * 0.6, 0], power: glow, color: rest }),
    };
  }

  render(real, { held = false, shown = true, aim = NORTH, side = 1 } = {}) {
    const age = LandShot.paced(real);
    const { stage } = this;
    const { hero, programs, streaks, canvas, slabs, gl } = stage;
    const shot = LAND_SHOT;
    const force = shot.force[held ? 'parry' : 'hit'];
    const eye = stage.see(shot.view);
    const light = this.light(age, held, force);
    const [, glow] = this.glow(held);
    const heat = Track.at(shot.heat, age) * force;
    const heave = { uAge: age, uForce: force, uHeave: shot.slabs.heave, uPit: 0 };
    const uFade = 1 - Track.smooth(age, ...shot.slabs.fade);
    if (shown) hero.ready({ time: age + 5, ...this.pose(age, held, { aim, side }) });
    this.placeStones(age, force, held);
    stage.shine(light.uKey, [0, 0, 0], shot.slabs.reach / shot.unit + 3, (uMatrix) => {
      if (shown) stage.castHero(uMatrix);
      if (uFade > 0) stage.castSlabs(uMatrix, heave);
      stage.castRocks(uMatrix);
    });
    stage.begin(eye, age, { glass: true });
    const near = { ...eye.uniforms, ...light, ...stage.shading, uTime: age };
    const ringAt = shot.shock.from + shot.shock.speed * age;
    gl.depthMask(false);
    programs.ground.use({ ...near, uShadow: shot.light.shadow, uRing: [ringAt, shot.shock.wide + age * shot.shock.grow, Track.at(shot.shock.power, age) * force, 0], uRingColor: glow });
    canvas.square();
    gl.depthMask(true);
    if (uFade > 0) {
      const settings = { ...near, ...heave, uFade, uHeat: heat, uGlowColor: glow, uPaper: slabs.paper };
      programs.slab.use({ ...settings, uPit: 1 });
      slabs.mesh.draw();
      programs.slab.set({ uPit: 0 });
      slabs.mesh.draw();
    }
    const flat = Track.smooth(age, ...shot.flat);
    if (shown) hero.render(programs.hero, { ...near, uFlat: flat, uSoot: held ? 0 : 1 - flat, uStand: -999 });
    stage.renderRocks(near, { uBase: shot.light.stone.dark, uBaseB: shot.light.stone.pale, uHeat: held ? 0 : Track.at(shot.stones.heat, age) });
    streaks.begin();
    if (shown) hero.glow(streaks);
    this.addEmbers(age, force, held);
    this.addMeteors(age, held);
    streaks.render(canvas, programs.streak, eye);
    this.addPuffs(age, force, held);
    const { blast } = shot;
    const uBlast = [Track.at(blast.ring, age) * (0.55 + 0.45 * force), Track.at(blast.wide, age), Track.at(blast.high, age) * (0.4 + 0.6 * force), Track.at(blast.thick, age) * force];
    return stage.finish({ uGlass: 1, uExposure: shot.exposure, uPlain: Track.at(shot.plain, age), uBloom: shot.bloom, uStreakPower: 0, uGrain: 0 }, {
      light,
      air: uBlast[3] > 0 ? { name: 'airLand', settings: { ...light, uBlast, uBlastAge: age, uBlastShade: blast.shade, uBlastLight: blast.light, uBlastGlow: Vec.scale(glow, heat * blast.glow), uParted: this.parted } } : null,
    });
  }

  placeStones(age, force, held) {
    const { rocks } = this.stage;
    const { gravity, bounce, slide, shrink } = LAND_SHOT.stones;
    rocks.begin();
    const left = 1 - Track.smooth(age, ...shrink);
    if (left > 0) this.stones.forEach(({ angle, from, out, up, size, axis, phase, spin, late }) => {
      const time = Math.max(0, age - late);
      const { y, rested, round, start } = LandShot.flight(time, up * force, gravity, bounce);
      const moving = round < 3 ? time : start + slide * (1 - Math.exp(-rested / 0.08)) * 0.1;
      const reach = from + out * force * moving * (round < 1 ? 1 : 0.86);
      rocks.add(LandShot.way(angle, reach, y + size * 0.45 * left), size * left, axis, phase + spin * moving);
    });
    const { gone } = LAND_SHOT.lens;
    if (!held && age < gone) this.flying.forEach(({ angle, out, up, size, axis, phase, spin }) => rocks.add(LandShot.way(angle, 1 + out * age, up * age - (gravity * age * age) / 2), size, axis, phase + spin * age));
  }

  addMeteors(age, held) {
    const { streaks, dust } = this.stage;
    const { way, speed, tail, life, power, heat, rest } = LAND_SHOT.meteors;
    if (held) return;
    this.meteors.forEach(({ at, hit, size, sparks, puffs }) => {
      const since = age - hit;
      if (since < 0) {
        const spot = Vec.add(at, way, -since * speed);
        if (spot[1] < 70) tail.forEach(([wide, long, color]) => streaks.add(spot, Vec.add(spot, way, size * long), size * wide, color, 1, size * wide * 0.2));
        return;
      }
      if (since < life) sparks.forEach(({ angle, out, up }) => {
        const spot = (time) => Vec.add(LandShot.way(angle, out * time, up * time - 60 * time * time), at);
        streaks.add(spot(since), spot(Math.max(0, since - 0.03)), 0.05, Vec.scale([4, 1.7, 0.6], (1 - since / life) ** 2), 0.7, 0.01);
      });
      if (since < rest) puffs.forEach(({ angle, seed, share }) => {
        const grown = 1 - Math.exp(-since * 5);
        dust.add(Vec.add(LandShot.way(angle, size * (1 + 3.4 * grown), 0.4 + share * grown * 1.6), at), size * (1.4 + grown * 2.6), LAND_SHOT.puffs.color, power * (1 - since / rest) ** 1.5, seed, { turn: angle, heat: Math.max(0, heat - since * 7) });
      });
    });
  }

  addEmbers(age, force, held) {
    const { streaks } = this.stage;
    const { drag, lift, long, hot, cool } = LAND_SHOT.embers;
    const [near, far] = held ? [Vec.scale(this.heldColor, 3), Vec.scale(this.heldColor, 1)] : [hot, cool];
    this.embers.forEach(({ angle, out, up, life, size, sway, late }) => {
      const at = (seconds) => {
        const slow = (1 - Math.exp(-drag * seconds)) / drag;
        return LandShot.way(angle + sway * seconds * 0.3, 0.4 + out * force * slow, 0.3 + (up * force + lift) * slow - (1 - Math.exp(-seconds)) * 3 * (1 - force * 0.5));
      };
      const time = age - late;
      if (time <= 0 || time >= life) return;
      const share = time / life;
      const spot = at(time);
      const strength = (1 - share) * (0.55 + 0.45 * Math.sin(age * 23 + angle * 9));
      streaks.add(spot, at(Math.max(0, time - long)), size, Vec.scale(Vec.mix(near, far, share), strength), 0.6, size * 0.3);
    });
  }

  addPuffs(age, force, held) {
    const { dust, level } = this.stage;
    const { puffs, plume, blast } = LAND_SHOT;
    const reach = Track.at(blast.ring, age) * (0.55 + 0.45 * force);
    const fading = 1 - Track.smooth(age, puffs.until * 0.35, puffs.until);
    if (!level.rich) this.puffs.ring.forEach(({ angle, share, seed, turn, spin }) => {
      dust.add(LandShot.way(angle, reach * (0.86 + share * 0.2), 0.8 + share), puffs.size[0] + (puffs.size[1] - puffs.size[0]) * Track.ease('out', Math.min(1, age / 0.6)), puffs.color, puffs.power * fading * force, seed, { turn: turn + spin * age });
    });
    const power = Track.at(plume.power, age) * force;
    const heat = held ? 0 : Track.at(plume.heat, age);
    this.puffs.plume.forEach(({ angle, share, seed, turn, spin, late }) => {
      const time = Math.max(0, age - late * 0.4);
      const risen = 1 - Math.exp(-time * 1.7);
      const size = plume.size[0] + (plume.size[1] - plume.size[0]) * risen;
      const [near, wide, far] = plume.ring;
      dust.add(LandShot.way(angle, near + (wide + far * share) * risen + time * plume.drift * share, 0.6 + plume.rise * risen * (0.3 + share * 0.7)), size, plume.color, power * (0.5 + share * 0.5), seed, { turn: turn + spin * age, heat: heat * (0.5 + share * 0.6) });
    });
  }
}
