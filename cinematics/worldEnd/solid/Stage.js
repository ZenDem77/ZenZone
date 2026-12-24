import { CONFIG } from '../../../data/config.js';
import { LENS } from '../../../data/worldEnd/lens.js';
import { Canvas3D } from './gl/Canvas3D.js';
import { Eye } from './gl/Eye.js';
import { Program } from './gl/Program.js';
import { Texture } from './gl/Texture.js';
import { HeroModel } from './shapes/HeroModel.js';
import { Field } from './shapes/Field.js';
import { PaintedBall } from './shapes/PaintedBall.js';
import { Rocks } from './shapes/Rocks.js';
import { Streaks } from './shapes/Streaks.js';
import { SCREEN_VERTEX } from './shaders/common.js';
import { GRASS_FRAGMENT, GRASS_VERTEX, PLATE_FRAGMENT, PLATE_VERTEX } from './shaders/field.js';
import { GROW, LENS_PASS, SHRINK } from './shaders/finish.js';
import { NIGHT } from './shaders/night.js';
import { SOLID_FRAGMENT, SOLID_VERTEX, STREAK_FRAGMENT, STREAK_VERTEX, WAKE_FRAGMENT, WAKE_VERTEX } from './shaders/solids.js';
import { GAP, TOUCH } from './shaders/space.js';
import { Wake } from './shapes/Wake.js';

const SOURCES = {
  night: [SCREEN_VERTEX, NIGHT],
  gap: [SCREEN_VERTEX, GAP],
  touch: [SCREEN_VERTEX, TOUCH],
  solid: [SOLID_VERTEX, SOLID_FRAGMENT],
  grass: [GRASS_VERTEX, GRASS_FRAGMENT],
  plate: [PLATE_VERTEX, PLATE_FRAGMENT],
  streak: [STREAK_VERTEX, STREAK_FRAGMENT],
  wake: [WAKE_VERTEX, WAKE_FRAGMENT],
  shrink: [SCREEN_VERTEX, SHRINK],
  grow: [SCREEN_VERTEX, GROW],
  lens: [SCREEN_VERTEX, LENS_PASS],
};

export class Stage {
  constructor() {
    this.canvas = new Canvas3D();
    this.programs = {};
    this.hero = null;
  }

  static get programNames() {
    return Object.keys(SOURCES);
  }

  static show(ctx, picture) {
    ctx.drawImage(picture, 0, 0, CONFIG.canvas.width, CONFIG.canvas.height);
  }

  get gl() {
    return this.canvas.gl;
  }

  get lost() {
    return this.canvas.lost;
  }

  free() {
    this.canvas.drop();
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }

  compile(name) {
    this.programs[name] = new Program(this.gl, name, ...SOURCES[name]);
  }

  plant() {
    this.field = new Field(this.gl);
  }

  paint(worlds) {
    const { gl } = this;
    const { units, noiseSeed } = LENS;
    this.textures = {
      noise: Texture.noise(gl, units.noise, noiseSeed),
      mapA: new Texture(gl, units.map).fill(worlds.meadow),
      mapB: new Texture(gl, units.mapB).fill(worlds.amber),
      night: new Texture(gl, units.night).fill(worlds.night, { wrap: gl.MIRRORED_REPEAT }),
      room: new Texture(gl, units.room),
      paint: new Texture(gl, units.extra),
    };
    this.rocks = new Rocks(gl, LENS.noiseSeed);
    this.streaks = new Streaks(gl);
    this.wake = new Wake(gl);
  }

  settle() {
    const programs = Object.values(this.programs);
    if (!programs.every((program) => program.isDone(this.canvas.parallel))) return false;
    const { map, mapB, noise, room, night, extra } = LENS.units;
    programs.forEach((program) => {
      program.check();
      program.use({ uNoise: { unit: noise }, uMapA: { unit: map }, uMapB: { unit: mapB }, uRoom: { unit: room }, uNight: { unit: night }, uPaint: { unit: extra } });
    });
    return true;
  }

  see(view) {
    return new Eye(view, CONFIG.canvas, this.canvas.size);
  }

  dress(picture, hero) {
    this.textures.room.fill(picture);
    if (this.hero?.id === hero.id) return;
    this.hero?.free();
    this.textures.paint.fill(PaintedBall.paint(hero));
    this.hero = new HeroModel(this.gl, hero);
  }

  begin(eye, time) {
    this.eye = eye;
    this.time = time;
    this.canvas.begin();
    Object.values(this.textures).forEach((texture) => texture.bind());
  }

  backdrop(name, settings) {
    this.programs[name].use({ ...this.eye.uniforms, uTime: this.time, ...settings });
    this.canvas.cover();
  }

  finish(settings) {
    const { shrink, grow, lens } = this.programs;
    this.canvas.finish({ shrink, grow, lens }, { ...LENS.plain, uTime: this.time, ...settings });
    return this.canvas.element;
  }
}
