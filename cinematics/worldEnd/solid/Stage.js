import { CONFIG } from '../../../data/config.js';
import { LENS } from '../../../data/worldEnd/lens.js';
import { ShadowMap } from '../../morning/solid/ShadowMap.js';
import { FOCUS, SOFTEN } from '../../morning/solid/shaders/air.js';
import { CAST_FRAGMENT } from '../../morning/solid/shaders/casts.js';
import { Dust } from '../../ultimates/solid/Dust.js';
import { DeepCanvas } from './gl/DeepCanvas.js';
import { Eye } from './gl/Eye.js';
import { Program } from './gl/Program.js';
import { Texture } from './gl/Texture.js';
import { Boulders } from './shapes/Boulders.js';
import { HeroModel } from './shapes/HeroModel.js';
import { Field } from './shapes/Field.js';
import { PaintedBall } from './shapes/PaintedBall.js';
import { Slabs } from './shapes/Slabs.js';
import { Streaks } from './shapes/Streaks.js';
import { HERO_FRAGMENT, STONE_FRAGMENT } from './shaders/actors.js';
import { BLEND, airOf } from './shaders/air.js';
import { SCREEN_VERTEX } from './shaders/common.js';
import { GRASS_FRAGMENT, GRASS_VERTEX, PLATE_FRAGMENT, PLATE_VERTEX } from './shaders/field.js';
import { GROW, LENS_PASS, SHRINK } from './shaders/finish.js';
import { GROUND, GROUND_VERTEX, SLAB_FRAGMENT, SLAB_VERTEX } from './shaders/land.js';
import { NIGHT } from './shaders/night.js';
import { MOTION, RAYS, STREAKED } from './shaders/post.js';
import { PUFF_FRAGMENT, PUFF_VERTEX } from './shaders/puffs.js';
import { SOLID_VERTEX, STREAK_FRAGMENT, STREAK_VERTEX } from './shaders/solids.js';
import { GAP, TOUCH } from './shaders/space.js';

const { units, noiseSeed, far: FAR } = LENS;
const DARK = { uLamp: { each: 4, all: new Float32Array(12) }, uLampColor: { each: 3, all: new Float32Array(9) } };
const SOURCES = {
  night: [SCREEN_VERTEX, NIGHT],
  gap: [SCREEN_VERTEX, GAP],
  touch: [SCREEN_VERTEX, TOUCH],
  hero: [SOLID_VERTEX, HERO_FRAGMENT],
  stone: [SOLID_VERTEX, STONE_FRAGMENT],
  grass: [GRASS_VERTEX, GRASS_FRAGMENT],
  plate: [PLATE_VERTEX, PLATE_FRAGMENT],
  slab: [SLAB_VERTEX, SLAB_FRAGMENT],
  ground: [GROUND_VERTEX, GROUND],
  streak: [STREAK_VERTEX, STREAK_FRAGMENT],
  puff: [PUFF_VERTEX, PUFF_FRAGMENT],
  castSolid: [SOLID_VERTEX, CAST_FRAGMENT],
  castPlate: [PLATE_VERTEX, CAST_FRAGMENT],
  castSlab: [SLAB_VERTEX, CAST_FRAGMENT],
  airMeadow: [SCREEN_VERTEX, airOf('misty')],
  airGap: [SCREEN_VERTEX, airOf('between')],
  airTouch: [SCREEN_VERTEX, airOf('curtain')],
  airAway: [SCREEN_VERTEX, airOf('plasma', 'curtain')],
  airDown: [SCREEN_VERTEX, airOf('plasma', 'deck')],
  airLand: [SCREEN_VERTEX, airOf('blast')],
  soften: [SCREEN_VERTEX, SOFTEN],
  blend: [SCREEN_VERTEX, BLEND],
  focus: [SCREEN_VERTEX, FOCUS],
  motion: [SCREEN_VERTEX, MOTION],
  rays: [SCREEN_VERTEX, RAYS],
  streaked: [SCREEN_VERTEX, STREAKED],
  shrink: [SCREEN_VERTEX, SHRINK],
  grow: [SCREEN_VERTEX, GROW],
  lens: [SCREEN_VERTEX, LENS_PASS],
};

export class Stage {
  constructor(level) {
    this.canvas = new DeepCanvas();
    this.shadows = new ShadowMap(this.gl);
    this.programs = {};
    this.hero = null;
    this.tune(level);
  }

  static get programNames() {
    return Object.keys(SOURCES);
  }

  static show(ctx, picture) {
    ctx.drawImage(picture, 0, 0, CONFIG.canvas.width, CONFIG.canvas.height);
  }

  static lamps(...lamps) {
    if (lamps.length === 0) return DARK;
    const spots = new Float32Array(12);
    const colors = new Float32Array(9);
    lamps.forEach(({ at, power, color }, index) => {
      spots.set([...at, Math.max(0, power)], index * 4);
      colors.set(color, index * 3);
    });
    return { uLamp: { each: 4, all: spots }, uLampColor: { each: 3, all: colors } };
  }

  get gl() {
    return this.canvas.gl;
  }

  get lost() {
    return this.canvas.lost;
  }

  tune(level) {
    this.level = level;
    this.canvas.resize(level.size, level.rich);
    this.shadows.resize(level.shade);
  }

  free() {
    this.shadows.free();
    this.canvas.drop();
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }

  compile(name) {
    this.programs[name] = new Program(this.gl, name, ...SOURCES[name]);
  }

  plant() {
    this.field = new Field(this.gl);
    this.slabs = new Slabs(this.gl);
  }

  paint(worlds) {
    const { gl } = this;
    this.textures = {
      noise: Texture.noise(gl, units.noise, noiseSeed),
      mapA: new Texture(gl, units.map).fill(worlds.meadow),
      mapB: new Texture(gl, units.mapB).fill(worlds.amber),
      night: new Texture(gl, units.night).fill(worlds.night, { wrap: gl.MIRRORED_REPEAT }),
      room: new Texture(gl, units.room),
      paint: new Texture(gl, units.extra),
      floor: new Texture(gl, units.floor),
    };
    this.rocks = new Boulders(gl, noiseSeed);
    this.streaks = new Streaks(gl);
    this.dust = new Dust(gl);
  }

  settle() {
    const programs = Object.values(this.programs);
    if (!programs.every((program) => program.isDone(this.canvas.parallel))) return false;
    const { map, mapB, noise, room, night, extra, shade, shadeDepth, depth, air, rays, streak, floor } = units;
    programs.forEach((program) => {
      program.check();
      program.use({
        uTexture: { unit: 0 }, uGlow: { unit: 1 }, uNoise: { unit: noise }, uMapA: { unit: map }, uMapB: { unit: mapB }, uRoom: { unit: room }, uNight: { unit: night }, uPaint: { unit: extra },
        uShade: { unit: shade }, uShadeDepth: { unit: shadeDepth }, uDepth: { unit: depth }, uAir: { unit: air }, uRays: { unit: rays }, uStreak: { unit: streak }, uFloor: { unit: floor },
      });
    });
    return true;
  }

  see(view) {
    return new Eye(view, CONFIG.canvas, this.canvas.size);
  }

  dress(picture, hero, floor) {
    this.textures.room.fill(picture);
    if (floor) this.textures.floor.fill(floor);
    if (this.hero?.id === hero.id) return;
    this.hero?.free();
    this.textures.paint.fill(PaintedBall.paint(hero));
    this.hero = new HeroModel(this.gl, hero);
  }

  shine(toward, heart, half, cast) {
    const { shadows, level } = this;
    const { range, spread, least } = LENS.shade;
    const uShadeNear = ShadowMap.straight(toward, heart, { half, range: range * half }, level.shade);
    shadows.draw('near', () => cast(uShadeNear));
    this.shading = { uShadeNear, uNearSize: [half * 2, (range * half) / 2, spread, least] };
  }

  castHero(uMatrix) {
    this.hero.cast(this.programs.castSolid.use({ uMatrix, uGrow: 0 }));
  }

  castRocks(uMatrix) {
    this.rocks.cast(this.programs.castSolid, uMatrix);
  }

  castPlates(uMatrix, mesh, settings) {
    this.programs.castPlate.use({ uMatrix, uShift: [0, 0, 0, 1], uPull: 0, ...settings });
    mesh.draw();
  }

  castSlabs(uMatrix, settings) {
    this.programs.castSlab.use({ uMatrix, ...settings });
    this.slabs.mesh.draw();
  }

  begin(eye, time, { glass = false } = {}) {
    this.eye = eye;
    this.time = time;
    this.canvas.begin(glass);
    Object.values(this.textures).forEach((texture) => texture.bind());
    this.shadows.bind();
    this.dust.begin();
  }

  backdrop(name, settings) {
    const { gl } = this;
    gl.depthFunc(gl.ALWAYS);
    this.programs[name].use({ ...this.eye.uniforms, ...this.shading, uTime: this.time, ...settings });
    this.canvas.cover();
    gl.depthFunc(gl.LEQUAL);
  }

  renderRocks(light, settings) {
    this.rocks.render(this.programs.stone, { ...light, uHeat: 0, uTurf: 0, ...settings });
  }

  motion(before, { spot = [0, 0, 0], step = [0, 0, 0], size = 1, most = LENS.motion.most } = {}) {
    return { ...this.eye.uniforms, uTime: this.time, uBefore: before.matrix, uHeld: [...spot, size], uHeldStep: step, uMost: most };
  }

  finish(lens, { air = null, light = null, ...extras } = {}) {
    const { canvas, programs, eye, dust, time } = this;
    const uClip = [eye.near, FAR];
    const puffs = dust.list.length && light ? () => dust.render(canvas, programs.puff, eye, { ...eye.uniforms, ...light, uTime: time, uClip }) : null;
    const medium = air && { ...eye.uniforms, ...this.shading, uTime: time, ...air.settings };
    canvas.finish({ ...programs, air: programs[air?.name] }, { ...LENS.plain, uTime: time, ...lens }, { clip: uClip, air: medium, puffs, ...extras });
    this.shadows.unbind();
    return canvas.element;
  }
}
