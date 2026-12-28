import { MOONLESS_LOOK } from '../../../../data/ultimates/moonlessLook.js';
import { CONFIG } from '../../../../data/config.js';
import { SOLID_ULTIMATE } from '../../../../data/ultimates/solid.js';
import { Eye } from '../../../worldEnd/solid/gl/Eye.js';
import { SCREEN_VERTEX } from '../../../worldEnd/solid/shaders/common.js';
import { RAYS, STREAKED } from '../../../worldEnd/solid/shaders/post.js';
import { ShadowMap } from '../../../morning/solid/ShadowMap.js';
import { SOLID_VERTEX } from '../../../worldEnd/solid/shaders/solids.js';
import { Vec } from '../../../worldEnd/solid/gl/Vec.js';
import { GRASS_FRAGMENT, GROUND_VERTEX } from '../shaders/field.js';
import { BEAMS } from '../shaders/moon/beams.js';
import { BODY_CAST, BODY_FRAGMENT, BODY_VERTEX } from '../shaders/moon/body.js';
import { FLOOR_FRAGMENT, RINGS } from '../shaders/moon/floor.js';
import { MOON_FINISH, MOTION } from '../shaders/moon/lens.js';
import { NIGHT } from '../shaders/moon/night.js';
import { lasting, PRINTED } from '../shaders/moon/print.js';
import { REEDS_VERTEX } from '../shaders/moon/reeds.js';
import { CARVED, ISLES, riven, RIVEN_SLAB } from '../shaders/moon/rift.js';
import { dusky, moonlit } from '../shaders/moon/sheet.js';
import { STEEL_HERO } from '../shaders/moon/steel.js';
import { UltimateSolid } from '../UltimateSolid.js';
import { FoeBodies } from './FoeBodies.js';
import { MoonCanvas } from './MoonCanvas.js';

const { shade } = SOLID_ULTIMATE;
const { units, mirror, motion, levels, body, lines, feet } = MOONLESS_LOOK;
const DUSKY = ['stone', 'block'];
const NONE = [0, 0, 0, 0];

export class MoonSolid extends UltimateSolid {
  static levels = levels;

  createCanvas() {
    return new MoonCanvas();
  }

  static sources(kind) {
    const sources = super.sources(kind);
    DUSKY.forEach((name) => { sources[name] = [sources[name][0], dusky(sources[name][1])]; });
    return {
      ...sources,
      slab: [sources.slab[0], dusky(lasting(RIVEN_SLAB))],
      serpent: [sources.serpent[0], dusky(sources.serpent[1])],
      night: [SCREEN_VERTEX, NIGHT],
      water: [GROUND_VERTEX, lasting(FLOOR_FRAGMENT)],
      printed: [SCREEN_VERTEX, PRINTED],
      reeds: [riven(REEDS_VERTEX), moonlit(GRASS_FRAGMENT)],
      ronin: [SOLID_VERTEX, STEEL_HERO],
      carved: [SCREEN_VERTEX, CARVED],
      glassSlab: [sources.slab[0], dusky(sources.slab[1])],
      body: [BODY_VERTEX, BODY_FRAGMENT],
      castBody: [BODY_VERTEX, BODY_CAST],
      beams: [SCREEN_VERTEX, BEAMS],
      motion: [SCREEN_VERTEX, MOTION],
      rays: [SCREEN_VERTEX, RAYS],
      streaked: [SCREEN_VERTEX, STREAKED],
      reveal: [SCREEN_VERTEX, MOON_FINISH],
    };
  }

  settle() {
    if (!super.settle()) return false;
    Object.values(this.programs).forEach((program) => program.use({ uMirror: { unit: units.mirror }, uPitMap: { unit: units.wound } }));
    return true;
  }

  build() {
    super.build();
    this.bodies = new FoeBodies(this.shelf, body);
  }

  open(state, ultimate, solid) {
    const play = super.open(state, ultimate, solid);
    this.bodies.floor = (spot) => play.floorAt(spot);
    if (ultimate.actors) this.bodies.grow(ultimate.actors.length);
    return play;
  }

  showFoes(sheet) {
    super.showFoes(sheet);
    this.bodies.take(sheet, this.ground.foes.length);
  }

  isDeep(ink) {
    return !ink && Boolean(this.play.deep);
  }

  programsFor(ink) {
    const { programs } = this;
    if (!this.isDeep(ink)) return super.programsFor(ink);
    return { ...programs, hero: programs.ronin, ground: programs.water, grass: programs.reeds, sky: programs.night, air: programs.beams, grade: programs.reveal };
  }

  render(time, framing, { ink = null } = {}) {
    this.deep = this.isDeep(ink);
    if (this.deep) this.bodies.grow(body.each);
    this.framing = framing;
    this.clear = ink?.clear ?? null;
    return super.render(time, framing, { ink });
  }

  standFoes(time, top, flashes) {
    const foes = super.standFoes(time, top, flashes);
    if (this.clear !== null) return foes.filter(({ at, size }) => Vec.dot(Vec.sub(at, this.eye.at), this.eye.forward) - size > this.clear);
    if (!this.deep) return foes;
    return foes.map((foe) => {
      const { index } = foe;
      if (foe.serpent || !this.bodies.shapes[index]) return foe;
      const enemy = this.ground.foes[index];
      const solid = this.bodies.stand({ ...this.play.body(enemy, index, time), index, spot: this.ground.place(enemy), size: foe.size, top });
      return { ...foe, solid, ...this.play.glow(enemy, index, time) };
    });
  }

  foeSpots() {
    const spots = super.foeSpots();
    const [x, y, z] = this.figures.at(-1)?.at ?? [0, -1, 0];
    if (!this.deep || y < 0 || spots.uFoeCount >= SOLID_ULTIMATE.foes.most) return spots;
    spots.uFoes.all.set([x, y + feet.high, z, feet.wide], spots.uFoeCount * 4);
    return { ...spots, uFoeCount: spots.uFoeCount + 1 };
  }

  goneShare(enemy, time) {
    return this.deep ? this.play.gone(enemy, time) : super.goneShare(enemy, time);
  }

  castFoes(uMatrix, toward) {
    if (!this.deep) {
      super.castFoes(uMatrix, toward);
      return;
    }
    this.gl.disable(this.gl.CULL_FACE);
    this.programs.castBody.use({ uMatrix });
    this.foes.filter(({ solid }) => solid).forEach(({ solid, gone }) => {
      this.programs.castBody.set({ uGone: gone });
      this.bodies.draw(this.programs.castBody, solid, this.eye.at);
    });
    this.castSerpent(uMatrix);
  }

  renderFoes(settings) {
    if (!this.deep) {
      super.renderFoes(settings);
      return;
    }
    const { gl, bodies } = this;
    const flat = this.cards.filter(({ solid }) => !solid);
    if (flat.length) this.renderCards(settings, flat);
    gl.disable(gl.CULL_FACE);
    const program = this.programs.body.use(settings);
    this.foes.filter(({ solid }) => solid).forEach(({ solid, cell, flash, thin, gone, seam, warm }) => {
      program.set({ uCell: cell, uFlash: flash, uThin: thin, uGone: gone, uSeam: [seam, 0], uWarm: warm });
      bodies.draw(program, solid, settings.uEye);
    });
    this.renderSerpent(settings);
  }

  finishing(time, plain, ink) {
    const settings = super.finishing(time, plain, ink);
    if (!this.deep) return settings;
    const { play, level, eye } = this;
    const { source, power, streak, tint } = play.shine(time, eye);
    settings.grade.uShine = level.lines ? [power, streak, 0] : [0, 0, 0];
    settings.grade.uShineTint = tint;
    return { ...settings, lines: level.lines && plain < 0.9 ? { source, reach: lines.reach } : null, motion: this.motionAt(time, plain) };
  }

  motionAt(time, plain) {
    const { play, level, eye } = this;
    const share = level.blur && plain < 0.5 ? play.rush(time) : 0;
    if (share <= 0) return null;
    const before = this.see(Math.max(play.shotAt(time).start, time - motion.shutter), this.framing);
    return { ...eye.uniforms, uBefore: before.matrix, uMost: motion.most * share, uTime: time };
  }

  mirrored(settings) {
    const flip = ([x, y, z]) => [x, -y, z];
    const matrix = Float32Array.from(settings.uMatrix, (value, index) => (index >= 4 && index < 8 ? -value : value));
    [0, 1, 2, 3].forEach((column) => { matrix[column * 4 + 2] = (column === 1 ? mirror.lift : 0) - matrix[column * 4 + 3]; });
    return { ...settings, uMatrix: matrix, uEye: flip(settings.uEye), uRight: flip(settings.uRight), uUp: flip(settings.uUp), uForward: flip(settings.uForward), uPixel: settings.uPixel / mirror.share };
  }

  renderBefore(time, plain) {
    if (!this.deep) return;
    const { play, level, canvas, eye, settingsNow: settings } = this;
    const { width, height } = canvas;
    play.falls = this.bodies.hits;
    const [amount, front, waves, rings] = play.flood(time);
    const shown = level.mirror && amount > 0.003 && plain < 0.98 && eye.at[1] > 0.05;
    const all = new Float32Array(RINGS * 4);
    const isles = new Float32Array(ISLES * 4);
    const kept = play.isles.slice(0, ISLES);
    kept.forEach((isle, index) => isles.set(isle, index * 4));
    play.rings(time).sort((a, b) => b[3] - a[3]).slice(0, RINGS).forEach((ring, index) => all.set(ring, index * 4));
    Object.assign(settings, play.moonlight(time), { uFlood: [amount, front, waves, rings], uRings: { each: 4, all }, uMirrorSet: [1 / width, 1 / height, shown ? 1 : 0, mirror.strength], uDetail: level.detail, uIsles: { each: 4, all: isles }, uIsleCount: kept.length, uFalls: play.falling(time), uBeam: level.beams ? play.beam(time) : NONE, ...this.steel(time) });
    settings.uPrint = 0;
    canvas.carve(this.programs.carved, settings, { play, share: play.ruin.opened(time) });
    if (!shown) return;
    const glass = this.mirrored(settings);
    canvas.reflect(() => {
      const { used } = this;
      this.used = { ...used, slab: used.glassSlab };
      this.renderSolids(time, glass);
      this.used = used;
      this.renderSky(time, glass);
      this.renderLights(time, plain, glass);
    });
  }

  overhead([x, z], reach) {
    const { topFov, near } = SOLID_ULTIMATE.view;
    return new Eye({ at: [x, reach / Math.tan((topFov * Math.PI) / 360), z], pitch: -90, fov: topFov, near }, CONFIG.canvas, this.canvas.size);
  }

  print({ time, melt }) {
    const { play, canvas, programs, textures } = this;
    const { uRuin: [x, z, reach], ...ruin } = play.ruin.at(time);
    const light = play.light(time);
    this.deep = true;
    this.used = this.programsFor(null);
    Object.assign(this, { time, eye: this.overhead([x, z], reach), foes: [], figures: [], beasts: [], relics: [], shape: null, broken: true });
    this.rocks.begin();
    Object.values(textures).forEach((texture) => texture.bind());
    const uShadeNear = ShadowMap.straight(light.uKey, [x, 0, z], shade, this.level.shade);
    this.renderShadows(uShadeNear, light.uKey, 0);
    this.settingsNow = {
      ...this.settingsNow, ...this.eye.uniforms, ...light, ...ruin, ...play.rubble(time), ...this.lampsOf([]), ...this.foeSpots(),
      uRuin: [x, z, reach, 1], uMelt: melt, uTime: time, uPlain: 1, uPrint: 1, uTall: 0, uVeil: NONE, uFlood: NONE, uSheet: NONE, uFalls: 0, uShadeNear,
    };
    canvas.carve(programs.carved, this.settingsNow, { play, share: play.ruin.opened(time) });
    this.shadows.bind();
    canvas.begin();
    programs.slab.use(this.settingsNow);
    this.slabs.draw();
    programs.water.use(this.settingsNow);
    this.floor.draw();
    canvas.print(programs.printed);
    this.shadows.unbind();
    return { picture: MoonSolid.cropped(canvas.element), reach: reach * SOLID_ULTIMATE.unit, x: play.ground.origin.x + x * SOLID_ULTIMATE.unit, y: play.ground.origin.y + z * SOLID_ULTIMATE.unit };
  }

  static cropped(element) {
    const { width, height } = element;
    const picture = Object.assign(document.createElement('canvas'), { width: height, height });
    picture.getContext('2d').drawImage(element, (height - width) / 2, 0);
    return picture;
  }

  steel(time) {
    const { weapon } = this.hero;
    const { curve, length } = weapon.settings;
    return { uBlade: [weapon.length, (curve / length) * weapon.length, weapon.width(0), 0], uGlint: this.play.glint(time) };
  }
}
