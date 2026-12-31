import { SkillCast } from '../cinematics/casts/SkillCast.js';
import { CONFIG } from '../data/config.js';
import { COMBO_STRIP } from '../data/katana/comboPage.js';
import { STAGE } from '../data/katana/scrollScenes.js';
import { bookOf } from '../data/scrollBooks.js';
import { GoldImpactEffect } from '../effects/GoldImpactEffect.js';
import { ShatterDeathEffect } from '../effects/ShatterDeathEffect.js';
import { SeededRandom } from '../render/SeededRandom.js';
import { EffectsSystem } from '../systems/EffectsSystem.js';
import { InkFoe } from './InkFoe.js';
import { StageAgony } from './StageAgony.js';
import { StageCamera } from './StageCamera.js';
import { StageClock } from './StageClock.js';
import { StageInput } from './StageInput.js';
import { StageNight } from './StageNight.js';

const ONE = () => 1;
const NO = () => false;

export class ScrollStage {
  constructor(scene, reader, { width, height }) {
    this.scene = scene;
    this.reader = reader;
    this.book = bookOf(reader.classDef.id);
    this.size = { width, height };
    this.projectiles = [];
    this.pointerOverUi = false;
    this.map = { blocksEntity: NO, blocksCircle: NO, resolveCircle() {} };
    this.water = { speedMultiplier: ONE, dashMultiplier: ONE, lungeMultiplier: ONE, splash() {}, inWater: NO };
    this.game = new StageClock(this);
    this.ultimateHint = { show() {} };
    this.strokes = ScrollStage.ground(new SeededRandom(STAGE.ground.seed));
    this.clock = 0;
    this.restart();
  }

  static ground(random) {
    const { count, wide, tall, length } = STAGE.ground;
    return Array.from({ length: count }, () => ({ x: random.range(-wide, wide), y: random.range(-tall, tall), long: random.range(...length), bend: random.range(-5, 5), opacity: random.range(0.25, 1) }));
  }

  restart() {
    const { scene, reader } = this;
    this.age = 0;
    this.time = 0;
    this.step = 0;
    this.waited = 0;
    this.endedAt = null;
    this.game.time.clear();
    this.effects = new EffectsSystem();
    this.camera = new StageCamera(this.size.width, this.size.height);
    this.camera.frame(...(scene.look ?? [0, 0]), scene.zoom);
    this.camera.updateFeel(0);
    this.input = new StageInput();
    this.skillCast = null;
    this.ultimateScene = null;
    this.night = null;
    this.marks = [];
    const { classDef } = reader;
    const [x, y] = scene.at ?? [0, 0];
    this.player = new classDef.entity(classDef, x, y);
    this.player.level = reader.level;
    this.player.setPath(scene.path?.(reader.path) ?? reader.path, reader.minorRank);
    this.player.hp = this.player.maxHp;
    this.enemies = (scene.foes ?? []).map(([foeX, foeY, look]) => new InkFoe(foeX, foeY, this.player, { ...this.book.foe, ...look }));
    this.book.notes.readyStage(this, scene);
    this.player.lastCombatAt = this.clock;
    this.aim = { x: x + 100, y };
    this.player.aimAt(this.aim);
    if (this.player.pathSkill) this.player.pathSkill.readyAt = -Infinity;
  }

  get foe() {
    return this.enemies.find(({ state }) => state === 'windup') ?? null;
  }

  get pressed() {
    const { script, presses = COMBO_STRIP.presses } = this.scene;
    return script.slice(0, this.step).filter(([, act]) => presses.includes(act)).length;
  }

  get timeToHit() {
    return this.foe?.cueRemaining() ?? null;
  }

  update(realDt) {
    this.time += realDt;
    if (this.endedAt !== null && this.time - this.endedAt >= STAGE.rest + STAGE.fade) this.restart();
    const { pace = 1, bodyPace = 1 } = this.ultimateScene ?? {};
    const dt = this.night?.alive || this.ultimateScene ? 0 : realDt * this.game.time.scale();
    if (!this.ultimateScene) this.game.time.advance(realDt);
    if (dt > 0) this.play(dt);
    this.updateScene(realDt);
    this.player.updateRealtime(realDt * bodyPace, this.clock, this);
    this.effects.update(realDt * pace);
    this.camera.updateFeel(realDt);
    this.night?.update(realDt);
    this.skillCast?.update(realDt);
    if (this.skillCast?.finished) this.skillCast = null;
  }

  updateScene(realDt) {
    this.ultimateScene?.update(realDt);
    if (!this.ultimateScene?.finished) return;
    this.ultimateScene = null;
    this.camera.frame(...(this.scene.look ?? [0, 0]), this.scene.zoom);
  }

  play(dt) {
    this.follow(dt);
    if (this.scene.hp === undefined) this.player.hp = this.player.maxHp;
    this.player.update(dt, this.clock, this.input, this.aim, this);
    this.enemies.forEach((foe) => foe.tick(dt, this.clock, this));
    this.player.settle(this.clock, this);
    this.effects.updateGame(dt);
    this.input.endTick();
    if (this.releases) this.input.held.delete('Mouse0');
    this.releases = false;
    this.clock += dt;
  }

  follow(dt) {
    this.waited += dt;
    const { script } = this.scene;
    while (this.step < script.length && this.isDue(script[this.step][0])) {
      const [, act, ...values] = script[this.step++];
      this.waited = 0;
      this[act](...values);
    }
    if (this.step >= script.length && this.endedAt === null) this.endedAt = this.time;
  }

  isDue(when) {
    if (typeof when === 'number') return this.waited >= when;
    if (typeof when === 'function') return when(this);
    if (when.before !== undefined) return this.timeToHit !== null && this.timeToHit <= when.before;
    return this.player.heavy.charging && this.player.heavy.elapsed(this.clock) >= when.charged;
  }

  look(x, y) {
    this.aim = { x, y };
  }

  tap() {
    this.input.press('Mouse0', this.clock);
    this.input.held.add('Mouse0');
    this.releases = true;
  }

  hold() {
    this.input.press('Mouse0', this.clock);
    this.input.held.add('Mouse0');
  }

  release() {
    this.input.held.delete('Mouse0');
  }

  walk(x, y) {
    this.input.steer(x, y);
  }

  note(color) {
    if (this.timeToHit !== null) this.marks = [{ seconds: this.timeToHit, color, opacity: 1 }];
  }

  dash(x, y) {
    this.note(this.book.colors.note ?? this.book.colors.mark);
    this.input.steer(x, y);
    this.input.press('Mouse2', this.clock);
  }

  sprint(x, y) {
    this.input.steer(x, y);
    this.input.press('Mouse2', this.clock);
    this.input.held.add('Mouse2');
  }

  halt() {
    this.input.steer(0, 0);
    this.input.held.delete('Mouse2');
  }

  space() {
    this.note(this.book.colors.note ?? this.book.colors.mark);
    this.input.press('Space', this.clock);
  }

  skill() {
    this.note(this.book.colors.note ?? this.book.colors.mark);
    this.input.press(CONFIG.classUpgrades.key, this.clock);
  }

  ultimate() {
    this.input.press(CONFIG.ultimate.key, this.clock);
  }

  fell(index) {
    const foe = this.enemies[index];
    foe.alive = false;
    this.enemies = this.enemies.filter((enemy) => enemy !== foe);
    this.effects.add(new ShatterDeathEffect(foe));
  }

  attack(index, type, style = 'slash') {
    this.enemies[index].forceAttack(this, type, style);
  }

  feint(index, type) {
    this.enemies[index].pretend(this.player, type);
  }

  gain(amount) {
    this.player.gainMoon(amount, this.clock, this);
  }

  thread() {
    this.player.passive?.onDefense(this.clock, this);
  }

  ready() {
    if (this.player.pathSkill) this.player.pathSkill.readyAt = -Infinity;
  }

  agony() {
    this.ultimateScene = new StageAgony(this);
  }

  nightfall() {
    this.night = new StageNight(this);
  }

  pause() {}

  sound() {}

  startSound() {}

  stopSound() {}

  startStunLoop() {}

  stopStunLoop() {}

  focusScale() {
    return 1;
  }

  timeScale() {
    return 1;
  }

  groundSpeed() {
    return 1;
  }

  goldHitIn(player) {
    return Math.min(Infinity, ...this.enemies.map((foe) => foe.goldHitIn(player)));
  }

  cameraTarget() {
    const [x, y] = this.scene.look ?? [0, 0];
    return { x, y };
  }

  startUltimate(ultimate) {
    this.skillCast = null;
    this.game.time.clear();
    this.ultimateScene = this.book.notes.ultimateScene(this, ultimate);
  }

  startSkillCast(skill) {
    const { scene } = skill.settings;
    if (scene) {
      this.ultimateScene = new scene.type(this, skill, { banner: false });
      return;
    }
    const { windup, zoom } = CONFIG.skillCast;
    this.skillCast = new SkillCast(skill);
    this.game.time.interrupt({ type: 'stop', duration: windup });
    this.camera.zoomPunch(zoom);
  }

  playHeavyImpact({ hitStop, shake }) {
    if (hitStop) this.game.time.play([{ type: 'stop', duration: hitStop }]);
    if (shake) this.camera.shake(shake);
  }

  playDashFeedback(player, attackType) {
    if (attackType === 'normal') return;
    const color = CONFIG.theme.telegraph[attackType];
    this.game.time.play([{ type: 'stop', duration: CONFIG.feel.hitStop.dash }]);
    this.effects.rimAfterimages(player, color);
    this.effects.dodgeBurst(player.dashOrigin.x, player.dashOrigin.y, color);
    this.camera.zoomPunch(CONFIG.feel.zoom.dodge);
  }

  playGoldImpact(player, direction) {
    if (player !== this.player) return;
    const { gold } = CONFIG.theme.telegraph;
    const effect = this.effects.add(new GoldImpactEffect(player.x, player.y, player.radius, gold));
    this.game.time.play([{ type: 'stop', duration: CONFIG.feel.goldImpact.hitStop }]);
    this.camera.shake(CONFIG.feel.goldImpact.shake);
    player.applyKnockback(direction, this.clock, effect);
  }

  get cover() {
    const { rest, fade } = STAGE;
    if (this.endedAt !== null) return Math.min(1, Math.max(0, (this.time - this.endedAt - rest) / fade));
    return Math.max(0, 1 - this.time / fade);
  }

  render(ctx, x, y) {
    const { width, height } = this.size;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, width, height);
    ctx.clip();
    ctx.translate(x, y);
    if (this.ultimateScene?.covers) this.ultimateScene.renderCover(ctx);
    else this.renderWorld(ctx, width, height);
    if (this.cover > 0) {
      ctx.globalAlpha *= this.cover;
      ctx.fillStyle = this.book.colors.night ?? this.book.colors.deep;
      ctx.fillRect(0, 0, width, height);
    }
    ctx.restore();
  }

  renderWorld(ctx, width, height) {
    this.renderLight(ctx, width, height);
    ctx.save();
    this.camera.apply(ctx);
    this.renderGround(ctx);
    this.renderPlay(ctx);
    ctx.restore();
    this.ultimateScene?.renderScreen(ctx);
  }

  renderLight(ctx, width, height) {
    const light = ctx.createRadialGradient(width / 2, height / 2, 10, width / 2, height / 2, width * 0.56);
    light.addColorStop(0, this.book.light.near);
    light.addColorStop(1, this.book.light.far);
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, width, height);
  }

  renderGround(ctx) {
    ctx.save();
    const base = ctx.globalAlpha;
    ctx.strokeStyle = this.book.colors.faint;
    ctx.lineCap = 'round';
    ctx.lineWidth = STAGE.ground.line;
    for (const { x, y, long, bend, opacity } of this.strokes) {
      ctx.globalAlpha = base * STAGE.ground.opacity * opacity;
      ctx.beginPath();
      ctx.moveTo(x - long, y);
      ctx.quadraticCurveTo(x, y + bend, x + long, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  renderLayers(ctx) {
    const { player, clock } = this;
    player.renderFloor(ctx);
    player.pathSkill?.renderGround(ctx, clock);
    player.renderBeasts(ctx, clock);
  }

  renderPlay(ctx) {
    const { player, effects, enemies, clock, skillCast, night, ultimateScene: scene } = this;
    const view = this.camera.visibleBounds();
    if (this.book.layered) this.renderLayers(ctx);
    scene?.renderUnder(ctx);
    skillCast?.renderUnder(ctx, view);
    if (!night?.alive && !scene?.hidesMarks) player.renderHeavyPreview(ctx, clock, this);
    effects.renderUnder(ctx);
    enemies.forEach((foe) => foe.render(ctx, clock + (scene?.creep ?? 0)));
    if (night?.alive) night.render(ctx);
    if (this.book.layered) player.renderSigns(ctx, clock, this);
    effects.renderWorld(ctx);
    effects.renderGame(ctx);
    skillCast?.renderInk(ctx, view);
    if (!(night?.alive && night.hidesPlayer) && !scene?.hidesPlayer()) player.render(ctx, clock);
    enemies.forEach((foe) => foe.renderOver(ctx, clock));
    skillCast?.renderOver(ctx);
    scene?.renderOver(ctx);
    effects.renderOver(ctx);
    if (!night?.alive && !scene) player.renderFeedback(ctx, clock);
  }
}
