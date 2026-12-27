import { CONFIG } from '../data/config.js';
import { COMPANION } from '../data/companion.js';
import { RESIDENT_RULES } from '../data/settlements.js';
import { MERCY, STORY_SCENE } from '../data/storyScenes.js';
import { STORY_PROMPTS } from '../data/storyText.js';
import { ZEN_FACES } from '../data/zenFaces.js';
import { ZEN_LINES } from '../data/zenLines.js';
import { FlowerRenderer } from '../render/FlowerRenderer.js';
import { LaidWeapon } from '../render/LaidWeapon.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { OutlinedText } from '../ui/OutlinedText.js';
import { CinematicOverlay } from './CinematicOverlay.js';
import { Easing } from './Easing.js';
import { SpokenLine } from './SpokenLine.js';

const MOVES = ['KeyW', 'KeyA', 'KeyS', 'KeyD'];
const STRIKES = ['Mouse0', CONFIG.classUpgrades.key, CONFIG.ultimate.key];

export class MercyWait {
  constructor(world) {
    this.world = world;
    this.age = 0;
    this.heldAge = Infinity;
    this.layAge = null;
    this.laid = false;
    this.flowered = false;
    this.speech = null;
    this.spot = null;
    this.home = null;
    this.finished = false;
  }

  static begins({ boss, player, ultimateScene }) {
    const floor = boss.maxHp * MERCY.floor;
    const free = player.alive && !player.captor && !player.forcedMove;
    return boss.alive && boss.hp <= floor + 0.5 && free && !ultimateScene && !boss.ultimate?.casting;
  }

  get laying() {
    return this.layAge !== null;
  }

  get holding() {
    return this.heldAge < MERCY.held.time;
  }

  get hudAlpha() {
    return 1 - Easing.clamp01(this.age / MERCY.hudFade);
  }

  get promptAlpha() {
    if (this.laying || this.holding) return 0;
    return Easing.clamp01((this.age - MERCY.promptAfter) / MERCY.prompt.fade);
  }

  start() {
    const { world } = this;
    const { boss, player } = world;
    world.clearTimeEffects();
    world.stopStunLoop();
    world.stopSound('charge');
    world.projectiles = [];
    player.resetMotion({ fade: true });
    boss.cancelAttack();
    boss.hazards = [];
    boss.spent = ZEN_FACES.spent;
    boss.expression.snap(player);
    world.sound('allQuiet');
    world.startSound('endingWind');
  }

  speak(lines) {
    const { world } = this;
    this.speech = new SpokenLine(lines, { simple: world.game.tutorialProgress.simpleMode, onWord: () => world.sound('zenWord') });
  }

  update(dt, input) {
    const before = this.age;
    this.age += dt;
    this.speech?.update(dt);
    if (before < MERCY.speakAt && this.age >= MERCY.speakAt && !this.laying) this.speak(ZEN_LINES.goOn);
    this.world.player.guard(this.world.game.clock, 1);
    this.faceEachOther();
    if (this.laying) this.layDown(dt, input);
    else if (this.holding) this.holdBack(dt);
    else this.wait(dt, input);
  }

  faceEachOther() {
    const { boss, player } = this.world;
    const target = this.laid ? this.spot : player;
    boss.angle = Math.atan2(target.y - boss.y, target.x - boss.x);
  }

  wait(dt, input) {
    const { world } = this;
    const { player, boss } = world;
    if (this.promptAlpha > 0 && input.wasPressed(RESIDENT_RULES.key)) {
      this.beginLaying();
      return;
    }
    if (STRIKES.some((key) => input.wasPressed(key))) {
      this.heldAge = 0;
      this.home = { x: player.x, y: player.y };
      world.sound('holdBack');
      return;
    }
    const calm = { mouse: input.mouse, stick: input.stick, hand: input.hand, isDown: (key) => MOVES.includes(key) && input.isDown(key), wasPressed: () => null };
    player.update(dt, world.game.clock, calm, world.camera.screenToWorld(input.mouse), world);
    world.separatePlayer(world.game.clock);
    world.companion.puppet = { mood: 'scene', x: player.x + 34, y: player.y - COMPANION.follow.lift, look: boss, face: 'sad', ease: 4 };
  }

  toward() {
    const { boss, player } = this.world;
    return Math.atan2(boss.y - player.y, boss.x - player.x);
  }

  holdBack(dt) {
    const { time, raise, lower, lunge, turn, snow } = MERCY.held;
    const { player, boss, companion } = this.world;
    this.heldAge += dt;
    const angle = Math.atan2(boss.y - this.home.y, boss.x - this.home.x);
    const up = Easing.out(Easing.clamp01(this.heldAge / raise));
    const down = Easing.inOut(Easing.clamp01((this.heldAge - lower) / (time - lower)));
    const forward = lunge * up * (1 - down);
    player.x = this.home.x + Math.cos(angle) * forward;
    player.y = this.home.y + Math.sin(angle) * forward;
    player.aimAngle = angle + turn * down;
    companion.puppet = { mood: 'scene', x: this.home.x + (boss.x - this.home.x) * snow, y: this.home.y + (boss.y - this.home.y) * snow - 10, look: player, face: 'wide', ease: 13 };
  }

  beginLaying() {
    const { boss, player } = this.world;
    const angle = this.toward();
    const reach = Math.min(MERCY.lay.ahead, Math.max(24, (Math.hypot(boss.x - player.x, boss.y - player.y) - boss.radius) / 2));
    this.spot = { x: player.x + Math.cos(angle) * reach, y: player.y + Math.sin(angle) * reach };
    this.layAge = 0;
    this.speech = null;
    player.resetMotion({ fade: true });
  }

  layDown(dt, input) {
    const { world } = this;
    const { player, boss, camera, companion } = world;
    const { duration, weaponAt, flowerAt, askAt, zoom, ease, skipAfter } = MERCY.lay;
    const before = this.layAge;
    this.layAge += dt;
    if (this.laid && this.layAge > skipAfter && input.wasPressed(CONFIG.bossIntro.skip.key)) this.layAge = duration;
    const passes = (at) => before < at && this.layAge >= at;
    player.aimAngle = this.toward();
    if (passes(weaponAt)) {
      this.laid = true;
      player.unarmed = true;
      world.sound('weaponLaid');
      world.winGently();
    }
    if (passes(flowerAt)) {
      this.flowered = true;
      world.sound('flowerLaid');
    }
    if (passes(askAt) && this.layAge < duration) {
      boss.spent = ZEN_FACES.asking;
      boss.expression.snap(player);
      this.speak(ZEN_LINES.why);
    }
    companion.puppet = { mood: 'scene', x: player.x + 34, y: player.y - COMPANION.follow.lift, look: boss, face: 'open', ease: 4 };
    const share = Easing.inOut(Easing.clamp01(this.layAge / ease));
    const middle = { x: (player.x + boss.x) / 2, y: (player.y + boss.y) / 2 };
    camera.frame(player.x + (middle.x - player.x) * share, player.y + (middle.y - player.y) * share, camera.restZoom + (zoom - camera.restZoom) * share);
    this.finished = this.layAge >= duration;
  }

  renderWorld(ctx) {
    if (!this.laid) return;
    const { player } = this.world;
    const { flower, weaponAt, flowerAt } = MERCY.lay;
    const down = Easing.out(Easing.clamp01((this.layAge - weaponAt) / 0.5));
    ctx.save();
    ctx.globalAlpha *= down;
    LaidWeapon.render(ctx, player, this.spot.x - 10, this.spot.y - 14 * (1 - down));
    ctx.restore();
    if (!this.flowered) return;
    const placed = Easing.out(Easing.clamp01((this.layAge - flowerAt) / 0.7));
    ctx.save();
    ctx.globalAlpha *= placed;
    FlowerRenderer.flower(ctx, this.spot.x + flower.x, this.spot.y + flower.y - 16 * (1 - placed), 0.5, 1.2);
    ctx.restore();
  }

  renderScreen(ctx) {
    const { width } = CONFIG.canvas;
    const { prompt, lay } = MERCY;
    const { simpleMode } = this.world.game.tutorialProgress;
    const alpha = this.promptAlpha;
    if (alpha > 0) {
      ctx.save();
      ctx.globalAlpha *= alpha;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      OutlinedText.render(ctx, TutorialText.pick(STORY_PROMPTS.putDown, simpleMode, TutorialText.values()), width / 2, prompt.y, prompt.size);
      ctx.restore();
    }
    if (this.laid && this.layAge > lay.skipAfter) CinematicOverlay.renderSkipHint(ctx, CONFIG.bossIntro.skip, STORY_SCENE.bars.height);
  }
}
