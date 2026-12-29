import { ARENA_FLOOR } from '../../../data/arena.js';
import { CONFIG } from '../../../data/config.js';
import { STONE_PALM } from '../../../data/pash/palm.js';
import { PASH_SOLID } from '../../../data/pash/solid.js';
import { SOLID_ULTIMATE } from '../../../data/ultimates/solid.js';
import { PalmStone } from '../../../render/arena/PalmStone.js';
import { SeededRandom } from '../../../render/SeededRandom.js';
import { CAST_FRAGMENT } from '../../morning/solid/shaders/casts.js';
import { FOCUS, SOFTEN } from '../../morning/solid/shaders/air.js';
import { ShadowMap } from '../../morning/solid/ShadowMap.js';
import { MoonCanvas } from '../../ultimates/solid/moonless/MoonCanvas.js';
import { BattleGround } from '../../ultimates/solid/BattleGround.js';
import { Dust } from '../../ultimates/solid/Dust.js';
import { HERO_FRAGMENT } from '../../ultimates/solid/shaders/actors.js';
import { GROUND_VERTEX } from '../../ultimates/solid/shaders/field.js';
import { BLEND } from '../../ultimates/solid/shaders/finish.js';
import { MOON_FINISH, MOTION } from '../../ultimates/solid/shaders/moon/lens.js';
import { DUST_FRAGMENT, DUST_VERTEX } from '../../ultimates/solid/shaders/power.js';
import { UltimateSolid } from '../../ultimates/solid/UltimateSolid.js';
import { Eye } from '../../worldEnd/solid/gl/Eye.js';
import { Texture } from '../../worldEnd/solid/gl/Texture.js';
import { Vec } from '../../worldEnd/solid/gl/Vec.js';
import { SCREEN_VERTEX } from '../../worldEnd/solid/shaders/common.js';
import { GROW, SHRINK } from '../../worldEnd/solid/shaders/finish.js';
import { RAYS, STREAKED } from '../../worldEnd/solid/shaders/post.js';
import { SOLID_VERTEX, STREAK_FRAGMENT, STREAK_VERTEX } from '../../worldEnd/solid/shaders/solids.js';
import { Rocks } from '../../worldEnd/solid/shapes/Rocks.js';
import { Streaks } from '../../worldEnd/solid/shapes/Streaks.js';
import { FistModel } from './FistModel.js';
import { HandModel } from './HandModel.js';
import { OneFingerPlay } from './OneFingerPlay.js';
import { PashModel } from './PashModel.js';
import { BREATH_AIR } from './shaders/air.js';
import { NIGHT_FRAGMENT } from './shaders/night.js';
import { PASH_FRAGMENT, PASH_VERTEX, SHARD_FRAGMENT, WIND_FRAGMENT } from './shaders/pash.js';
import { SPLASH_FRAGMENT, SPLASH_VERTEX } from './shaders/splash.js';
import { STONE_FRAGMENT } from './shaders/stone.js';
import { RINGS, WATER_FRAGMENT } from './shaders/water.js';
import { ThroughMirrorPlay } from './ThroughMirrorPlay.js';

const { units, levels, colors: COLORS, under: UNDER, shade, crown: CROWN, mirrored: MIRRORED, motion: MOTIONS, rays: SHINE, view: VIEW, lens: LENS } = PASH_SOLID;
const { unit, view, base, noiseSeed } = SOLID_ULTIMATE;
const PLAYS = { oneFinger: OneFingerPlay, throughMirror: ThroughMirrorPlay };
const DEGREES = Math.PI / 180;
const TAU = Math.PI * 2;
const STILL = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const DARK = { uLamp: { each: 4, all: new Float32Array(12) }, uLampColor: { each: 3, all: new Float32Array(9) } };

export class BreathPicture extends UltimateSolid {
  static levels = levels;

  static sources() {
    return {
      night: [SCREEN_VERTEX, NIGHT_FRAGMENT],
      water: [GROUND_VERTEX, WATER_FRAGMENT],
      pash: [PASH_VERTEX, PASH_FRAGMENT],
      stone: [PASH_VERTEX, STONE_FRAGMENT],
      wind: [PASH_VERTEX, WIND_FRAGMENT],
      hero: [SOLID_VERTEX, HERO_FRAGMENT],
      shard: [SOLID_VERTEX, SHARD_FRAGMENT],
      splash: [SPLASH_VERTEX, SPLASH_FRAGMENT],
      streak: [STREAK_VERTEX, STREAK_FRAGMENT],
      dust: [DUST_VERTEX, DUST_FRAGMENT],
      castSolid: [SOLID_VERTEX, CAST_FRAGMENT],
      castPash: [PASH_VERTEX, CAST_FRAGMENT],
      air: [SCREEN_VERTEX, BREATH_AIR],
      soften: [SCREEN_VERTEX, SOFTEN],
      blend: [SCREEN_VERTEX, BLEND],
      motion: [SCREEN_VERTEX, MOTION],
      focus: [SCREEN_VERTEX, FOCUS],
      shrink: [SCREEN_VERTEX, SHRINK],
      grow: [SCREEN_VERTEX, GROW],
      rays: [SCREEN_VERTEX, RAYS],
      streaked: [SCREEN_VERTEX, STREAKED],
      grade: [SCREEN_VERTEX, MOON_FINISH],
    };
  }

  createCanvas() {
    return new MoonCanvas();
  }

  settle() {
    if (!super.settle()) return false;
    Object.values(this.programs).forEach((program) => program.use({ uMirror: { unit: units.mirror }, uPalm: { unit: units.palm } }));
    return true;
  }

  build() {
    const { gl, shelf } = this;
    this.floor = shelf.mesh([-1, 0, -1, 1, 0, -1, -1, 0, 1, 1, 0, 1], { parts: [3], mode: gl.TRIANGLE_STRIP, places: null });
    this.pash = new PashModel(shelf);
    this.other = this.pash.twin();
    this.fists = new FistModel(shelf);
    this.hand = new HandModel(shelf);
    this.crown = shelf.mesh(BreathPicture.crownShape(), { parts: [2], places: null });
    this.pebbles = new Rocks(gl, noiseSeed);
    this.pebbles.mesh.fill(BreathPicture.plate());
    this.streaks = new Streaks(gl);
    this.dust = new Dust(gl);
    this.textures.noise = Texture.noise(gl, SOLID_ULTIMATE.units.noise, noiseSeed);
    this.textures.foes = new Texture(gl, SOLID_ULTIMATE.units.foes);
    this.textures.paint = new Texture(gl, SOLID_ULTIMATE.units.paint);
    this.textures.ground = new Texture(gl, SOLID_ULTIMATE.units.ground);
    this.textures.rest = new Texture(gl, SOLID_ULTIMATE.units.ground);
    this.textures.palm = new Texture(gl, units.palm).fill(BreathPicture.paintPalm());
  }

  static paintPalm() {
    const { half, scale: { low } } = STONE_PALM;
    const canvas = BattleGround.canvas(Math.round(half * 2 * low), Math.round(half * 2 * low));
    const ctx = canvas.getContext('2d');
    ctx.scale(low, low);
    ctx.translate(half, half);
    PalmStone.paint(ctx, { dressed: false });
    return canvas;
  }

  sow() {}

  static crownShape() {
    const { steps, rows } = CROWN;
    const data = [];
    for (let row = 0; row < rows; row++) for (let step = 0; step < steps; step++) {
      const [a, b, c, d] = [step / steps, (step + 1) / steps, row / rows, (row + 1) / rows];
      data.push(a, c, b, c, a, d, a, d, b, c, b, d);
    }
    return data;
  }

  static plate() {
    const random = new SeededRandom(noiseSeed);
    const thick = 0.045;
    const corners = Array.from({ length: 5 }, (_, index) => {
      const angle = ((index + random.range(-0.3, 0.3)) / 5) * TAU;
      const far = random.range(0.55, 1);
      return [Math.cos(angle) * far, Math.sin(angle) * far];
    });
    return corners.flatMap(([x, z], index) => {
      const [x2, z2] = corners[(index + 1) % corners.length];
      const side = Vec.unit([z2 - z, 0, x - x2]);
      return [
        0, thick, 0, 0, 1, 0, x2, thick, z2, 0, 1, 0, x, thick, z, 0, 1, 0,
        0, -thick, 0, 0, -1, 0, x, -thick, z, 0, -1, 0, x2, -thick, z2, 0, -1, 0,
        x, -thick, z, ...side, x, thick, z, ...side, x2, thick, z2, ...side,
        x, -thick, z, ...side, x2, thick, z2, ...side, x2, -thick, z2, ...side,
      ];
    });
  }

  open(state, scene) {
    const { boss, from, rest } = scene;
    const around = ({ x, y }) => new BattleGround(state, { origin: { x: boss.x, y: boss.y }, center: { x: 2 * x - boss.x, y: 2 * y - boss.y }, actors: [] });
    this.grounds = [around(from), around(rest)];
    [this.ground] = this.grounds;
    const { staged } = state.mirror;
    state.mirror.staged = null;
    try {
      this.textures.ground.fill(this.grounds[0].paintGround(), { wrap: this.gl.MIRRORED_REPEAT });
      this.textures.rest.fill(this.grounds[1].paintGround(), { wrap: this.gl.MIRRORED_REPEAT });
    } finally {
      state.mirror.staged = staged;
    }
    if (this.painted !== boss.tier) this.textures.foes.fill(PashModel.paintFaces(boss.tier.face), { premultiplied: true });
    this.painted = boss.tier;
    const [x, , z] = this.ground.place(state.map.center);
    const half = STONE_PALM.half / unit;
    this.pool = [x, z, ARENA_FLOOR.floor / unit, 0];
    this.palmPatch = [x - half, z - half, half * 2, half * 2];
    this.hand.shape([x, 0, z], state.mirror.bent ?? 0);
    this.play = new PLAYS[scene.kind](PASH_SOLID[scene.kind], scene, this.ground);
    return this.play;
  }

  see(time, framing) {
    const { play } = this;
    const { at, look, fov, roll } = play.shot(time);
    const top = play.top(time);
    const spot = this.ground.place(framing);
    const high = CONFIG.canvas.height / framing.zoom / unit / 2 / Math.tan((VIEW.topFov * DEGREES) / 2);
    const jolt = Vec.scale(play.jolt(time), 1 - top);
    const way = Vec.sub(look, at);
    const far = Vec.length(way);
    const [x, y, z] = Vec.unit(way);
    const yaw = Math.atan2(x, -z) * (1 - top);
    const pitch = Math.asin(y) + (-Math.PI / 2 - Math.asin(y)) * top;
    const goal = Vec.mix(look, spot, top);
    const [forward] = Eye.directions(yaw, pitch);
    const eye = Vec.add(Vec.add(goal, forward, -(far + (high - far) * top)), jolt);
    return new Eye({ at: eye, yaw: yaw / DEGREES, pitch: pitch / DEGREES, roll: roll * (1 - top), fov: fov + (VIEW.topFov - fov) * top, near: view.near }, CONFIG.canvas, this.canvas.size);
  }

  render(time, framing) {
    const { canvas, play, hero, gl, level } = this;
    const [top, plain] = [play.top(time), play.plain(time)];
    const late = play.isLate(time);
    const eye = this.see(time, framing);
    const below = eye.at[1] < 0;
    Object.assign(this, { time, eye, framing, below });
    hero.ready(play.hero(time, top));
    this.pash.ready(play.pash(time, top));
    this.hand.ready(play, time, Math.max(0.02, 1 - top));
    const echo = play.echo(time, below);
    this.echo = echo ? this.other.ready(echo) : null;
    Object.entries(this.textures).filter(([name]) => name !== (late ? 'ground' : 'rest')).forEach(([, texture]) => texture.bind());
    const light = play.light(time, eye, below);
    const middle = below ? play.spot : Vec.scale(Vec.add(play.spot, hero.model.slice(12, 15)), 0.5);
    const uShadeNear = ShadowMap.straight(light.uKey, [middle[0], below ? -6 : 0, middle[2]], shade, level.shade);
    this.winds = plain < 0.98 ? play.winds(time) : [];
    this.pebbles.begin();
    play.shards(time, (...shard) => this.pebbles.add(...shard));
    this.renderShadows(uShadeNear);
    this.settingsNow = {
      ...eye.uniforms, ...this.palette(below), ...light, ...this.lampsOf(play.lamps(time, this.pash)), ...this.stand(top), uTime: time, uPlain: plain, uPatch: this.grounds[late ? 1 : 0].patch,
      uSpread: [play.spot[0] * 0.5, play.spot[2] * 0.5, SOLID_ULTIMATE.spread], uShadeNear, uNearSize: [shade.half * 2, shade.range, shade.spread, shade.least], uBold: 0, uCharge: 0, uCarved: 0, uTall: 1 - top, ...this.surface(time, plain),
    };
    this.shadows.bind();
    this.renderMirror(time, plain);
    canvas.begin();
    this.renderActors(this.settingsNow, { edged: true });
    this.programs.water.use(this.settingsNow);
    this.floor.draw();
    if (plain < 0.999) this.renderNight(this.settingsNow);
    this.renderPower(time, plain, this.settingsNow);
    canvas.finish(this.programs, this.finishing(time, plain));
    this.shadows.unbind();
    gl.disable(gl.BLEND);
    return canvas.element;
  }

  palette(below) {
    const { deep, low, high } = below ? UNDER : COLORS;
    return { uHotColor: COLORS.hot, uGlowColor: COLORS.glow, uDeepColor: deep, uSkyLow: low, uSkyHigh: high };
  }

  stand(top) {
    const all = new Float32Array(SOLID_ULTIMATE.foes.most * 4);
    if (top > 0.98) return { uFoes: { each: 4, all }, uFoeCount: 0 };
    all.set([...Array.from(this.pash.root.slice(12, 15)).map((value, axis) => (axis === 1 ? 0.8 : value)), 1.1]);
    all.set([...Array.from(this.hero.model.slice(12, 15)).map((value, axis) => (axis === 1 ? value + 0.8 : value)), 0.8], 4);
    return { uFoes: { each: 4, all }, uFoeCount: this.below ? 0 : 2 };
  }

  surface(time, plain) {
    const { play, level, canvas, below } = this;
    const { size, hole, light } = play.broken(time);
    const all = new Float32Array(RINGS * 4);
    play.rings().sort((a, b) => b[3] - a[3]).slice(0, RINGS).forEach((ring, index) => all.set(ring, index * 4));
    const { size: wide, power } = play.script.moon;
    const shown = level.mirror && plain < 0.98;
    return {
      uUnder: below ? 1 : 0, uMoonDir: play.moonWay(), uMoon: [wide, power, 1, 0], uPool: this.pool, uPalmPatch: this.palmPatch, uBreak: [play.spot[0], play.spot[2], size, hole], uRings: { each: 4, all },
      uStir: [below ? 0.09 : 0.035, below ? 0.12 : 0.17, light, 0], uMirrorSet: [1 / canvas.width, 1 / canvas.height, shown ? 1 : 0, MIRRORED.strength],
    };
  }

  renderShadows(uMatrix) {
    const { programs, hero, pash, echo, below, pebbles } = this;
    this.shadows.draw('near', () => {
      programs.castPash.use({ uMatrix, uGrow: 0 });
      if (!below) pash.cast(programs.castPash);
      echo?.cast(programs.castPash);
      programs.castSolid.use({ uMatrix, uGrow: 0 });
      hero.cast(programs.castSolid);
      if (!below && pebbles.data.length) {
        programs.castSolid.set({ uModel: STILL });
        pebbles.mesh.place(new Float32Array(pebbles.data));
        pebbles.mesh.draw();
      }
    });
  }

  renderActors(settings, { edged, away = this.below }) {
    const { gl, programs, hero, pash, echo, below, pebbles, hand } = this;
    hero.render(programs.hero, settings);
    gl.disable(gl.CULL_FACE);
    if (!below && settings.uPlain < 0.98) hand.render(programs.stone, settings);
    if (!away) pash.render(gl, programs.pash, settings, { edged });
    if (echo && below) echo.render(gl, programs.pash, settings, { edged });
    gl.disable(gl.CULL_FACE);
    if (!below) pebbles.render(programs.shard, { ...settings, uModel: STILL, uGrow: 0 });
  }

  renderNight(settings) {
    const { gl, canvas, programs } = this;
    programs.night.use(settings);
    gl.depthRange(1, 1);
    canvas.cover();
    gl.depthRange(0, 1);
  }

  renderPower(time, plain, settings) {
    const { gl, canvas, programs, play, streaks, hero, below } = this;
    if (!below && plain < 0.95) this.renderCrowns(settings);
    this.fists.render(gl, programs.wind, settings, this.winds);
    gl.colorMask(true, true, true, false);
    streaks.begin();
    if (plain < 0.8) {
      hero.glow(streaks);
      play.glows(time, streaks, this.pash, below);
    }
    streaks.render(canvas, programs.streak, { uniforms: settings });
    gl.colorMask(true, true, true, true);
  }

  renderCrowns(settings) {
    const { gl, programs, play, crown } = this;
    const crowns = play.crowns();
    if (!crowns.length) return;
    programs.splash.use(settings);
    gl.colorMask(true, true, true, false);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    crowns.forEach(({ at, reach, tall, age, seed }) => {
      programs.splash.set({ uHeart: at, uCrown: [reach, tall, age, seed] });
      crown.draw();
    });
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.colorMask(true, true, true, true);
  }

  static flipped(settings) {
    const flip = ([x, y, z]) => [x, -y, z];
    const matrix = Float32Array.from(settings.uMatrix, (value, index) => (index >= 4 && index < 8 ? -value : value));
    [0, 1, 2, 3].forEach((column) => { matrix[column * 4 + 2] = (column === 1 ? MIRRORED.lift : 0) - matrix[column * 4 + 3]; });
    return { ...settings, uMatrix: matrix, uEye: flip(settings.uEye), uRight: flip(settings.uRight), uUp: flip(settings.uUp), uForward: flip(settings.uForward), uPixel: settings.uPixel / MIRRORED.share };
  }

  renderMirror(time, plain) {
    const { gl, canvas, play, level, below, pash, echo, settingsNow, programs } = this;
    if (!level.mirror || plain >= 0.98) return;
    if (below) {
      const glass = { ...settingsNow, ...this.palette(false), ...DARK, ...play.light(time, this.eye, false), uUnder: 0, uHaze: 0, uFoeCount: 0 };
      canvas.reflect(() => {
        gl.frontFace(gl.CCW);
        pash.render(gl, programs.pash, glass, { edged: false });
        this.hand.render(programs.stone, glass);
        this.renderNight(glass);
      });
      return;
    }
    const glass = BreathPicture.flipped(settingsNow);
    canvas.reflect(() => {
      if (echo) echo.render(gl, programs.pash, glass, { edged: false });
      this.renderActors(glass, { edged: false, away: Boolean(echo) });
      this.renderNight(glass);
      this.renderPower(time, plain, glass);
    });
  }

  finishing(time, plain) {
    const { eye, play, level, programs, canvas, dust, below, settingsNow: settings } = this;
    const lively = plain < 0.9;
    dust.begin();
    if (!below) this.puff();
    const source = below ? eye.project([play.spot[0], -0.1, play.spot[2]]) : eye.project(Vec.add(eye.at, play.moonWay(), 100));
    const seen = source.depth > 0 ? [source.x / CONFIG.canvas.width, 1 - source.y / CONFIG.canvas.height] : null;
    const inside = seen && Math.max(Math.abs(seen[0] - 0.5), Math.abs(seen[1] - 0.5)) < 0.9;
    return {
      clip: [eye.near, view.far],
      air: level.rich && lively ? { ...settings, ...play.air(time, below) } : null,
      focus: level.rich && lively ? play.focus(time) : null,
      puffs: (depth) => dust.render(canvas, programs.dust, eye, { ...settings, ...depth }),
      grade: { ...base, ...LENS, ...play.lens(time), uTime: time, uPlain: plain, uShine: level.lines && lively && inside ? [below ? 0.22 : 0.14, 0.08, 0] : [0, 0, 0], uShineTint: SHINE.tint },
      lines: level.lines && lively && inside ? { source: seen, reach: SHINE.reach } : null,
      motion: level.blur && plain < 0.5 ? this.motionAt(time) : null,
    };
  }

  motionAt(time) {
    const { play, eye } = this;
    const share = play.rush(time);
    if (share <= 0.01) return null;
    const before = this.see(Math.max(play.shotAt(time).start, time - MOTIONS.shutter), this.framing);
    return { ...eye.uniforms, uBefore: before.matrix, uMost: MOTIONS.most * share, uTime: time };
  }

  puff() {
    this.play.crowns().forEach(({ at, reach, tall, age, seed }) => {
      for (let index = 0; index < 7; index++) {
        const angle = (index / 7) * TAU + seed;
        const far = reach * (0.5 + age);
        this.dust.add(Vec.add(at, [Math.cos(angle) * far, tall * 0.35 * Math.sin(age * Math.PI) + 0.25, Math.sin(angle) * far]), 0.5 + reach * 0.45 * (0.5 + age), [0.75, 0.72, 0.8], 0.24 * (1 - age), seed + index * 1.7);
      }
    });
  }
}
