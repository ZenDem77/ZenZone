import { CONFIG } from '../../../data/config.js';
import { OLD_STAR } from '../../../data/yori/oldStar.js';
import { YORI_SCULPT } from '../../../data/yori/sculpt.js';
import { YORI_SOLID } from '../../../data/yori/solid.js';
import { SOLID_ULTIMATE } from '../../../data/ultimates/solid.js';
import { CAST_FRAGMENT } from '../../morning/solid/shaders/casts.js';
import { FOCUS, SOFTEN } from '../../morning/solid/shaders/air.js';
import { ShadowMap } from '../../morning/solid/ShadowMap.js';
import { BreathPicture } from '../../pash/solid/BreathPicture.js';
import { PASH_FRAGMENT, PASH_VERTEX } from '../../pash/solid/shaders/pash.js';
import { Dust } from '../../ultimates/solid/Dust.js';
import { MoonCanvas } from '../../ultimates/solid/moonless/MoonCanvas.js';
import { HERO_FRAGMENT } from '../../ultimates/solid/shaders/actors.js';
import { GROUND_VERTEX } from '../../ultimates/solid/shaders/field.js';
import { BLEND } from '../../ultimates/solid/shaders/finish.js';
import { MOON_FINISH, MOTION } from '../../ultimates/solid/shaders/moon/lens.js';
import { DUST_FRAGMENT, DUST_VERTEX } from '../../ultimates/solid/shaders/power.js';
import { UltimateSolid } from '../../ultimates/solid/UltimateSolid.js';
import { Tint } from '../../worldEnd/Tint.js';
import { Eye } from '../../worldEnd/solid/gl/Eye.js';
import { Texture } from '../../worldEnd/solid/gl/Texture.js';
import { Vec } from '../../worldEnd/solid/gl/Vec.js';
import { SCREEN_VERTEX } from '../../worldEnd/solid/shaders/common.js';
import { GROW, SHRINK } from '../../worldEnd/solid/shaders/finish.js';
import { RAYS, STREAKED } from '../../worldEnd/solid/shaders/post.js';
import { SOLID_VERTEX, STREAK_FRAGMENT, STREAK_VERTEX } from '../../worldEnd/solid/shaders/solids.js';
import { Streaks } from '../../worldEnd/solid/shapes/Streaks.js';
import { AnswerPlay } from './AnswerPlay.js';
import { CutPlay } from './CutPlay.js';
import { GatherPlay } from './GatherPlay.js';
import { OldStarModel } from './OldStarModel.js';
import { SAND_AIR } from './shaders/air.js';
import { FLOOR_FRAGMENT, SAND_FRAGMENT, SAND_VERTEX, WALL_FRAGMENT, WALL_VERTEX } from './shaders/floor.js';
import { SKY_FRAGMENT } from './shaders/sky.js';
import { STEEL_EDGE, STEEL_FRAGMENT, STEEL_VERTEX, TRAIL_FRAGMENT, TRAIL_VERTEX } from './shaders/steel.js';
import { StarGround } from './StarGround.js';
import { StarModel } from './StarModel.js';
import { YoriModel } from './YoriModel.js';

const { units, levels, colors: COLORS, shade, mirrored: MIRRORED, motion: MOTIONS, rays: SHINE, view: VIEW, lens: LENS, cover: COVER, stand: STAND, steel: STEEL } = YORI_SOLID;
const { unit, base, noiseSeed } = SOLID_ULTIMATE;
const PLAYS = { gather: GatherPlay, answer: AnswerPlay, cut: CutPlay };
const DEGREES = Math.PI / 180;
const PALETTE = Object.fromEntries(Object.entries({ uSkyLow: 'skyLow', uSkyMid: 'skyMid', uSkyHigh: 'skyTop', uMoonColor: 'moon', uSandColor: 'sandLight', uSandDark: 'sand', uSandLight: 'crest' }).map(([name, tone]) => [name, Tint.linear(OLD_STAR.colors[tone])]));

export class StarPicture extends UltimateSolid {
  static levels = levels;

  static sources() {
    return {
      sky: [SCREEN_VERTEX, SKY_FRAGMENT],
      floor: [GROUND_VERTEX, FLOOR_FRAGMENT],
      sand: [SAND_VERTEX, SAND_FRAGMENT],
      wall: [WALL_VERTEX, WALL_FRAGMENT],
      steel: [STEEL_VERTEX, STEEL_FRAGMENT],
      outline: [STEEL_VERTEX, STEEL_EDGE],
      trail: [TRAIL_VERTEX, TRAIL_FRAGMENT],
      yori: [PASH_VERTEX, PASH_FRAGMENT],
      hero: [SOLID_VERTEX, HERO_FRAGMENT],
      streak: [STREAK_VERTEX, STREAK_FRAGMENT],
      dust: [DUST_VERTEX, DUST_FRAGMENT],
      castSolid: [SOLID_VERTEX, CAST_FRAGMENT],
      castYori: [PASH_VERTEX, CAST_FRAGMENT],
      castSteel: [STEEL_VERTEX, CAST_FRAGMENT],
      air: [SCREEN_VERTEX, SAND_AIR],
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
    Object.values(this.programs).forEach((program) => program.use({ uMirror: { unit: units.mirror }, uIronPaint: { unit: units.iron }, uCoverMask: { unit: units.mask } }));
    return true;
  }

  build() {
    const { gl, shelf } = this;
    this.yori = new YoriModel(shelf);
    this.star = new StarModel(shelf);
    this.place = new OldStarModel(shelf);
    this.streaks = new Streaks(gl);
    this.dust = new Dust(gl);
    this.textures.noise = Texture.noise(gl, SOLID_ULTIMATE.units.noise, noiseSeed);
    this.textures.foes = new Texture(gl, SOLID_ULTIMATE.units.foes).fill(YoriModel.paintMasks(), { premultiplied: true });
    this.textures.paint = new Texture(gl, SOLID_ULTIMATE.units.paint);
    this.textures.ground = new Texture(gl, SOLID_ULTIMATE.units.ground);
    this.textures.iron = new Texture(gl, units.iron).fill(OldStarModel.paintIron());
    this.textures.mask = new Texture(gl, units.mask).fill(OldStarModel.paintCover());
  }

  sow() {}

  open(state, scene) {
    const { boss, player } = scene;
    const home = scene.spot ?? boss;
    this.ground = new StarGround(state, { x: home.x, y: home.y }, { x: (scene.from.x + player.x) / 2, y: (scene.from.y + player.y) / 2 });
    this.textures.ground.fill(this.ground.paintGround(), { wrap: this.gl.MIRRORED_REPEAT });
    this.place.stand(this.ground.place(state.map.center));
    this.play = new PLAYS[scene.kind](YORI_SOLID[scene.kind], scene, this.ground);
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
    return new Eye({ at: [eye[0], Math.max(0.25, eye[1]), eye[2]], yaw: yaw / DEGREES, pitch: pitch / DEGREES, roll: roll * (1 - top), fov: fov + (VIEW.topFov - fov) * top, near: VIEW.near }, CONFIG.canvas, this.canvas.size);
  }

  render(time, framing) {
    const { canvas, play, hero, yori, gl, place } = this;
    const [top, plain] = [play.top(time), play.plain(time)];
    const eye = this.see(time, framing);
    Object.assign(this, { time, eye, framing });
    hero.ready(play.hero(time, top));
    yori.ready(play.yori(time, top));
    const star = play.star(time);
    this.spinning = star;
    this.edge = play.edge(time);
    this.blades = StarModel.pieces({ star, loose: play.loose(time, yori), hub: play.hub?.(time), stowed: play.backBlades.map((index) => yori.slot(index)) });
    Object.values(this.textures).forEach((texture) => texture.bind());
    const light = play.light(time, eye);
    const cover = play.cover(time);
    const middle = this.focusSpot(time);
    const uShadeNear = ShadowMap.straight(light.uKey, [middle[0], 0, middle[2]], shade, this.level.shade);
    this.renderShadows(uShadeNear);
    this.shaded = 1 - COVER.actors * (cover.uCover[0] / COVER.strength);
    this.settingsNow = {
      ...eye.uniforms, ...PALETTE, ...light, ...cover, ...play.moon(), ...play.slit(time), ...this.lampsOf(play.lamps(time)), ...this.standing(top), uHotColor: COLORS.hot, uGlowColor: COLORS.glow, uDeepColor: COLORS.deep,
      uTime: time, uPlain: plain, uTall: 1 - top, uPatch: this.ground.patch, uIronPatch: place.patch, uPool: place.pool, uSpread: [place.pool[0], place.pool[1], SOLID_ULTIMATE.spread],
      uShadeNear, uNearSize: [shade.half * 2, shade.range, shade.spread, shade.least], uBold: 0, uCharge: 0, uCarved: 0, uMirrorSet: [1 / canvas.width, 1 / canvas.height, this.level.mirror && plain < 0.98 ? 1 : 0, MIRRORED.strength],
    };
    this.shadows.bind();
    this.renderMirror(time, plain);
    canvas.begin();
    this.renderWorld(time, plain, this.settingsNow, { edged: true });
    place.render(this.programs, this.settingsNow, { solid: plain < 0.5 });
    if (plain < 0.999) this.renderSky(this.settingsNow);
    this.renderPower(time, plain, this.settingsNow);
    canvas.finish(this.programs, this.finishing(time, plain));
    this.shadows.unbind();
    gl.disable(gl.BLEND);
    return canvas.element;
  }

  focusSpot(time) {
    const { at, look } = this.play.shot(time);
    const { yori: { root }, hero: { model } } = this;
    const near = [root, model].map((matrix) => Array.from(matrix.slice(12, 15)));
    const [first, second] = near.sort((a, b) => Vec.length(Vec.sub(a, at)) - Vec.length(Vec.sub(b, at)));
    const apart = Vec.length(Vec.sub(first, second));
    if (apart < shade.half) return Vec.mix(first, second, 0.5);
    const ahead = Vec.dot(Vec.sub(first, at), Vec.unit(Vec.sub(look, at)));
    return ahead > 0 ? first : second;
  }

  standing(top) {
    const all = new Float32Array(SOLID_ULTIMATE.foes.most * 4);
    if (top > 0.98) return { uFoes: { each: 4, all }, uFoeCount: 0 };
    [[this.yori.root, STAND.yori], [this.hero.model, STAND.hero]].forEach(([matrix, size], index) => {
      const [x, y, z] = matrix.slice(12, 15);
      all.set([x, y + 0.8, z, size], index * 4);
    });
    return { uFoes: { each: 4, all }, uFoeCount: STAND.most };
  }

  renderShadows(uMatrix) {
    const { programs, hero, yori, star, blades } = this;
    this.shadows.draw('near', () => {
      programs.castYori.use({ uMatrix, uGrow: 0 });
      yori.cast(programs.castYori);
      programs.castSteel.use({ uMatrix, uGrow: 0 });
      star.cast(programs.castSteel, blades);
      programs.castSolid.use({ uMatrix, uGrow: 0 });
      hero.cast(programs.castSolid);
    });
  }

  renderWorld(time, plain, settings, { edged }) {
    const { gl, programs, hero, yori, star, blades, place, edge, shaded } = this;
    hero.render(programs.hero, { ...settings, uKeyColor: Vec.scale(settings.uKeyColor, shaded) });
    gl.disable(gl.CULL_FACE);
    yori.render(gl, programs.yori, settings, { edged, light: shaded });
    star.render(gl, programs, settings, blades, { edge, edged, light: shaded * (this.spinning ? STEEL.lit : 1) });
    if (plain < 0.5 && edged) star.render(gl, programs, settings, place.blades, { edge, edged: false });
  }

  renderSky(settings) {
    const { gl, canvas, programs } = this;
    programs.sky.use(settings);
    gl.depthRange(1, 1);
    canvas.cover();
    gl.depthRange(0, 1);
  }

  renderPower(time, plain, settings) {
    const { gl, canvas, programs, play, streaks, hero, yori, star, spinning, edge } = this;
    if (plain > 0.8) return;
    gl.colorMask(true, true, true, false);
    if (spinning) star.sweep(canvas, programs.trail, settings, spinning, play.trails(spinning), edge);
    streaks.begin();
    hero.glow(streaks);
    yori.shine(streaks, [1, 0.74, 0.5]);
    play.glows(time, streaks);
    streaks.render(canvas, programs.streak, { uniforms: settings });
    gl.colorMask(true, true, true, true);
  }

  renderMirror(time, plain) {
    const { canvas, level, settingsNow } = this;
    if (!level.mirror || plain >= 0.98) return;
    const glass = BreathPicture.flipped(settingsNow);
    canvas.reflect(() => {
      this.renderWorld(time, plain, glass, { edged: false });
      this.renderSky(glass);
      this.renderPower(time, plain, glass);
    });
  }

  finishing(time, plain) {
    const { eye, play, level, programs, canvas, dust, settingsNow: settings } = this;
    const lively = plain < 0.9;
    dust.begin();
    if (lively) play.dust(time, dust);
    const source = eye.project(Vec.add(eye.at, settings.uMoonDir, 100));
    const seen = source.depth > 0 ? [source.x / CONFIG.canvas.width, 1 - source.y / CONFIG.canvas.height] : null;
    const inside = seen && Math.max(Math.abs(seen[0] - 0.5), Math.abs(seen[1] - 0.5)) < 0.8;
    const lit = level.lines && lively;
    return {
      clip: [eye.near, VIEW.far],
      air: level.rich && lively ? { ...settings, ...play.air(time) } : null,
      focus: level.rich && lively ? play.focus(time) : null,
      puffs: (depth) => dust.render(canvas, programs.dust, eye, { ...settings, ...depth }),
      grade: { ...base, ...LENS, ...play.lens(time), uTime: time, uPlain: plain, uShine: lit ? [inside ? 0.16 : 0, 0.07, 0] : [0, 0, 0], uShineTint: SHINE.tint },
      lines: lit ? { source: inside ? seen : null, reach: SHINE.reach } : null,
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

  static get parts() {
    return [...Object.keys(YORI_SCULPT.parts), ...YORI_SCULPT.shared];
  }
}
