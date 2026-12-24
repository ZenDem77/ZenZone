import { CONFIG } from '../../data/config.js';
import { LIGHTS } from '../../data/memories.js';
import { FIRE_LINES, STORY_PROMPTS } from '../../data/storyText.js';
import { CampRenderer } from '../../render/CampRenderer.js';
import { FriendRenderer } from '../../render/FriendRenderer.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { FRIENDS } from '../../data/song.js';
import { MemoryGround } from './MemoryGround.js';
import { MemoryPlay } from './MemoryPlay.js';

export class LightsPlay extends MemoryPlay {
  constructor(stage) {
    super(stage);
    const { fire, lost, width, height, storm } = LIGHTS;
    Object.assign(this.hero, { x: fire.x, y: fire.y + 95 });
    this.friends = MemoryPlay.place(lost);
    this.found = [];
    this.seated = false;
    this.ground = new MemoryGround('snowfield', { width, height, clear: (spot) => MemoryPlay.near(spot, fire, 260) || Object.values(lost).some(([x, y]) => MemoryPlay.near(spot, { x, y }, 130)) });
    this.camera = { x: this.hero.x - CONFIG.canvas.width / 2, y: this.hero.y - CONFIG.canvas.height / 2 };
    const random = new SeededRandom(storm.seed);
    this.flakes = Array.from({ length: storm.count }, () => ({ x: random.range(0, CONFIG.canvas.width), y: random.range(0, CONFIG.canvas.height), speed: random.range(...storm.speed), length: random.range(...storm.length) }));
  }

  get back() {
    return '#ffffff';
  }

  get beds() {
    return { campfire: { level: 0.3 }, frostWind: { level: 1 } };
  }

  get prompt() {
    if (this.phase === 'start') return STORY_PROMPTS.lights;
    return this.phase === 'seat' ? STORY_PROMPTS.seat : null;
  }

  play(dt, input, passes) {
    const { width, height, fire } = LIGHTS;
    if (!this.seated) this.walk(dt, MemoryPlay.wish(input), { left: 60, right: width - 60, top: 120, bottom: height - 60 });
    this.follow(dt, width, height);
    if (this.phase === 'start') {
      this.gather();
      this.lead(dt);
      if (this.found.length === FRIENDS.length && MemoryPlay.near(this.hero, fire, LIGHTS.home)) this.enter('count');
      return;
    }
    this.sitDown(dt);
    if (this.phase === 'count') {
      FIRE_LINES.terence.counts.forEach((line, index) => { if (passes(LIGHTS.countAt + index * LIGHTS.countGap * 1.9)) this.say('terence', line); });
      if (this.phaseAge > LIGHTS.countAt + 4 * LIGHTS.countGap * 1.9 + 0.6) this.enter('seat');
    } else if (this.phase === 'seat' && MemoryPlay.acted(input) && MemoryPlay.near(this.hero, fire, LIGHTS.home * 1.4)) {
      this.seated = true;
      this.enter('five');
    } else if (this.phase === 'five') {
      MemoryPlay.toward(this.hero, { x: fire.x + LIGHTS.seat.x, y: fire.y + LIGHTS.seat.y }, 160 * dt);
      if (passes(1.1)) this.say('terence', FIRE_LINES.terence.five);
      if (passes(LIGHTS.linger - 1)) Object.values(this.friends).forEach((friend) => { friend.face = 'closed'; });
      if (this.phaseAge > LIGHTS.linger + 1) this.end();
    }
  }

  gather() {
    for (const friend of Object.values(this.friends)) {
      if (this.found.includes(friend) || !MemoryPlay.near(friend, this.hero, LIGHTS.touch)) continue;
      this.found.push(friend);
      friend.face = 'happy';
      this.stage.sound('lanternFound');
    }
  }

  lead(dt) {
    this.found.forEach((friend, index) => {
      const ahead = index ? this.found[index - 1] : this.hero;
      if (!MemoryPlay.near(friend, ahead, LIGHTS.follow)) MemoryPlay.toward(friend, ahead, Math.min(300 * dt, Math.hypot(friend.x - ahead.x, friend.y - ahead.y) - LIGHTS.follow + 0.5));
      else friend.stride = 0;
    });
  }

  sitDown(dt) {
    const { fire, seats } = LIGHTS;
    Object.values(this.friends).forEach((friend) => MemoryPlay.toward(friend, { x: fire.x + seats[friend.id][0], y: fire.y + seats[friend.id][1] }, 170 * dt));
  }

  renderUnder(ctx) {
    CampRenderer.fire(ctx, LIGHTS.fire, this.time, true);
  }

  renderWeather(ctx) {
    const { width, height } = CONFIG.canvas;
    const { storm, sight } = LIGHTS;
    const calm = this.seated ? Math.max(0.15, 1 - this.phaseAge / 3) : 1;
    const { x, y } = this.camera;
    const at = { x: this.hero.x - x, y: this.hero.y - y };
    const fog = ctx.createRadialGradient(at.x, at.y, sight * 0.35, at.x, at.y, sight * 2);
    fog.addColorStop(0, 'rgba(205, 219, 238, 0)');
    fog.addColorStop(1, 'rgba(205, 219, 238, 0.96)');
    ctx.save();
    ctx.globalAlpha *= calm;
    ctx.fillStyle = fog;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
    this.renderLanterns(ctx);
    ctx.save();
    ctx.strokeStyle = storm.color;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.6 * calm;
    ctx.beginPath();
    this.flakes.forEach(({ x: left, y: top, speed, length }) => {
      const px = ((((left - this.time * speed - x) % width) + width) % width);
      const py = ((((top + this.time * speed * storm.slant - y) % height) + height) % height);
      ctx.moveTo(px, py);
      ctx.lineTo(px + length, py - length * storm.slant);
    });
    ctx.stroke();
    ctx.restore();
  }

  renderLanterns(ctx) {
    const { width, height } = CONFIG.canvas;
    const edge = 74;
    Object.values(this.friends).forEach((friend) => {
      const at = { x: friend.x - this.camera.x, y: friend.y - this.camera.y - 6 };
      const kept = { x: Math.max(edge, Math.min(width - edge, at.x)), y: Math.max(edge + 20, Math.min(height - edge - 40, at.y)) };
      const away = kept.x !== at.x || kept.y !== at.y;
      if (away && this.found.includes(friend)) return;
      FriendRenderer.orb(ctx, friend.id, away ? kept.x : at.x + 24, away ? kept.y : at.y, { radius: away ? 5 : 7, opacity: away ? 0.55 + Math.sin(this.time * 2.4 + friend.x) * 0.2 : 0.95, calm: 1, time: this.time });
    });
  }
}
