import { CONFIG } from '../../data/config.js';
import { FIREWORKS } from '../../data/memories.js';
import { FIRE_LINES, STORY_PROMPTS } from '../../data/storyText.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { Comfort } from '../../systems/Comfort.js';
import { CampRenderer } from '../../render/CampRenderer.js';
import { CinematicOverlay } from '../CinematicOverlay.js';
import { Easing } from '../Easing.js';
import { MemoryGround } from './MemoryGround.js';
import { MemoryPlay } from './MemoryPlay.js';

const FIRE = { x: 1010, y: 300 };

export class FireworksPlay extends MemoryPlay {
  constructor(stage) {
    super(stage);
    this.random = new SeededRandom(FIREWORKS.seed);
    Object.assign(this.hero, FIREWORKS.hero);
    this.friends = MemoryPlay.place(FIREWORKS.friends);
    this.friends.frank.face = 'happy';
    this.ground = new MemoryGround('desert');
    this.rockets = [];
    this.wave = 0;
    this.nextIn = FIREWORKS.firstAt;
    this.soot = { zen: 0 };
    this.white = 0;
    this.flakes = Array.from({ length: 90 }, () => ({ x: this.random.range(0, CONFIG.canvas.width), y: this.random.range(0, 720), speed: this.random.range(18, 44), size: this.random.range(1.2, 3) }));
  }

  get score() {
    return this.phase === 'after' && this.phaseAge < FIREWORKS.after.snow ? null : super.score;
  }

  get beds() {
    return { campfire: { level: 0.35 }, desertWind: { level: 0.5 } };
  }

  get prompt() {
    return this.phase === 'start' && this.time > 2 ? STORY_PROMPTS.dodge : null;
  }

  play(dt, input, passes) {
    this.white = Math.max(0, this.white - dt);
    Object.keys(this.soot).forEach((id) => { this.soot[id] = Math.max(0, this.soot[id] - dt); });
    if (this.phase === 'start') {
      if (passes(0.9)) this.say('frank', FIRE_LINES.frank.run);
      this.walk(dt, MemoryPlay.wish(input), FIREWORKS.bounds);
      this.nextIn -= dt;
      if (this.nextIn <= 0) this.launch();
      this.scatter(dt);
    }
    this.burst(dt);
    if (this.phase === 'after') this.settle(passes);
  }

  launch() {
    const { waves, every, last, spread, warn, radius, bounds } = FIREWORKS;
    this.wave++;
    this.nextIn = this.wave > waves ? Infinity : every;
    if (this.wave > waves) {
      this.rockets.push({ ...last, age: 0, final: true, hue: 1 });
      this.stage.sound('rocketRise', { pitch: 0.6 });
      return;
    }
    const count = 1 + Math.floor(this.wave / 4);
    for (let index = 0; index < count; index++) {
      const reach = index ? spread : 40;
      const x = Math.max(bounds.left, Math.min(bounds.right, this.hero.x + this.random.range(-reach, reach) * (index ? 1.5 : 1)));
      const y = Math.max(bounds.top, Math.min(bounds.bottom, this.hero.y + this.random.range(-reach, reach)));
      this.rockets.push({ x, y, radius, warn, age: 0, hue: (this.wave + index) % FIREWORKS.colors.length });
    }
    this.stage.sound('rocketRise');
  }

  scatter(dt) {
    const { bounds } = FIREWORKS;
    Object.values(this.friends).forEach((friend) => {
      const threat = this.rockets.find((rocket) => !rocket.final && rocket.age < rocket.warn && MemoryPlay.near(friend, rocket, rocket.radius + 26));
      const [x, y] = FIREWORKS.friends[friend.id];
      if (!threat) {
        MemoryPlay.toward(friend, { x, y }, 60 * dt);
        return;
      }
      const away = Math.atan2(friend.y - threat.y || 1, friend.x - threat.x || 1);
      MemoryPlay.toward(friend, { x: Math.max(bounds.left, Math.min(bounds.right, friend.x + Math.cos(away) * 60)), y: Math.max(bounds.top, Math.min(bounds.bottom, friend.y + Math.sin(away) * 60)) }, 190 * dt);
    });
  }

  burst(dt) {
    for (const rocket of this.rockets) {
      const before = rocket.age;
      rocket.age += dt;
      if (before >= rocket.warn || rocket.age < rocket.warn) continue;
      if (rocket.final) this.blowUp();
      else {
        this.stage.sound('rocketPop');
        if (MemoryPlay.near(this.hero, rocket, rocket.radius)) this.soot.zen = FIREWORKS.sooty;
      }
    }
    this.rockets = this.rockets.filter(({ age, warn }) => age < warn + FIREWORKS.burst * 2);
  }

  blowUp() {
    this.stage.sound('rocketAll');
    this.white = 0.6;
    this.soot = { zen: Infinity, matt: Infinity, qyrie: Infinity, terence: Infinity, frank: Infinity };
    Object.values(this.friends).forEach((friend) => { friend.face = 'dizzy'; friend.stride = 0; });
    this.hero.stride = 0;
    this.enter('after');
  }

  settle(passes) {
    const { plan, laugh, snow, end } = FIREWORKS.after;
    const { frank, ...others } = this.friends;
    if (passes(plan)) this.say('qyrie', FIRE_LINES.frank.plan);
    if (passes(laugh)) this.stage.sound('smallLaugh');
    if (passes(laugh + 0.5)) [frank, ...Object.values(others)].forEach((friend) => { friend.face = 'surprised'; });
    if (passes(snow)) this.say('frank', FIRE_LINES.frank.snow);
    if (passes(snow + 1.6)) Object.values(this.friends).forEach((friend) => { friend.face = 'relieved'; });
    if (passes(end)) this.end();
  }

  get laughing() {
    const age = this.phaseAge - FIREWORKS.after.laugh;
    return this.phase === 'after' && age > 0 && age < 1.3;
  }

  renderHero(ctx) {
    ctx.save();
    if (this.laughing) ctx.translate(Math.sin(this.time * 34) * 1.6, 0);
    super.renderHero(ctx);
    ctx.restore();
    FireworksPlay.smudge(ctx, this.hero, this.soot.zen);
  }

  friend(ctx, friend) {
    super.friend(ctx, friend);
    FireworksPlay.smudge(ctx, friend, this.soot[friend.id] ?? 0);
  }

  static smudge(ctx, { x, y }, amount) {
    if (amount <= 0) return;
    ctx.save();
    ctx.globalAlpha *= Math.min(0.62, amount);
    ctx.fillStyle = '#1b1420';
    [[-14, -16, 11], [12, -20, 9], [16, 8, 10], [-12, 14, 8]].forEach(([left, top, size]) => {
      ctx.beginPath();
      ctx.ellipse(x + left, y + top, size, size * 0.6, left, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  renderUnder(ctx) {
    CampRenderer.fire(ctx, FIRE, this.time, true);
    this.rockets.filter(({ age, warn }) => age < warn).forEach(({ x, y, radius, age, warn, hue }) => {
      const color = FIREWORKS.colors[hue];
      ctx.save();
      ctx.globalAlpha = 0.3;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(x, y, radius * Easing.out(age / warn), radius * 0.8 * Easing.out(age / warn), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.95;
      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(x, y, radius, radius * 0.8, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });
  }

  renderOver(ctx) {
    this.rockets.forEach((rocket) => {
      const color = FIREWORKS.colors[rocket.hue];
      if (rocket.age < rocket.warn) {
        const fall = 1 - rocket.age / rocket.warn;
        GlowDisc.render(ctx, rocket.x + fall * 60, rocket.y - fall * 420, rocket.final ? 34 : 18, color, 0.95);
        return;
      }
      const share = Easing.clamp01((rocket.age - rocket.warn) / FIREWORKS.burst);
      if (share >= 1) return;
      ctx.save();
      ctx.globalAlpha = 1 - share;
      GlowDisc.render(ctx, rocket.x, rocket.y, rocket.radius * 1.3, color, 0.8);
      ctx.fillStyle = color;
      const sparks = rocket.final ? 46 : 16;
      for (let index = 0; index < sparks; index++) {
        const angle = (index / sparks) * Math.PI * 2;
        const reach = rocket.radius * Easing.out(share) * (index % 2 ? 1 : 0.68);
        ctx.beginPath();
        ctx.arc(rocket.x + Math.cos(angle) * reach, rocket.y + Math.sin(angle) * reach * 0.85 + share * share * 26, 4.5 * (1 - share) + 1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });
  }

  renderWeather(ctx) {
    CinematicOverlay.renderFill(ctx, '#fff6e2', Comfort.flash(Math.min(1, this.white * 1.6)));
    const amount = this.phase === 'after' ? Easing.clamp01((this.phaseAge - FIREWORKS.after.laugh) / 2.5) : 0;
    if (amount <= 0) return;
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.8 * amount;
    this.flakes.forEach(({ x, y, speed, size }) => {
      ctx.beginPath();
      ctx.arc(x + Math.sin(this.time + y) * 12, (y + this.time * speed) % 720, size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }
}
