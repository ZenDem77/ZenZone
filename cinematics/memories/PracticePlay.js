import { PRACTICE } from '../../data/memories.js';
import { FIRE_LINES, STORY_PROMPTS } from '../../data/storyText.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { CampRenderer } from '../../render/CampRenderer.js';
import { Easing } from '../Easing.js';
import { MemoryGround } from './MemoryGround.js';
import { MemoryPlay } from './MemoryPlay.js';

const KEYS = ['Space', 'KeyF'];

export class PracticePlay extends MemoryPlay {
  constructor(stage) {
    super(stage);
    Object.assign(this.hero, PRACTICE.hero);
    this.friends = { ...MemoryPlay.place(PRACTICE.sleepers), qyrie: { id: 'qyrie', ...PRACTICE.qyrie, stride: 0, face: 'smug' } };
    ['matt', 'terence', 'frank'].forEach((id) => { this.friends[id].face = 'closed'; });
    this.ground = new MemoryGround('lake', { clear: ({ x, y }) => y > 160 || x > 700 });
    this.swing = 0;
    this.answered = false;
    this.flash = null;
    this.met = 0;
  }

  get beds() {
    return { campfire: { level: 0.35 }, pondLap: { level: 0.4 } };
  }

  get prompt() {
    return this.phase === 'swings' ? STORY_PROMPTS.practice : null;
  }

  get close() {
    return Easing.clamp01(this.phaseAge / PRACTICE.close);
  }

  play(dt, input, passes) {
    if (this.flash) this.flash.age += dt;
    if (this.phase === 'start') {
      if (passes(0.8)) this.say('qyrie', FIRE_LINES.qyrie.again);
      if (this.phaseAge >= PRACTICE.firstAt) this.begin();
      return;
    }
    if (this.phase === 'end') {
      if (this.phaseAge > PRACTICE.linger) this.end();
      return;
    }
    const { close, window, every, swings } = PRACTICE;
    if (passes(close - 0.25)) this.stage.sound('practiceSwing');
    const pressed = KEYS.some((key) => input.wasPressed(key));
    if (pressed && !this.answered && Math.abs(this.phaseAge - close) <= window) this.meet();
    if (passes(close + window) && !this.answered) this.miss();
    if (this.phaseAge < every) return;
    if (this.swing < swings) this.begin();
    else this.enter('end');
  }

  begin() {
    this.swing++;
    this.answered = false;
    this.enter('swings');
    const line = PRACTICE.lines[this.swing];
    if (line) this.say('qyrie', FIRE_LINES.qyrie[line]);
  }

  meet() {
    this.answered = true;
    this.met++;
    this.flash = { age: 0, met: true };
    this.stage.sound('practiceParry');
  }

  miss() {
    this.answered = true;
    this.flash = { age: 0, met: false };
    this.stage.sound('practiceMiss');
  }

  renderUnder(ctx) {
    const { lake, moon, fire } = PRACTICE;
    ctx.save();
    ctx.fillStyle = '#0f1b38';
    ctx.beginPath();
    ctx.ellipse(lake.x, lake.y, lake.width, lake.height, 0.04, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(190, 214, 255, 0.35)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.clip();
    GlowDisc.render(ctx, moon.x, moon.y, moon.radius * 4, '#cfdcff', 0.5);
    ctx.fillStyle = '#eef2ff';
    for (let row = -5; row <= 5; row++) {
      const half = Math.sqrt(Math.max(0, 1 - (row / 5.6) ** 2)) * moon.radius;
      ctx.globalAlpha = 0.85 - Math.abs(row) * 0.05;
      ctx.fillRect(moon.x - half + Math.sin(this.time * 1.4 + row) * 4, moon.y + row * 11, half * 2, 7);
    }
    ctx.restore();
    CampRenderer.fire(ctx, fire, this.time, true);
  }

  renderOver(ctx) {
    const { ring, close, qyrie } = PRACTICE;
    const { hero } = this;
    if (this.phase === 'swings' && this.phaseAge < close + 0.2 && !this.answered) {
      ctx.save();
      ctx.globalAlpha = Easing.clamp01(this.phaseAge * 3);
      ctx.strokeStyle = ring.color;
      ctx.lineWidth = ring.width;
      ctx.beginPath();
      ctx.arc(hero.x, hero.y, ring.from + (ring.to - ring.from) * this.close, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha *= 0.5;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(hero.x, hero.y, ring.to, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    if (this.phase === 'swings') PracticePlay.moonBlade(ctx, qyrie, hero, this.phaseAge / close);
    if (!this.flash || this.flash.age > 0.6) return;
    const spread = this.flash.age / 0.6;
    ctx.save();
    ctx.globalAlpha = (1 - spread) * (this.flash.met ? 1 : 0.4);
    ctx.strokeStyle = this.flash.met ? ring.hit : ring.color;
    ctx.lineWidth = this.flash.met ? 6 : 3;
    ctx.beginPath();
    ctx.arc(hero.x, hero.y, ring.to + 90 * Easing.out(spread), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  static moonBlade(ctx, from, to, share) {
    const strike = Easing.clamp01((share - 0.85) / 0.2);
    const gone = Easing.clamp01((share - 1.15) / 0.3);
    if (gone >= 1) return;
    const angle = Math.atan2(to.y - from.y, to.x - from.x) + 1.7 - 2.6 * Easing.inOut(strike);
    ctx.save();
    ctx.globalAlpha = (1 - gone) * Easing.clamp01(share * 4);
    ctx.translate(from.x, from.y);
    ctx.rotate(angle);
    GlowDisc.render(ctx, 90, 0, 70, '#f4efdb', 0.6);
    ctx.fillStyle = '#fffbe9';
    ctx.beginPath();
    ctx.moveTo(38, 5);
    ctx.quadraticCurveTo(100, 13, 148, -10);
    ctx.quadraticCurveTo(98, -6, 38, -5);
    ctx.fill();
    ctx.restore();
  }
}
