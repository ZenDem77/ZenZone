import { DAGGER_SOLID } from '../../../data/dagger/solid.js';
import { DomainArt } from '../../../effects/dagger/DomainArt.js';
import { Hero } from '../../worldEnd/Hero.js';
import { Tint } from '../../worldEnd/Tint.js';
import { Frame } from '../../worldEnd/solid/gl/Frame.js';
import { Texture } from '../../worldEnd/solid/gl/Texture.js';
import { SOLID_VERTEX } from '../../worldEnd/solid/shaders/solids.js';
import { Mirror } from '../../ultimates/solid/Mirror.js';
import { UltimateSolid } from '../../ultimates/solid/UltimateSolid.js';
import { BladeWings } from './BladeWings.js';
import { BoltShape } from './BoltShape.js';
import { ChainShape } from './ChainShape.js';
import { DaggerCanvas } from './DaggerCanvas.js';
import { FlameRing } from './FlameRing.js';
import { Statues } from './Statues.js';
import { BOLT_FRAGMENT, BOLT_VERTEX, SHADE_FRAGMENT, UMBRA_BLOCK, UMBRA_GRADE, UMBRA_GRASS, UMBRA_GROUND, UMBRA_SKY } from './shaders/umbra.js';

const { levels, units, mirror: MIRROR, iron: IRON, hot: HOT, shade: SHADE, drained: DRAINED, floor: FLOOR } = DAGGER_SOLID;
const UNUSED = ['ink', 'slab', 'castSlab', 'relic'];
const STILL = Frame.of();
const NONE = [0, 0, 0, 0];

export class DaggerSolid extends UltimateSolid {
  static levels = levels;

  createCanvas() {
    return new DaggerCanvas();
  }

  static sources() {
    const sources = super.sources('moonless');
    UNUSED.forEach((name) => delete sources[name]);
    return {
      ...sources,
      sky: [sources.sky[0], UMBRA_SKY],
      ground: [sources.ground[0], UMBRA_GROUND],
      grass: [UMBRA_GRASS, sources.grass[1]],
      block: [sources.block[0], UMBRA_BLOCK],
      grade: [sources.grade[0], UMBRA_GRADE],
      shade: [SOLID_VERTEX, SHADE_FRAGMENT],
      bolt: [BOLT_VERTEX, BOLT_FRAGMENT],
    };
  }

  settle() {
    if (!super.settle()) return false;
    Object.values(this.programs).forEach((program) => program.use({ uMirror: { unit: units.mirror }, uDomain: { unit: units.domain } }));
    return true;
  }

  build() {
    super.build();
    const { shelf, gl } = this;
    this.shapes = { iron: new ChainShape(shelf, IRON), hot: new ChainShape(shelf, HOT) };
    this.bolts = new BoltShape(shelf, gl);
    this.rim = new FlameRing(shelf);
    this.blades = [];
    this.textures.domain = new Texture(gl, units.domain).fill(DaggerSolid.paintDomain(this.settings.radius));
  }

  dress(player) {
    const { hero } = this;
    super.dress(player);
    if (this.hero === hero) return;
    this.statues?.free();
    this.statues = new Statues(this.gl, new Hero(player));
  }

  free() {
    this.statues?.free();
    super.free();
  }

  static paintDomain(radius) {
    const { size, share } = FLOOR;
    const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size });
    const ctx = canvas.getContext('2d');
    ctx.scale(size / (radius * 2 * share), size / (radius * 2 * share));
    ctx.translate(radius * share, radius * share);
    DomainArt.still(radius).floor(ctx);
    return canvas;
  }

  open(state, ultimate, solid) {
    const play = super.open(state, ultimate, solid);
    this.hero.gear.fill(state.player.current.share);
    return play;
  }

  renderShadows(uMatrix, toward, tall) {
    this.weave();
    super.renderShadows(uMatrix, toward, tall);
  }

  weave() {
    const { play, time, hero, shapes, bolts, rim } = this;
    Object.values(shapes).forEach((shape) => shape.begin());
    play.chains(time, shapes);
    this.blades = [];
    BladeWings.each(hero.model, play.wings(time), time, ({ pointAt, count, size, blade }) => {
      shapes.iron.add(pointAt, count, size * hero.size);
      this.blades.push(blade);
    });
    Object.values(shapes).forEach((shape) => shape.load());
    this.wings = BladeWings.blades(this.blades, hero.weapon.dagger, hero.size);
    bolts.begin();
    play.bolts(time, bolts);
    this.burning = rim.piece(time, play.flames(time));
    this.dancers = play.shades(time).map((pose) => ({ ...pose, ...this.statues.stand(pose) }));
  }

  get still() {
    return [...Object.values(this.shapes).map(({ piece }) => piece).filter(Boolean), ...this.wings];
  }

  castFoes(uMatrix, toward) {
    const { castSolid } = this.programs;
    if (this.level.shades) this.dancers.filter(({ gone }) => gone <= 0).forEach(({ solids, flames }) => [...solids, ...flames].forEach(({ mesh, frame, flow = NONE }) => {
      castSolid.set({ uModel: frame, uFlow: flow });
      mesh.draw();
    }));
    castSolid.set({ uFlow: NONE });
    this.still.forEach(({ mesh, frame }) => {
      castSolid.set({ uModel: frame, uGrow: 0 });
      mesh.draw();
    });
    super.castFoes(uMatrix, toward);
  }

  renderBefore(time, plain) {
    const { play, level, canvas, eye, settingsNow: settings } = this;
    const { width, height } = canvas;
    const shown = level.mirror && plain < 0.98 && eye.at[1] > 0.05 && play.radius(time) > 1;
    Object.assign(settings, { uDark: play.dark(time), uBurn: play.heat(time), uMirrorSet: [1 / width, 1 / height, shown ? 1 : 0, MIRROR.strength], uDeepTint: FLOOR.tint, uBolt: NONE });
    if (!shown) return;
    const glass = Mirror.flip(settings, MIRROR);
    canvas.reflect(() => {
      this.renderSolids(time, glass);
      this.renderSky(time, glass);
      this.renderLights(time, plain, glass);
    });
  }

  renderSolids(time, settings) {
    super.renderSolids(time, settings);
    this.renderShades(settings);
    this.renderStill(settings);
  }

  renderShades(settings) {
    if (!this.dancers.length) return;
    const { programs: { shade }, play, eye } = this;
    const { ink, rim, steel } = SHADE;
    shade.use({ ...settings, uGrow: 0, uInk: ink, uEdge: rim, uSteelLit: steel });
    this.dancers.forEach((pose) => {
      const thin = 1 - play.unveiled(eye, [pose.at[0], 0.9, pose.at[2]], this.time, 0.9);
      if (thin > 0.95) return;
      shade.set({ uGone: pose.gone, uThin: thin });
      shade.set({ uFlame: 0, uFlow: NONE });
      pose.solids.forEach(({ mesh, frame, shine }) => {
        shade.set({ uModel: frame, uShine: shine });
        mesh.draw();
      });
      DaggerSolid.draw(shade, pose.flames);
    });
  }

  renderStill(settings) {
    const { hero } = this.programs;
    hero.use({ ...settings, uGrow: 0, uFlat: 0, uCharge: 0 });
    DaggerSolid.draw(hero, this.still);
    if (this.burning) DaggerSolid.draw(hero, [this.burning]);
  }

  static draw(program, pieces) {
    pieces.forEach(({ mesh, frame, color, shine = 0, flow = NONE, flame }) => {
      program.set({ uFlame: flame?.kind ?? 0, ...(flame ? { uFlames: flame.colors, uFlameLight: flame.light } : {}), uFlow: flow, uModel: frame, uBase: color, uBaseB: color, uSplitAt: -9, uSkin: 0, uShine: Tint.scale(color, shine) });
      mesh.draw();
    });
    program.set({ uFlame: 0, uFlow: NONE, uModel: STILL });
  }

  renderLights(time, plain, settings) {
    const { gl, bolts, programs } = this;
    gl.colorMask(true, true, true, false);
    bolts.render(gl, programs.bolt, settings);
    gl.colorMask(true, true, true, true);
    super.renderLights(time, plain, settings);
  }

  finishing(time, plain, ink) {
    const settings = super.finishing(time, plain, ink);
    Object.assign(settings.grade, { uDrainTint: DRAINED.tint, uDrainShade: DRAINED.shade });
    return settings;
  }
}
