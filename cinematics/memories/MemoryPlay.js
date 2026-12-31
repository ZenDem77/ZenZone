import { CONFIG } from '../../data/config.js';
import { MEMORY_RULES } from '../../data/memories.js';
import { RESIDENT_RULES } from '../../data/settlements.js';
import { FriendRenderer } from '../../render/FriendRenderer.js';
import { Song } from '../../systems/Song.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { OutlinedText } from '../../ui/OutlinedText.js';
import { Subtitle } from '../../ui/Subtitle.js';
import { CinematicOverlay } from '../CinematicOverlay.js';
import { Easing } from '../Easing.js';
import { MemoryGround } from './MemoryGround.js';
import { ScreenFit } from '../../systems/ScreenFit.js';

export class MemoryPlay {
  constructor(stage) {
    this.stage = stage;
    this.time = 0;
    this.leaving = null;
    this.phase = 'start';
    this.phaseAge = 0;
    this.camera = { x: -ScreenFit.side, y: 0 };
    this.hero = { x: 0, y: 0, stride: 0 };
    this.friends = {};
    this.stepIn = 0;
    this.subtitle = new Subtitle((name, options) => stage.sound(name, options));
  }

  get score() {
    return this.leaving === null ? Song.score('campfire', this.stage.notes) : null;
  }

  get beds() {
    return {};
  }

  get prompt() {
    return null;
  }

  get guide() {
    return null;
  }

  get finished() {
    return this.leaving !== null && this.leaving >= MEMORY_RULES.fade;
  }

  get back() {
    return '#f4f0ff';
  }

  static place(spots) {
    return Object.fromEntries(Object.entries(spots).map(([id, [x, y]]) => [id, { id, x, y, stride: 0, face: 'calm' }]));
  }

  enter(phase) {
    this.phase = phase;
    this.phaseAge = 0;
  }

  say(who, entry) {
    this.subtitle.say(who, entry, this.stage.simple);
  }

  skip() {
    if (this.stage.canSkip && this.time >= MEMORY_RULES.skipAfter) this.end();
  }

  end() {
    this.leaving ??= 0;
  }

  update(dt, input) {
    const before = this.phaseAge;
    this.time += dt;
    this.phaseAge += dt;
    if (this.leaving !== null) this.leaving += dt;
    this.subtitle.update(dt);
    this.play(dt, input, (at) => before < at && this.phaseAge >= at);
  }

  play() {}

  static wish(input) {
    const x = (input.isDown('KeyD') ? 1 : 0) - (input.isDown('KeyA') ? 1 : 0);
    const y = (input.isDown('KeyS') ? 1 : 0) - (input.isDown('KeyW') ? 1 : 0);
    const length = Math.hypot(x, y) || 1;
    return { x: x / length, y: y / length };
  }

  static acted(input) {
    return [RESIDENT_RULES.key, 'Mouse0'].some((key) => input.wasPressed(key));
  }

  walk(dt, wish, { left, right, top, bottom }, speed = MEMORY_RULES.speed) {
    const { hero } = this;
    const moving = Math.hypot(wish.x, wish.y) > 0;
    if (!moving) {
      hero.stride = 0;
      return false;
    }
    hero.x = Math.max(left, Math.min(right, hero.x + wish.x * speed * dt));
    hero.y = Math.max(top, Math.min(bottom, hero.y + wish.y * speed * dt));
    hero.stride += dt * 11;
    this.stepIn -= dt;
    if (this.stepIn <= 0) {
      this.stepIn = 80 / speed;
      this.stage.sound('memoryStep');
    }
    return true;
  }

  static toward(body, goal, distance) {
    const gap = Math.hypot(goal.x - body.x, goal.y - body.y);
    if (gap <= distance) {
      Object.assign(body, { x: goal.x, y: goal.y, stride: 0 });
      return true;
    }
    body.x += ((goal.x - body.x) / gap) * distance;
    body.y += ((goal.y - body.y) / gap) * distance;
    body.stride += distance * 0.05;
    return false;
  }

  static near(a, b, reach) {
    return Math.hypot(a.x - b.x, a.y - b.y) < reach;
  }

  follow(dt, width, height, ease = MEMORY_RULES.ease) {
    const { canvas } = CONFIG;
    const share = 1 - Math.exp(-ease * dt);
    const wanted = { x: Math.max(0, Math.min(width - canvas.width, this.hero.x - canvas.width / 2)), y: Math.max(0, Math.min(height - canvas.height, this.hero.y - canvas.height / 2)) };
    this.camera.x += (wanted.x - this.camera.x) * share;
    this.camera.y += (wanted.y - this.camera.y) * share;
  }

  lookAt(body, target) {
    const gap = Math.max(1, Math.hypot(target.x - body.x, target.y - body.y));
    return { x: ((target.x - body.x) / gap) * 4, y: ((target.y - body.y) / gap) * 3 };
  }

  friend(ctx, friend, extra = {}) {
    const { line } = this.subtitle;
    FriendRenderer.figure(ctx, friend.id, friend.x, friend.y, { face: friend.face, time: this.time, speaking: line?.who === friend.id, gaze: this.lookAt(friend, this.hero), scale: MEMORY_RULES.scale, stride: friend.stride, ...extra });
  }

  renderHero(ctx) {
    FriendRenderer.figure(ctx, 'zen', this.hero.x, this.hero.y, { scale: MEMORY_RULES.scale, stride: this.hero.stride });
  }

  render(ctx) {
    ctx.save();
    ctx.translate(-this.camera.x, -this.camera.y);
    this.ground.render(ctx, this.camera, this.focus ?? this.hero);
    this.renderUnder(ctx);
    this.actors().sort((a, b) => a.y - b.y).forEach(({ draw }) => draw(ctx));
    this.renderOver(ctx);
    ctx.restore();
    this.renderScreen(ctx);
  }

  actors() {
    return [
      ...this.ground.trees.map((tree) => ({ y: tree.y, draw: (ctx) => this.ground.tree(ctx, tree, this.time) })),
      ...Object.values(this.friends).map((friend) => ({ y: friend.y, draw: (ctx) => this.friend(ctx, friend) })),
      { y: this.hero.y, draw: (ctx) => this.renderHero(ctx) },
    ];
  }

  renderUnder() {}

  renderOver() {}

  renderWeather() {}

  text(entry, values = {}) {
    return TutorialText.pick(entry, this.stage.simple, { ...TutorialText.values(), ...values });
  }

  renderScreen(ctx) {
    const { bars, prompt, fade, subtitleY } = MEMORY_RULES;
    this.renderWeather(ctx);
    this.vignette(ctx);
    CinematicOverlay.renderBars(ctx, bars, 1);
    this.subtitle.render(ctx, subtitleY);
    const rows = [this.guide, this.prompt && this.text(this.prompt)].filter(Boolean);
    if (rows.length > 0 && !this.leaving) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      rows.forEach((row, index) => OutlinedText.render(ctx, row, CONFIG.canvas.width / 2, prompt.y + index * prompt.line, prompt.size));
      ctx.restore();
    }
    if (this.stage.canSkip) CinematicOverlay.renderSkipHint(ctx, CONFIG.bossIntro.skip, bars.height);
    CinematicOverlay.renderFill(ctx, this.back, 1 - Easing.clamp01(this.time / fade));
    if (this.leaving !== null) CinematicOverlay.renderFill(ctx, this.back, Easing.clamp01(this.leaving / fade));
  }

  vignette(ctx) {
    MemoryGround.vignette(ctx);
  }
}
