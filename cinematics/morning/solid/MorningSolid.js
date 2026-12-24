import { LAND } from '../../../data/morning/land.js';
import { LENS } from '../../../data/worldEnd/lens.js';
import { MORNING } from '../../../data/morning/script.js';
import { SOLID_MORNING } from '../../../data/morning/solid.js';
import { CONFIG } from '../../../data/config.js';
import { Hero } from '../../worldEnd/Hero.js';
import { Tint } from '../../worldEnd/Tint.js';
import { Track } from '../../worldEnd/Track.js';
import { Eye } from '../../worldEnd/solid/gl/Eye.js';
import { Frame } from '../../worldEnd/solid/gl/Frame.js';
import { Mesh } from '../../worldEnd/solid/gl/Mesh.js';
import { MeshShelf } from '../../worldEnd/solid/gl/MeshShelf.js';
import { Program } from '../../worldEnd/solid/gl/Program.js';
import { Texture } from '../../worldEnd/solid/gl/Texture.js';
import { Vec } from '../../worldEnd/solid/gl/Vec.js';
import { SCREEN_VERTEX } from '../../worldEnd/solid/shaders/common.js';
import { GROW, SHRINK } from '../../worldEnd/solid/shaders/finish.js';
import { SOLID_VERTEX, STREAK_FRAGMENT, STREAK_VERTEX } from '../../worldEnd/solid/shaders/solids.js';
import { HeroModel } from '../../worldEnd/solid/shapes/HeroModel.js';
import { PaintedBall } from '../../worldEnd/solid/shapes/PaintedBall.js';
import { Highlands } from '../Highlands.js';
import { MorningCast } from '../MorningCast.js';
import { MorningPlay } from '../MorningPlay.js';
import { LandMesh } from './LandMesh.js';
import { MorningCanvas } from './MorningCanvas.js';
import { MorningLight } from './MorningLight.js';
import { Puffs } from './Puffs.js';
import { Scenery } from './Scenery.js';
import { ShadowMap } from './ShadowMap.js';
import { Sparks } from './Sparks.js';
import { ZenShape } from './ZenShape.js';
import { AIR, BLEND, FOCUS, GRADE, SOFTEN } from './shaders/air.js';
import { CARD_FRAGMENT, CARD_VERTEX, FLAME_FRAGMENT, GATE_FRAGMENT, PUFF_FRAGMENT, PUFF_VERTEX } from './shaders/cards.js';
import { CAST_CARD_FRAGMENT, CAST_FRAGMENT } from './shaders/casts.js';
import { LAND_FRAGMENT, LAND_VERTEX } from './shaders/land.js';
import { SKY } from './shaders/sky.js';
import { HERO_FRAGMENT, THING_FRAGMENT, THING_VERTEX, ZEN_FRAGMENT } from './shaders/things.js';

const SOURCES = {
  sky: [SCREEN_VERTEX, SKY],
  land: [LAND_VERTEX, LAND_FRAGMENT],
  thing: [THING_VERTEX, THING_FRAGMENT],
  hero: [SOLID_VERTEX, HERO_FRAGMENT],
  zen: [SOLID_VERTEX, ZEN_FRAGMENT],
  gate: [CARD_VERTEX, GATE_FRAGMENT],
  card: [CARD_VERTEX, CARD_FRAGMENT],
  flame: [CARD_VERTEX, FLAME_FRAGMENT],
  puff: [PUFF_VERTEX, PUFF_FRAGMENT],
  streak: [STREAK_VERTEX, STREAK_FRAGMENT],
  castThing: [THING_VERTEX, CAST_FRAGMENT],
  castHero: [SOLID_VERTEX, CAST_FRAGMENT],
  castCard: [CARD_VERTEX, CAST_CARD_FRAGMENT],
  air: [SCREEN_VERTEX, AIR],
  soften: [SCREEN_VERTEX, SOFTEN],
  blend: [SCREEN_VERTEX, BLEND],
  focus: [SCREEN_VERTEX, FOCUS],
  shrink: [SCREEN_VERTEX, SHRINK],
  grow: [SCREEN_VERTEX, GROW],
  grade: [SCREEN_VERTEX, GRADE],
};
const { units, door, fire, sky, air, focus, grade, lens, sizes } = SOLID_MORNING;
const FAR = 4000;
const paint = Object.fromEntries(Object.entries(SOLID_MORNING.colors).map(([name, color]) => [name, Tint.linear(color)]));

export class MorningSolid {
  constructor(level) {
    this.canvas = new MorningCanvas();
    this.programs = {};
    this.textures = {};
    this.cast = null;
    this.armed = false;
    this.shadows = new ShadowMap(this.gl);
    this.landMesh = new LandMesh();
    this.scenery = new Scenery(this.gl);
    this.sparks = new Sparks(this.gl);
    this.tune(level);
  }

  static get programNames() {
    return Object.keys(SOURCES);
  }

  get gl() {
    return this.canvas.gl;
  }

  get lost() {
    return this.canvas.lost;
  }

  tune(level) {
    this.level = level;
    this.canvas.resize(level.size);
    this.shadows.resize(level.shade);
  }

  compile(name) {
    this.programs[name] = new Program(this.gl, name, ...SOURCES[name]);
  }

  settle() {
    const programs = Object.values(this.programs);
    if (!programs.every((program) => program.isDone(this.canvas.parallel))) return false;
    programs.forEach((program) => {
      program.check();
      program.use({ uNoise: { unit: units.noise }, uPaint: { unit: units.paint }, uShade: { unit: units.shade }, uShadeDepth: { unit: units.shadeDepth }, uDepth: { unit: units.depth } });
    });
    return true;
  }

  static get buildSteps() {
    return [...Array.from({ length: SOLID_MORNING.land.parts }, (_, part) => ['land', part]), ...['plant', 'settle', 'dress'].map((name) => ['scenery', name]), ['all']];
  }

  construct([place, part]) {
    if (place === 'land') this.landMesh.shapePart(part);
    else if (place === 'scenery') this.scenery[part]();
    else this.build();
  }

  build() {
    const { gl } = this;
    this.land = new Mesh(gl, this.landMesh.data, { parts: [3, 3, 3], places: null });
    this.landMesh = null;
    this.card = new Mesh(gl, [-1, -1, 1, -1, -1, 1, 1, 1], { parts: [2], mode: gl.TRIANGLE_STRIP, places: null });
    this.shelf = new MeshShelf(gl);
    this.zen = this.shelf.mesh(ZenShape.build());
    this.puffs = new Puffs(gl, this.scenery.homes);
  }

  dress(player) {
    const { gl } = this;
    const hero = new Hero(player);
    this.hero = new HeroModel(gl, hero);
    this.textures.noise = Texture.noise(gl, units.noise, LENS.noiseSeed);
    this.textures.paint = new Texture(gl, units.paint).fill(PaintedBall.paint(hero));
    this.sheets = { zen: MorningCast.canvas(sizes.zen), snow: MorningCast.canvas(sizes.snow) };
  }

  join(cast) {
    const { gl } = this;
    this.cast = cast;
    this.armed = !cast.stage.hero.unarmed;
    ['zen', 'snow', 'folk'].forEach((name) => { this.textures[name] ??= new Texture(gl, units[name]); });
    this.textures.folk.fill(cast.paintFolk(), { premultiplied: true });
    this.textures.zen.fill(cast.paintZen(this.sheets.zen, 0), { premultiplied: true });
    this.dipped = 0;
  }

  show(ctx, time) {
    ctx.drawImage(this.render(time), 0, 0, CONFIG.canvas.width, CONFIG.canvas.height);
  }

  render(time) {
    const { canvas, scenery, programs, puffs } = this;
    this.time = time;
    this.eye = new Eye(MorningPlay.view(time), CONFIG.canvas, canvas.size);
    this.actors = { hero: MorningPlay.hero(time), snow: MorningPlay.companion(time), zen: MorningPlay.zen(time) };
    this.light = new MorningLight(this.level.shade, this.cast.folk.length).at(time, this.eye, this.actors);
    this.day = this.light.uniforms.uDay;
    this.folk = this.day > 0 ? MorningPlay.folk(this.cast.folk.length, time) : [];
    this.repaint();
    this.pose();
    Object.values(this.textures).forEach((texture) => texture.bind());
    const { eye, light, actors } = this;
    const views = new MorningLight(this.level.shade, 0).matrices(light);
    this.renderShadows(views);
    this.settings = { ...light.uniforms, ...views };
    canvas.begin();
    this.shadows.bind();
    if (actors.hero.shown) this.hero.render(programs.hero, { ...this.settings, uFloor: actors.hero.ground, uLift: 1.1, uKeyColor: [1, 1, 1] });
    scenery.draw(programs.thing, this.settings);
    this.folk.filter(({ waving }) => waving > 0).forEach(({ at, size, sway, waving }) => scenery.wave(programs.thing, Vec.add(at, [size * (1.08 + sway * 0.34), size * (0.2 + 0.95 * waving) - Math.abs(sway) * size * 0.1, 0.12]), size * 0.25));
    this.renderLand();
    this.renderSky();
    this.renderGlass();
    this.sparks.render(canvas, programs.streak, eye, { ...this, windows: scenery.windows });
    puffs.gather(time, { light: this.day, open: MorningPlay.door(time), hero: actors.hero });
    canvas.finish(programs, this.finishing());
    this.shadows.unbind();
    return canvas.element;
  }

  pose() {
    const { hero, time, armed, actors } = this;
    const { at, yaw, swing, pitch, rise, wind } = actors.hero;
    if (actors.hero.shown) hero.ready({ at, yaw, pitch, rise, roll: swing * 0.055, time, wind, armed, swing });
  }

  repaint() {
    const { zen, snow } = this.actors;
    const { textures, sheets, cast } = this;
    const dipped = Math.round(zen.dip * 4) / 4;
    if (zen.shown && dipped !== this.dipped) {
      this.dipped = dipped;
      textures.zen.fill(cast.paintZen(sheets.zen, dipped), { premultiplied: true });
    }
    if (snow.shown) textures.snow.fill(cast.paintCompanion(sheets.snow, snow), { premultiplied: true });
  }

  renderShadows(views) {
    const { shadows, light, actors } = this;
    const stage = (uMatrix, layer) => {
      const { gl } = this;
      this.scenery.draw(this.programs.castThing, { uMatrix, uTime: this.time }, layer);
      if (actors.hero.shown) this.hero.cast(this.programs.castHero.use({ uMatrix }));
      gl.disable(gl.CULL_FACE);
      if (this.folk.length) this.castFolk(uMatrix);
    };
    if (light.shadows.sun) {
      shadows.draw('near', () => stage(views.uShadeNear, 'near'));
      shadows.draw('far', () => stage(views.uShadeFar, 'far'));
    }
    if (light.shadows.lamp) {
      shadows.draw('lamp', () => {
        if (actors.hero.shown) this.hero.cast(this.programs.castHero.use({ uMatrix: views.uShadeLamp }));
      });
    }
  }

  castFolk(uMatrix) {
    const { right, up } = ShadowMap.across(this.light.heading);
    this.programs.castCard.use({ uMatrix, uPicture: { unit: units.folk }, uLeast: 0.5 });
    this.folk.forEach((person) => {
      const { at, size, cell } = this.seat(person);
      this.programs.castCard.set({ uAt: at, uAcross: Vec.scale(right, size), uTall: Vec.scale(up, size), uCell: cell });
      this.card.draw();
    });
  }

  renderSky() {
    const { gl, programs, eye, time, settings } = this;
    const { rise } = MORNING.sun;
    programs.sky.use({
      ...eye.uniforms, uTime: time, uSun: MorningPlay.sun(time).toward, uDay: settings.uDay, uHigh: sky.high, uLow: sky.low, uGlow: sky.glow, uCloudDark: sky.dark, uCloudLit: sky.lit,
      uDisc: sky.disc * settings.uDay, uAurora: sky.aurora * (1 - settings.uDay), uRisen: 0.35 + 0.65 * Track.ramp(Track.at(rise, time), -0.05, 0.03),
    });
    gl.depthRange(1, 1);
    this.canvas.cover();
    gl.depthRange(0, 1);
  }

  renderLand() {
    const { settings, time } = this;
    const { hero } = this.actors;
    const { first, second } = MorningPlay.prints(time);
    const { from, side, step, width, length, second: other } = MORNING.prints;
    const { start, length: long, across } = MORNING.path;
    this.programs.land.use({
      ...settings,
      uGrass: paint.grass, uRock: paint.rock, uSand: paint.sand, uWater: paint.water,
      uShine: Vec.mix([0.03, 0.035, 0.1], sky.low, settings.uDay),
      uPath: [start, long, across],
      uPrint: [from, side, width, length],
      uWalk: [step, first, other.step, second],
      uNear: LAND.snow.near,
      uFeet: [hero.at[0], hero.at[2], 1.05, hero.shown ? 1 : 0],
    });
    this.land.draw();
  }

  renderGlass() {
    const { gl, folk } = this;
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    this.renderGate();
    const [, fireZ] = MORNING.fire.at;
    const seated = folk.toSorted((a, b) => a.at[2] - b.at[2]);
    seated.filter(({ at }) => at[2] < fireZ).forEach((person) => this.renderPerson(person));
    if (folk.length) this.renderFlames(this.day);
    seated.filter(({ at }) => at[2] >= fireZ).forEach((person) => this.renderPerson(person));
    this.renderCompanion();
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }

  renderGate() {
    const { gl, time, eye, programs, settings } = this;
    const open = MorningPlay.door(time);
    if (open <= 0 || eye.at[2] > -0.5) return;
    const { center: [x, y], reach: [, tall] } = MORNING.door;
    const size = tall * door.halo;
    programs.gate.use({ uMatrix: eye.matrix, uEye: eye.at, uAt: [x, y, 0], uAcross: [-size, 0, 0], uTall: [0, size, 0], uGate: settings.uGate, uTime: time, uOpen: open });
    this.card.draw();
    const { zen } = this.actors;
    if (!zen.shown) return;
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    programs.zen.use({ ...settings, uPicture: { unit: units.zen }, uGrow: 0, uModel: Frame.turned({ at: Vec.add(zen.at, [0, 0, -0.42]), yaw: zen.yaw, pitch: zen.pitch, scale: zen.size }) });
    this.zen.draw();
    gl.enable(gl.BLEND);
    gl.depthMask(false);
  }

  renderFlames(strength) {
    const { programs, eye, card, time } = this;
    const [x, y, z] = Highlands.ground(...MORNING.fire.at);
    programs.flame.use({ uMatrix: eye.matrix, uTime: time, uStrength: Math.min(1, strength * 3) });
    for (let index = 0; index < fire.cards; index++) {
      const turn = index * 2.4;
      const tall = fire.tall * (1 - (index % 3) * 0.17) * (1 + 0.07 * Math.sin(time * 7 + index * 2));
      const spot = [x + Math.cos(turn) * 0.24, y + 0.1 + tall * 0.5, z + Math.sin(turn) * 0.24];
      programs.flame.set({ uAt: spot, uAcross: Vec.scale(eye.right, fire.wide * (1 - (index % 2) * 0.2)), uTall: [0, tall * 0.5, 0], uSeed: index * 3.7 });
      card.draw();
    }
  }

  billboard(at, size, { lean = 0, cell = [0, 0, 1, 1], unit, own = 0, solid = 0, round = [0.6, 0] }) {
    const { eye, programs, settings } = this;
    const [cos, sin] = [Math.cos(lean), Math.sin(lean)];
    const across = Vec.scale(Vec.add(Vec.scale(eye.right, cos), eye.up, sin), size);
    const tall = Vec.scale(Vec.add(Vec.scale(eye.up, cos), eye.right, -sin), size);
    programs.card.use({ ...settings, uAt: at, uAcross: across, uTall: tall, uPicture: { unit }, uCell: cell, uOwn: own, uSolid: solid, uRound: round });
    this.card.draw();
    this.press({ uMatrix: eye.matrix, uAt: at, uAcross: across, uTall: tall, uPicture: { unit }, uCell: cell, uLeast: 0.6 });
  }

  press(settings) {
    const { gl } = this;
    gl.colorMask(false, false, false, false);
    gl.depthMask(true);
    this.programs.castCard.use(settings);
    this.card.draw();
    gl.depthMask(false);
    gl.colorMask(true, true, true, true);
  }

  seat({ index, at, size }) {
    const count = this.cast.folk.length;
    return { at: Vec.add(at, [0, size * 0.18, 0]), size: size * 1.75, cell: [index / count, 0, 1 / count, 1] };
  }

  renderPerson(person) {
    const { at, size, cell } = this.seat(person);
    this.billboard(at, size, { unit: units.folk, lean: person.sway * 0.13 + person.lean, cell, solid: 1, round: [0.62, -0.18] });
  }

  renderCompanion() {
    const { snow } = this.actors;
    if (!snow.shown) return;
    const { own: [dark, bright], flash } = SOLID_MORNING.wisp;
    this.billboard(snow.at, MORNING.snow.size * 1.75, { unit: units.snow, own: dark + (bright - dark) * this.day + snow.glow * flash, round: [0.42, 0] });
  }

  finishing() {
    const { eye, light, programs, settings, time, day, level, canvas, puffs } = this;
    const spot = eye.project(Vec.add(eye.at, Vec.scale(MorningPlay.sun(time).toward, 1000)));
    const seen = spot.depth > 0 && day > 0 ? lens.uFlare * light.uniforms.uSunColor[0] / SOLID_MORNING.sun.color[0] : 0;
    const open = Track.at(focus.open, time);
    return {
      clip: [eye.near, FAR],
      air: level.rich ? { ...settings, ...eye.uniforms, uAirSet: [air.night + (air.day - air.night) * day, air.reach, air.occlusion, air.radius] } : null,
      focus: level.rich ? [Track.at(focus.far, time), open, focus.most] : null,
      puffs: (depth) => puffs.render(canvas, programs.puff, eye, { ...settings, ...depth }),
      grade: {
        ...lens,
        uTime: time,
        uExposure: Track.at(SOLID_MORNING.exposure, time),
        uPunch: Track.at(grade.punch, time),
        uColor: Track.at(grade.color, time),
        uShadows: Track.at(grade.shadows, time),
        uLights: Track.at(grade.lights, time),
        uFlare: [spot.x / CONFIG.canvas.width, 1 - spot.y / CONFIG.canvas.height, seen, 0],
        uFlareColor: [1.5, 0.82, 0.42],
      },
    };
  }

  free() {
    const { gl } = this;
    [this.hero, this.scenery, this.sparks, this.puffs, this.shelf, this.land, this.card, this.shadows, ...Object.values(this.textures), ...Object.values(this.programs)].filter(Boolean).forEach((thing) => thing.free());
    this.canvas.drop();
    gl.getExtension('WEBGL_lose_context')?.loseContext?.();
  }
}
