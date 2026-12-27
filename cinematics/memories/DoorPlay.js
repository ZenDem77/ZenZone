import { CONFIG } from '../../data/config.js';
import { DOOR, MEMORY_RULES } from '../../data/memories.js';
import { FIFTH_LOOK } from '../../data/friends.js';
import { DOOR_LINES, STORY_PROMPTS } from '../../data/storyText.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { FriendRenderer } from '../../render/FriendRenderer.js';
import { Song } from '../../systems/Song.js';
import { CinematicOverlay } from '../CinematicOverlay.js';
import { Easing } from '../Easing.js';
import { MemoryGround } from './MemoryGround.js';
import { MemoryPlay } from './MemoryPlay.js';
import { ScreenFit } from '../../systems/ScreenFit.js';

const { height } = CONFIG.canvas;
const DARK = ['dark', 'slip'];

export class DoorPlay extends MemoryPlay {
  constructor(stage) {
    super(stage);
    Object.assign(this.hero, { x: DOOR.start, y: DOOR.floor });
    this.friends = MemoryPlay.place(Object.fromEntries(Object.entries(DOOR.friends).map(([id, [x, y]]) => [id, [DOOR.start + x, DOOR.floor + y]])));
    this.morning = new MemoryGround('morning', { clear: ({ x, y }) => y > 230 || x < 260 });
    this.ground = new MemoryGround('hall', { width: DOOR.width });
    this.tries = 0;
    this.open = 0;
    this.gift = null;
    this.breathIn = 1.5;
  }

  get score() {
    if (this.leaving !== null || this.phase === 'outside' || DARK.includes(this.phase)) return null;
    return this.phase === 'gift' && this.phaseAge > 2 ? null : Song.score('door', this.stage.notes);
  }

  get beds() {
    if (this.phase === 'outside' || this.phase === 'slip') return { frostWind: { level: 0.55 } };
    return this.phase === 'dark' ? {} : { arenaDrone: { level: 0.4 } };
  }

  get back() {
    return MEMORY_RULES.bars.color;
  }

  get prompt() {
    if (this.phase === 'hall' && this.phaseAge > 1) return STORY_PROMPTS.walk;
    if (this.phase === 'choice' && this.canLeave) return STORY_PROMPTS.leave;
    return this.phase === 'out' && this.phaseAge > 1 ? STORY_PROMPTS.walk : null;
  }

  get canLeave() {
    return !this.subtitle.active && this.hero.x >= DOOR.stop - 12;
  }

  play(dt, input, passes) {
    if (this.phase === 'start') this.enter('hall');
    if (this.phase === 'gift') this.giving(passes);
    else this[this.phase](dt, input, passes);
    if (this.gift) this.gift.age += dt;
    if (!DARK.includes(this.phase) && this.phase !== 'outside') this.follow(dt, DOOR.width, height, 3);
  }

  limp(dt, input, min, max) {
    const { x } = MemoryPlay.wish({ isDown: (key) => input.isDown(key) || (key === 'KeyD' && input.isDown('ArrowRight')) || (key === 'KeyA' && input.isDown('ArrowLeft')) });
    const before = this.hero.x;
    this.walk(dt, { x: Math.sign(x), y: 0 }, { left: min, right: max, top: DOOR.floor, bottom: DOOR.floor }, DOOR.speed);
    this.hero.y = DOOR.floor + Math.sin(this.time * 2.2) * 2;
    this.breathIn -= dt;
    if (this.breathIn <= 0) {
      this.breathIn = DOOR.drip;
      this.stage.sound('slowBreath');
    }
    return this.hero.x - before;
  }

  escort(dt) {
    Object.values(this.friends).forEach((friend) => {
      const [x, y] = DOOR.friends[friend.id];
      const goal = { x: this.hero.x + x, y: DOOR.floor + y };
      MemoryPlay.toward(friend, goal, Math.min(140 * dt, Math.hypot(goal.x - friend.x, goal.y - friend.y) * 0.2 + 0.01));
    });
  }

  gatherAtDoor(dt) {
    Object.values(this.friends).forEach((friend) => {
      const [x, y] = DOOR.atDoor[friend.id];
      MemoryPlay.toward(friend, { x, y }, 120 * dt);
    });
  }

  hall(dt, input) {
    this.limp(dt, input, this.hero.x, DOOR.stop);
    this.escort(dt);
    if (this.hero.x < DOOR.stop) return;
    this.stage.sound('doorPush');
    DOOR_LINES.arrive.forEach(({ who, text }) => this.say(who, text));
    this.enter('arrive');
  }

  hold(dt, wanted) {
    this.open += (wanted - this.open) * (1 - Math.exp(-2.6 * dt));
  }

  arrive(dt) {
    this.hero.stride = 0;
    this.gatherAtDoor(dt);
    this.hold(dt, 1);
    if (!this.subtitle.active) this.enter('choice');
  }

  choice(dt, input) {
    this.gatherAtDoor(dt);
    this.hold(dt, 1);
    this.limp(dt, input, this.tries < DOOR.backTries ? DOOR.stop - DOOR.back - 10 : DOOR.stop - 40, DOOR.stop);
    if (this.tries < DOOR.backTries && this.hero.x < DOOR.stop - DOOR.back) {
      this.tries++;
      this.stage.sound('doorGrind');
      this.enter('sink');
      return;
    }
    if (this.canLeave && MemoryPlay.acted(input)) {
      this.gift = { x: this.hero.x + 24, y: this.hero.y - 6, age: 0 };
      this.stage.sound('laughLeft');
      this.enter('gift');
    }
  }

  sink(dt, input, passes) {
    this.hero.stride = 0;
    this.hold(dt, this.phaseAge < DOOR.riseTime / 2 ? 0.12 : 1);
    if (passes(DOOR.riseTime / 2)) this.stage.sound('doorPush');
    if (this.phaseAge < DOOR.riseTime) return;
    if (this.tries >= DOOR.backTries) this.say(DOOR_LINES.first.who, DOOR_LINES.first.text);
    this.enter('choice');
  }

  giving(passes) {
    if (passes(1.6)) this.say(DOOR_LINES.snow.who, DOOR_LINES.snow.text);
    if (passes(5.2)) this.say(DOOR_LINES.home.who, DOOR_LINES.home.text);
    if (this.phaseAge > 5.6 && !this.subtitle.active) this.enter('out');
  }

  out(dt, input, passes) {
    if (passes(0.4)) this.stage.sound('friendsLaugh');
    this.limp(dt, input, this.hero.x, DOOR.through);
    if (this.hero.x > DOOR.door + 40 && !this.fewer) {
      this.fewer = true;
      this.stage.sound('smallLaugh');
    }
    if (this.hero.x < DOOR.through) return;
    this.stage.sound('doorShut');
    this.enter('dark');
  }

  dark() {
    this.hero.stride = 0;
    if (this.phaseAge < DOOR.leave.dark * 2) return;
    this.ground = this.morning;
    this.camera = { x: -ScreenFit.side, y: 0 };
    Object.assign(this.hero, { x: DOOR.outside.from, y: 470 });
    this.friends = {};
    this.enter('outside');
  }

  outside(dt, input, passes) {
    const { from, to, time, lineAt, cutAt } = DOOR.outside;
    const walked = Easing.clamp01(this.phaseAge / time);
    this.hero.x = from + (to - from) * walked;
    this.hero.stride = walked < 1 ? this.hero.stride + dt * 5 : 0;
    this.stepIn -= dt;
    if (walked < 1 && this.stepIn <= 0) {
      this.stepIn = 0.95;
      this.stage.sound('stepSnow');
    }
    if (passes(lineAt)) this.say(DOOR_LINES.one.who, DOOR_LINES.one.text);
    if (this.phaseAge > cutAt) {
      this.subtitle.clear();
      this.enter('slip');
    }
  }

  slip(dt, input, passes) {
    const { wait, time } = DOOR.slip;
    if (passes(wait)) this.stage.sound('laughLeft');
    if (this.phaseAge > wait + time) this.end();
  }

  actors() {
    if (this.phase !== 'outside') return super.actors();
    const { girl, waveAt } = DOOR.outside;
    return [...super.actors(), { y: girl.y, draw: (ctx) => DoorPlay.girl(ctx, girl, this.phaseAge > waveAt ? this.phaseAge : 0) }];
  }

  static girl(ctx, { x, y }, waving) {
    ctx.save();
    ctx.translate(x, y);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#3f3550';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(9, -2);
    ctx.lineTo(21, waving ? -17 + Math.sin(waving * 7) * 5 : 8);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.fillStyle = '#8a7a9c';
    ctx.beginPath();
    ctx.moveTo(-12, 16);
    ctx.quadraticCurveTo(-13, -18, 0, -20);
    ctx.quadraticCurveTo(13, -18, 12, 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f2d2b8';
    ctx.beginPath();
    ctx.ellipse(0, -7, 7.5, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  renderHero(ctx) {
    super.renderHero(ctx);
    const { x, y } = this.hero;
    ctx.save();
    ctx.strokeStyle = FIFTH_LOOK.wound;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 20, y + 8);
    ctx.lineTo(x - 6, y + 16);
    ctx.stroke();
    ctx.restore();
  }

  renderUnder(ctx) {
    if (this.phase === 'outside') {
      DoorPlay.snowLight(ctx);
      return;
    }
    this.arch(ctx, DOOR.door, this.open);
  }

  static snowLight(ctx) {
    GlowDisc.render(ctx, 1000, 120, 720, '#fff3da', 0.55);
  }

  arch(ctx, x, open) {
    const top = 150;
    const bottom = 620;
    const lift = (bottom - top - 40) * 0.8 * open;
    ctx.save();
    GlowDisc.render(ctx, x + 110, DOOR.floor, 330 * (0.4 + open * 0.6), '#eaf2ff', 0.75 * open);
    ctx.fillStyle = '#eef4ff';
    ctx.globalAlpha = 0.9;
    ctx.fillRect(x, bottom - lift, 34, lift);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#1a1630';
    ctx.fillRect(x, top, 34, bottom - top - lift);
    ctx.fillStyle = '#4a4270';
    for (let index = 0; index < 5; index++) ctx.fillRect(x + 4, bottom - lift - 26 - index * 42, 26, 4);
    ctx.fillStyle = '#352f55';
    ctx.fillRect(x - 20, top - 60, 74, 62);
    ctx.fillRect(x - 20, bottom, 74, 70);
    ctx.restore();
  }

  renderOver(ctx) {
    if (this.gift && this.phase !== 'outside') {
      const risen = Easing.inOut(Easing.clamp01(this.gift.age / 2.4));
      const over = Easing.inOut(Easing.clamp01((this.gift.age - 3) / 2.4));
      const x = this.gift.x + (DOOR.door - 90 - this.gift.x) * over;
      const y = this.gift.y - 90 * risen + Math.sin(this.time * 2) * 6;
      GlowDisc.render(ctx, x, y, 90, '#dcfbec', 0.85);
      ctx.fillStyle = '#fffaf0';
      ctx.beginPath();
      ctx.arc(x, y, 7 * risen + 1, 0, Math.PI * 2);
      ctx.fill();
    }
    if (this.phase === 'outside') return;
    Object.values(this.friends).forEach(({ id, x, y }) => FriendRenderer.orb(ctx, id, x + 26, y - 30 + Math.sin(this.time * 2 + x) * 3, { radius: 5, calm: 1, time: this.time }));
  }

  vignette(ctx) {
    MemoryGround.vignette(ctx, this.phase === 'outside' ? 0.12 : 0.95);
  }

  renderWeather(ctx) {
    if (this.phase === 'out') CinematicOverlay.renderFill(ctx, '#ffffff', 0.75 * Easing.clamp01((this.hero.x - DOOR.door) / (DOOR.through - DOOR.door)));
    if (this.phase === 'dark') CinematicOverlay.renderFill(ctx, this.back, 1);
    if (this.phase === 'outside') CinematicOverlay.renderFill(ctx, this.back, 1 - Easing.clamp01(this.phaseAge / 1.6));
    if (this.phase === 'slip') this.renderSlip(ctx);
  }

  renderSlip(ctx) {
    const { wait, time, y } = DOOR.slip;
    const x = ScreenFit.side + DOOR.slip.x;
    const { width } = CONFIG.canvas;
    const age = this.phaseAge - wait;
    CinematicOverlay.renderFill(ctx, this.back, 1);
    if (age <= 0) return;
    const seen = Easing.clamp01(age / 1.4);
    const drift = Easing.in(Easing.clamp01((age - 1.6) / (time - 1.6)));
    ctx.save();
    ctx.globalAlpha = seen;
    ctx.fillStyle = '#171330';
    ctx.fillRect(x - 74, y - 150, 148, 330);
    ctx.strokeStyle = '#3a3260';
    ctx.lineWidth = 5;
    ctx.strokeRect(x - 74, y - 150, 148, 330);
    ctx.strokeStyle = '#dcfbec';
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = seen * (1 - drift);
    ctx.beginPath();
    ctx.moveTo(x + 74, y - 40);
    ctx.lineTo(x + 74, y + 40);
    ctx.stroke();
    ctx.globalAlpha = seen;
    const at = { x: x + 78 + drift * (width - x), y: y - Math.sin(drift * 2.4) * 150 + Math.sin(this.time * 2.4) * 8 };
    GlowDisc.render(ctx, at.x, at.y, 60, '#dcfbec', 0.9);
    ctx.fillStyle = '#fffaf0';
    ctx.beginPath();
    ctx.arc(at.x, at.y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
