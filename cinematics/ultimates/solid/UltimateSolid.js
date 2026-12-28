import { CONFIG } from '../../../data/config.js';
import { SERPENT } from '../../../data/ultimates/serpent.js';
import { SOLID_ULTIMATE } from '../../../data/ultimates/solid.js';
import { SeededRandom } from '../../../render/SeededRandom.js';
import { Comfort } from '../../../systems/Comfort.js';
import { MorningCanvas } from '../../morning/solid/MorningCanvas.js';
import { ShadowMap } from '../../morning/solid/ShadowMap.js';
import { FOCUS, SOFTEN } from '../../morning/solid/shaders/air.js';
import { CARD_VERTEX } from '../../morning/solid/shaders/cards.js';
import { CAST_CARD_FRAGMENT, CAST_FRAGMENT } from '../../morning/solid/shaders/casts.js';
import { Hero } from '../../worldEnd/Hero.js';
import { Jolt } from '../../worldEnd/Jolt.js';
import { Track } from '../../worldEnd/Track.js';
import { Eye } from '../../worldEnd/solid/gl/Eye.js';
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
import { Rocks } from '../../worldEnd/solid/shapes/Rocks.js';
import { Shapes } from '../../worldEnd/solid/shapes/Shapes.js';
import { Streaks } from '../../worldEnd/solid/shapes/Streaks.js';
import { BeastModel } from './beasts/BeastModel.js';
import { BattleGround } from './BattleGround.js';
import { Dust } from './Dust.js';
import { MeteorForm } from './forms/MeteorForm.js';
import { WaveForm } from './forms/WaveForm.js';
import { RelicShape } from './RelicShape.js';
import { RubbleShape } from './RubbleShape.js';
import { RuinShape } from './RuinShape.js';
import { SerpentModel } from './serpent/SerpentModel.js';
import { Slashes } from './Slashes.js';
import { FOE_FRAGMENT, HERO_FRAGMENT } from './shaders/actors.js';
import { airOf } from './shaders/air.js';
import { BLOCK_FRAGMENT, BLOCK_VERTEX, GRASS_FRAGMENT, GRASS_VERTEX, GROUND_FRAGMENT, GROUND_VERTEX, STONE_FRAGMENT } from './shaders/field.js';
import { BLEND, FINISH } from './shaders/finish.js';
import { INK } from './shaders/ink.js';
import { SLAB_CAST_VERTEX, SLAB_FRAGMENT, SLAB_VERTEX } from './shaders/ruin.js';
import { BEAST_FRAGMENT } from './shaders/beasts.js';
import { SERPENT_FRAGMENT, SERPENT_VERTEX } from './shaders/serpent.js';
import { DUST_FRAGMENT, DUST_VERTEX, RELIC_FRAGMENT, SLASH_FRAGMENT, SLASH_VERTEX } from './shaders/power.js';
import { skyOf } from './shaders/sky.js';

const { units, view, shade, base } = SOLID_ULTIMATE;
const { bold } = SOLID_ULTIMATE.ink;
const TAU = Math.PI * 2;
const BEASTLY = ['hunt', 'mountain', 'heart'];
const FORMS = { cinder: MeteorForm, stillwater: WaveForm };
const BLADE = [-1, 0, 1, 0, -0.9, 0.35, 0.9, 0.35, -0.6, 0.72, 0.6, 0.72, 0, 1];
const STILL = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

export class UltimateSolid {
  constructor(level, settings) {
    this.kind = settings.solid.script.kind;
    this.settings = settings;
    this.sources = this.constructor.sources(this.kind);
    this.canvas = this.createCanvas();
    this.programs = {};
    this.textures = {};
    this.shadows = new ShadowMap(this.gl);
    this.shelf = new MeshShelf(this.gl);
    this.tune(level);
  }

  static levels = SOLID_ULTIMATE.levels;

  createCanvas() {
    return new MorningCanvas();
  }

  static sources(kind) {
    return {
      sky: [SCREEN_VERTEX, skyOf(kind)],
      ground: [GROUND_VERTEX, GROUND_FRAGMENT],
      grass: [GRASS_VERTEX, GRASS_FRAGMENT],
      block: [BLOCK_VERTEX, BLOCK_FRAGMENT],
      stone: [SOLID_VERTEX, STONE_FRAGMENT],
      slab: [SLAB_VERTEX, SLAB_FRAGMENT],
      relic: [SOLID_VERTEX, RELIC_FRAGMENT],
      hero: [SOLID_VERTEX, HERO_FRAGMENT],
      ...(BEASTLY.includes(kind) ? { beast: [SOLID_VERTEX, BEAST_FRAGMENT] } : {}),
      ...(FORMS[kind]?.sources ?? {}),
      foe: [CARD_VERTEX, FOE_FRAGMENT],
      serpent: [SERPENT_VERTEX, SERPENT_FRAGMENT],
      slash: [SLASH_VERTEX, SLASH_FRAGMENT],
      dust: [DUST_VERTEX, DUST_FRAGMENT],
      streak: [STREAK_VERTEX, STREAK_FRAGMENT],
      castSolid: [SOLID_VERTEX, CAST_FRAGMENT],
      castBlock: [BLOCK_VERTEX, CAST_FRAGMENT],
      castFoe: [CARD_VERTEX, CAST_CARD_FRAGMENT],
      castSerpent: [SERPENT_VERTEX, CAST_FRAGMENT],
      castSlab: [SLAB_CAST_VERTEX, CAST_FRAGMENT],
      air: [SCREEN_VERTEX, airOf(kind)],
      soften: [SCREEN_VERTEX, SOFTEN],
      blend: [SCREEN_VERTEX, BLEND],
      focus: [SCREEN_VERTEX, FOCUS],
      shrink: [SCREEN_VERTEX, SHRINK],
      grow: [SCREEN_VERTEX, GROW],
      grade: [SCREEN_VERTEX, FINISH],
      ink: [SCREEN_VERTEX, INK],
    };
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
    this.programs[name] = new Program(this.gl, name, ...this.sources[name]);
  }

  settle() {
    const programs = Object.values(this.programs);
    if (!programs.every((program) => program.isDone(this.canvas.parallel))) return false;
    programs.forEach((program) => {
      program.check();
      program.use({ uNoise: { unit: units.noise }, uGround: { unit: units.ground }, uPicture: { unit: units.foes }, uPaint: { unit: units.paint }, uShade: { unit: units.shade }, uShadeDepth: { unit: units.shadeDepth }, uDepth: { unit: units.depth }, uMarks: { unit: units.marks }, uSerpent: { unit: units.serpent } });
    });
    return true;
  }

  build() {
    const { gl, shelf } = this;
    this.floor = shelf.mesh([-1, 0, -1, 1, 0, -1, -1, 0, 1, 1, 0, 1], { parts: [3], mode: gl.TRIANGLE_STRIP, places: null });
    this.card = shelf.mesh([-1, -1, 1, -1, -1, 1, 1, 1], { parts: [2], mode: gl.TRIANGLE_STRIP, places: null });
    this.blocks = shelf.mesh([0, 0, 0, 0, 1, 0], { places: null });
    this.relic = shelf.mesh(RelicShape.build());
    this.herds = Object.fromEntries(Object.entries(this.settings.solid.script.beasts ?? {}).map(([kind, { colors, trims }]) => [kind, new BeastModel(shelf, kind, colors, trims)]));
    this.form = FORMS[this.kind] ? new FORMS[this.kind](shelf, this.settings.solid.script.form) : null;
    this.pebbles = new Rocks(gl, SOLID_ULTIMATE.noiseSeed);
    this.rubble = new Rocks(gl, SOLID_ULTIMATE.noiseSeed);
    this.rubble.mesh.fill(RubbleShape.build(new SeededRandom(SOLID_ULTIMATE.ruin.rubble)));
    this.rocks = this.rubble;
    this.slabs = null;
    this.serpent = new SerpentModel(shelf);
    this.streaks = new Streaks(gl);
    this.slashes = new Slashes(gl);
    this.dust = new Dust(gl);
    this.textures.noise = Texture.noise(gl, units.noise, SOLID_ULTIMATE.noiseSeed);
    this.textures.ground = new Texture(gl, units.ground);
    this.textures.foes = new Texture(gl, units.foes);
    this.textures.paint = new Texture(gl, units.paint);
    this.textures.marks = new Texture(gl, units.marks);
    this.textures.serpent = new Texture(gl, units.serpent).fill(SerpentModel.paint(), { premultiplied: true });
  }

  sow() {
    const { gl } = this;
    const { seed, count, reach, power, tall, lean } = SOLID_ULTIMATE.grass;
    const random = new SeededRandom(seed);
    const data = new Float32Array(count * 8);
    for (let index = 0; index < count; index++) {
      const angle = random.range(0, TAU);
      const far = reach * random.next() ** power;
      data.set([Math.cos(angle) * far, 0, Math.sin(angle) * far, random.range(...tall), random.range(0, TAU), random.range(0, TAU), random.range(...lean), random.next()], index * 8);
    }
    this.grass = new Mesh(gl, BLADE, { parts: [2], mode: gl.TRIANGLE_STRIP, places: data });
  }

  dress(player) {
    const hero = new Hero(player);
    if (this.hero?.id === hero.id) return;
    this.hero?.free();
    this.hero = new HeroModel(this.gl, hero);
    this.hero.reach = hero.puppet.sword ? hero.puppet.reach / hero.radius : 1;
    this.textures.paint.fill(PaintedBall.paint(hero));
  }

  open(state, ultimate, { play: Play, script } = this.settings.solid) {
    const ground = new BattleGround(state, ultimate);
    this.ground = ground;
    this.textures.ground.fill(ground.paintGround(), { wrap: this.gl.MIRRORED_REPEAT });
    this.showFoes(ground.paintFoes());
    this.serpent.meet(ground.foes, ground);
    this.play = new Play(script, ultimate, ground);
    if (this.play.ruin.wounds.length) this.slabs ??= this.shelf.mesh(RuinShape.build(this.play.ruin, SOLID_ULTIMATE.ruin.seed), { parts: [3, 3, 4, 4, 4], places: null });
    this.palette = { uHotColor: script.colors.hot, uGlowColor: script.colors.glow, uDeepColor: script.colors.deep, uSkyHigh: script.colors.high, uSkyLow: script.colors.low };
    this.raise(ground);
    return this.play;
  }

  showFoes(sheet) {
    this.textures.foes.fill(sheet, { premultiplied: true });
  }

  raise(ground) {
    const found = ground.blocks(this.play.sights());
    this.blocks.fill(found.length ? found.flatMap(({ left, right, back, front }) => {
      const middle = (back + front) / 2;
      return Shapes.box({ x: (left + right) / 2, y0: 0, y1: SOLID_ULTIMATE.blocks.tall, w0: (right - left) / 2, d0: (front - back) / 2 }).map((value, index) => (index % 6 === 2 ? value + middle : value));
    }) : [0, 0, 0, 0, 1, 0]);
  }

  top(time) {
    const { dive, leave } = this.play.view;
    return Math.max(1 - Track.smooth(time, ...dive), Track.smooth(time, ...leave));
  }

  plain(time) {
    const { plainIn, plainOut } = this.play.view;
    return Math.max(1 - Track.smooth(time, ...plainIn), Track.smooth(time, ...plainOut));
  }

  see(time, framing, shot) {
    const top = shot ? 0 : this.top(time);
    const { at, look, fov, roll } = shot ?? this.play.shot(time);
    const { x, y, zoom } = framing;
    const spot = this.ground.place({ x, y });
    const high = CONFIG.canvas.height / zoom / SOLID_ULTIMATE.unit / 2 / Math.tan((view.topFov * Math.PI) / 360);
    const shake = shot ? 0 : this.play.shake(time) * (1 - top);
    const { rate, turn } = SOLID_ULTIMATE.shake;
    const push = shot ? [0, 0, 0] : this.play.jog(time);
    const jolt = [1, 4, 9].map((seed, axis) => Jolt.at(time, rate, seed, shake) + push[axis] * (1 - top));
    const seen = this.play.between({ at, look }, spot, high, top);
    return new Eye({
      at: Vec.add(seen.at, jolt),
      look: Vec.add(seen.look, jolt, turn),
      fov: fov + (view.topFov - fov) * top,
      roll: roll * (1 - top),
      near: view.near,
    }, CONFIG.canvas, this.canvas.size);
  }

  renderInk(inkFrames, index, held, framing) {
    const style = this.play.styleOf(index);
    if (inkFrames.paint(style)) this.textures.marks.fill(inkFrames.marks);
    const ink = { ...this.play.still(index, held), lens: inkFrames.lens(style, held) };
    return this.render(ink.time, framing, { ink });
  }

  programsFor(ink) {
    return ink ? { ...this.programs, grade: this.programs.ink } : this.programs;
  }

  render(time, framing, { ink = null } = {}) {
    const { canvas, play, hero, gl } = this;
    this.used = this.programsFor(ink);
    const top = ink ? 0 : this.top(time);
    const plain = ink ? 0 : this.plain(time);
    play.inking = ink !== null;
    const eye = this.see(time, framing, ink?.shot);
    this.time = time;
    this.eye = eye;
    this.foes = this.standFoes(time, top, !ink);
    this.figures = [...play.others(time), ink ? play.posed(time, ink.pose) : play.hero(time, top)];
    hero.ready(this.figures.at(-1));
    Object.values(this.textures).forEach((texture) => texture.bind());
    const light = ink ? this.inkLight(eye, play.light(time), ink.side) : play.light(time);
    const heart = Vec.add(ink?.shot.look ?? play.shot(time).look, light.uKey, 0);
    const uShadeNear = ShadowMap.straight(light.uKey, [heart[0], 0, heart[2]], shade, this.level.shade);
    this.relics = play.relics(time);
    this.beasts = Object.entries(play.beasts(time, hero, eye)).filter(([, poses]) => poses.length);
    this.shape = play.form(time);
    this.rocks = ink ? this.pebbles : this.rubble;
    this.rocks.begin();
    if (ink) play.inkStones(time, this.rocks);
    else {
      play.stones(time, this.rocks, eye);
      play.hang(time, this.rocks, eye);
    }
    this.broken = !ink && play.breaks(time);
    this.renderShadows(uShadeNear, light.uKey, 1 - top);
    const spread = [play.heart[0] * 0.5, play.heart[2] * 0.5, SOLID_ULTIMATE.spread];
    this.settingsNow = {
      ...eye.uniforms, ...this.palette, ...light, ...play.floor(time), ...this.lampsOf(ink ? [] : play.lamps(time, hero)), ...this.foeSpots(), uTime: play.flow(time), uPlain: plain, uPatch: this.ground.patch, uSpread: spread,
      ...play.ruin.at(ink ? 0 : time), ...play.rubble(time), uStand: play.ruin.stand, uVeil: play.veil(time), uSteps: this.level.rich ? SOLID_ULTIMATE.ruin.steps.rich : SOLID_ULTIMATE.ruin.steps.plain,
      uShadeNear, uNearSize: [shade.half * 2, shade.range, shade.spread, shade.least], uTall: 1 - top, uBold: ink ? bold : 0, uCarved: ink?.carved ? 1 : 0,
    };
    this.shadows.bind();
    this.renderBefore(time, plain);
    canvas.begin();
    this.renderWorld(time, plain);
    canvas.finish(this.used, this.finishing(time, plain, ink));
    this.shadows.unbind();
    gl.disable(gl.BLEND);
    return canvas.element;
  }

  renderBefore() {}

  inkLight(eye, light, side) {
    const [across, high, back] = side;
    const { key, ambient, bounce, rim } = SOLID_ULTIMATE.ink.light;
    const uKey = Vec.unit(Vec.add(Vec.add(Vec.scale(eye.right, across), [0, 1, 0], high), eye.forward, back));
    return { ...light, uKey, uKeyColor: key, uAmbient: ambient, uBounce: bounce, uFaceColor: [0, 0, 0], uRimColor: rim, uHaze: 0 };
  }

  lampsOf(lamps) {
    const spots = new Float32Array(12);
    const colors = new Float32Array(9);
    lamps.slice(0, 3).forEach(({ at, power, color }, index) => {
      spots.set([...at, Math.max(0, power)], index * 4);
      colors.set(color, index * 3);
    });
    return { uLamp: { each: 4, all: spots }, uLampColor: { each: 3, all: colors } };
  }

  standFoes(time, top, flashes) {
    const { tempo: { snap } } = this.play;
    const { margin, flash } = SOLID_ULTIMATE.foes;
    const share = Track.smooth(top, 0.3, 1);
    return this.ground.foes.map((enemy, index) => {
      if (enemy === this.serpent.pose?.enemy) return this.standSerpent(enemy, index, time, { share, flashes });
      const size = enemy.radius / SOLID_ULTIMATE.unit;
      const { lift, lean, slice, flash: glow = flash } = this.play.foe(enemy, index, time);
      const { right, up } = this.eye;
      const [cos, sin] = [Math.cos(lean), Math.sin(lean)];
      const at = this.ground.place(enemy, (size + 0.04) * (1 - share) + 0.12 * share + lift * (1 - share));
      const [across, tall] = [Vec.scale(Vec.add(Vec.scale(right, cos), up, sin), size * margin), Vec.scale(Vec.add(Vec.scale(up, cos), right, -sin), size * margin)];
      return {
        index, at, size, across, tall, cell: this.ground.cell(index), slice: UltimateSolid.sliced(slice, across, tall),
        thin: flashes ? SOLID_ULTIMATE.slow.thin * (1 - this.play.unveiled(this.eye, at, time, size * 0.6)) : 0,
        gone: this.goneShare(enemy, time),
        flash: flashes && this.play.hits(enemy) ? (time >= snap ? Math.max(0, 1 - (time - snap) / glow) : 0) * Comfort.flash(1) : 0,
      };
    }).filter((foe) => foe.gone < 1);
  }

  standSerpent(enemy, index, time, { share, flashes }) {
    const { spot } = SERPENT;
    const { tempo: { snap } } = this.play;
    const { flash = SOLID_ULTIMATE.foes.flash, slice, ...moves } = this.play.foe(enemy, index, time);
    const { at, share: raised } = this.serpent.stand(time, this.play, { ...moves, raised: 1 - share });
    const { seam = slice?.seam ?? 0 } = this.play.glow?.(enemy, index, time) ?? {};
    return {
      index, at: Vec.mix(at, Vec.add(this.serpent.pose.base, [0, spot.high, 0]), raised), size: spot.size, gone: 0, serpent: true,
      seam, cut: slice?.way ?? null, flash: flashes && this.play.hits(enemy) && time >= snap ? Math.max(0, 1 - (time - snap) / flash) * Comfort.flash(1) : 0,
    };
  }

  goneShare(enemy, time) {
    const { land } = this.play.beats;
    return !enemy.alive && time > land ? Track.ramp(time, land + 0.05, land + 0.05 + SOLID_ULTIMATE.foes.gone) : 0;
  }

  static sliced(slice, across, tall) {
    if (!slice) return [0, 1, 0, 0];
    const [x, y] = [Vec.dot(slice.way, across), Vec.dot(slice.way, tall)];
    const long = Math.hypot(x, y) || 1;
    return [-y / long, x / long, slice.shift, slice.seam];
  }

  foeSpots() {
    const all = new Float32Array(SOLID_ULTIMATE.foes.most * 4);
    this.foes.forEach(({ at, size }, index) => all.set([...at, size * 0.95], index * 4));
    return { uFoes: { each: 4, all }, uFoeCount: this.foes.length };
  }

  renderShadows(uMatrix, toward, tall) {
    const { shadows, programs, hero, rocks, relics } = this;
    shadows.draw('near', () => {
      programs.castSolid.use({ uMatrix, uGrow: 0 });
      this.figures.forEach((pose) => hero.ready(pose).cast(programs.castSolid));
      this.beasts.forEach(([kind, poses]) => this.herds[kind].cast(programs.castSolid, poses));
      if (this.shape) {
        programs.castForm.use({ uMatrix, uGrow: 0, uTime: this.time, ...this.shape });
        this.form.mesh.draw();
        programs.castSolid.use();
      }
      programs.castSolid.set({ uModel: STILL });
      if (rocks.data.length) {
        rocks.mesh.place(new Float32Array(rocks.data));
        rocks.mesh.draw();
      }
      this.placeRelics(relics, programs.castSolid);
      if (this.broken) {
        programs.castSlab.use({ uMatrix, uTime: this.time, uEye: this.eye.at, uVeil: this.play.veil(this.time), uStand: this.play.ruin.stand, ...this.play.rubble(this.time) });
        this.slabs.draw();
      }
      programs.castBlock.use({ uMatrix, uTall: tall });
      this.blocks.draw();
      this.castFoes(uMatrix, toward);
    });
  }

  castFoes(uMatrix, toward) {
    const { programs, gl } = this;
    programs.castFoe.use({ uMatrix, uLeast: 0.5 });
    gl.disable(gl.CULL_FACE);
    const { right, up } = ShadowMap.across(toward);
    this.cards.forEach(({ at, size, cell }) => {
      const wide = size * SOLID_ULTIMATE.foes.margin;
      programs.castFoe.set({ uAt: at, uAcross: Vec.scale(right, wide), uTall: Vec.scale(up, wide), uCell: cell });
      this.card.draw();
    });
    this.castSerpent(uMatrix);
  }

  get cards() {
    return this.foes.filter(({ serpent }) => !serpent);
  }

  castSerpent(uMatrix) {
    if (!this.foes.some(({ serpent }) => serpent)) return;
    this.programs.castSerpent.use({ uMatrix });
    this.serpent.cast(this.programs.castSerpent);
  }

  placeRelics(relics, program) {
    relics.forEach(({ frame, power = 1, fade = 1 }) => {
      program.set({ uModel: frame, uPower: power, uFade: fade });
      this.relic.draw();
    });
  }

  renderWorld(time, plain) {
    const { settingsNow: settings } = this;
    this.renderSolids(time, settings);
    this.renderField(settings);
    if (plain < 0.999) this.renderSky(time, settings);
    this.renderLights(time, plain, settings);
  }

  renderSolids(time, settings) {
    const { used: programs, play, gl, hero, rocks } = this;
    this.figures.forEach((pose) => hero.ready(pose).render(programs.hero, { ...settings, uCharge: play.charge(time) }));
    this.beasts.forEach(([kind, poses]) => this.herds[kind].render(gl, programs.beast, settings, poses));
    if (this.shape) {
      gl.disable(gl.CULL_FACE);
      programs.form.use({ ...settings, uGrow: 0, ...this.shape });
      this.form.mesh.draw();
    }
    this.renderFoes(settings);
    if (rocks.data.length) rocks.render(programs.stone, { ...settings, uModel: STILL, uGrow: 0, uBase: play.script.colors.stone ?? play.script.colors.deep, uHeat: play.heat(time) });
    if (this.relics.length) this.placeRelics(this.relics, programs.relic.use({ ...settings, uGrow: 0 }));
    if (this.broken) {
      gl.disable(gl.CULL_FACE);
      programs.slab.use(settings);
      this.slabs.draw();
    }
    programs.block.use(settings);
    this.blocks.draw();
  }

  renderField(settings) {
    const { used: programs } = this;
    if (this.ground.grassy && settings.uTall > 0.02) {
      const { copies } = this.grass;
      this.grass.copies = Math.round(copies * this.level.blades);
      programs.grass.use(settings);
      this.grass.draw();
      this.grass.copies = copies;
    }
    programs.ground.use(settings);
    this.floor.draw();
  }

  renderSky(time, settings) {
    const { used: programs, play, gl, canvas } = this;
    programs.sky.use({ ...settings, ...play.sky(time), uHeartSpot: [play.heart[0], play.heart[2]], uHigh: play.script.cloudHigh ?? 42 });
    gl.depthRange(1, 1);
    canvas.cover();
    gl.depthRange(0, 1);
  }

  renderLights(time, plain, settings) {
    const { canvas, used: programs, play, eye, gl, hero, streaks } = this;
    gl.colorMask(true, true, true, false);
    this.slashes.render(programs.slash, settings, play.slashes(time, hero, eye));
    streaks.begin();
    if (plain < 0.8) hero.glow(streaks);
    play.glows(time, streaks, eye, hero);
    if (play.hush(time) > 0) play.gleam(time, streaks, eye, hero);
    streaks.render(canvas, programs.streak, { uniforms: settings });
    gl.colorMask(true, true, true, true);
  }

  renderFoes(settings) {
    this.renderCards(settings, this.cards);
    this.renderSerpent(settings);
  }

  renderSerpent(settings) {
    const foe = this.foes.find(({ serpent }) => serpent);
    if (foe) this.serpent.render(this.gl, this.used.serpent, settings, foe);
  }

  renderCards(settings, foes) {
    const { used: programs, eye, gl } = this;
    gl.disable(gl.CULL_FACE);
    programs.foe.use({ ...settings, uTall: eye.up });
    foes.forEach(({ at, across, tall, cell, flash, gone, thin, slice }) => {
      programs.foe.set({ uAt: at, uAcross: across, uTall: tall, uCell: cell, uFlash: flash, uGone: gone, uThin: thin, uSlice: slice });
      this.card.draw();
    });
  }

  finishing(time, plain, ink) {
    const { eye, play, level, programs, canvas, dust, settingsNow: settings } = this;
    const air = level.rich && plain < 0.9 && !ink ? play.air(time) : null;
    const focus = level.rich && !ink ? play.focus(time) : null;
    dust.begin();
    if (!ink) play.dust(time, dust);
    const lens = ink ? { uExposure: ink.exposure, uCut: ink.cut, ...ink.lens } : play.quiet(time, eye, play.lens(time, eye));
    return {
      clip: [eye.near, view.far],
      air: air && { ...settings, uBolt: [0, 0, 0, 0], ...air },
      focus,
      puffs: (depth) => dust.render(canvas, programs.dust, eye, { ...settings, ...depth }),
      grade: { ...base, ...lens, uTime: time, uPlain: plain },
    };
  }

  free() {
    const { gl } = this;
    [this.hero, this.pebbles?.mesh, this.rubble?.mesh, this.streaks?.mesh, this.slashes, this.dust, this.grass, this.shelf, this.shadows, ...Object.values(this.textures), ...Object.values(this.programs)].filter(Boolean).forEach((thing) => thing.free());
    this.canvas.drop();
    gl.getExtension('WEBGL_lose_context')?.loseContext?.();
  }
}
