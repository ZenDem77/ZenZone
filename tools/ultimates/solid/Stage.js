import { CONFIG } from '../../../data/config.js';
import { LENS } from '../data/lens.js';
import { Canvas3D } from './gl/Canvas3D.js';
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
    const { width, height } = CONFIG.canvas;
    this.canvas = new Canvas3D(width, height);
    this.programs = Object.fromEntries(Object.entries(SOURCES).map(([name, [vertex, fragment]]) => [name, new Program(this.canvas.gl, name, vertex, fragment)]));
  }

  static async build(worlds, breathe) {
    const stage = new Stage();
    stage.field = new Field(stage.gl);
    await breathe();
    stage.paint(worlds);
    await breathe();
    await stage.compile();
    return stage;
  }

  get gl() {
    return this.canvas.gl;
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

  async compile() {
    const { parallel } = this.canvas;
    const programs = Object.values(this.programs);
    while (!programs.every((program) => program.isDone(parallel))) await new Promise((done) => setTimeout(done, LENS.poll));
    const { map, mapB, noise, room, night, extra } = LENS.units;
    programs.forEach((program) => {
      program.check();
      program.use({ uNoise: { unit: noise }, uMapA: { unit: map }, uMapB: { unit: mapB }, uRoom: { unit: room }, uNight: { unit: night }, uPaint: { unit: extra } });
    });
  }

  dress(picture, hero) {
    this.textures.room.fill(picture);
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
