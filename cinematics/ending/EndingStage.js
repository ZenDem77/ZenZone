import { getClass } from '../../data/classes.js';
import { CONFIG } from '../../data/config.js';
import { ENDING_VIEW } from '../../data/ending.js';
import { Boss } from '../../entities/Boss.js';
import { BossShatter } from '../../effects/BossShatter.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { CompanionRenderer } from '../../render/CompanionRenderer.js';
import { FaceRenderer } from '../../render/FaceRenderer.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { SpokenLine } from '../SpokenLine.js';

const TAU = Math.PI * 2;

export class EndingStage {
  constructor({ classId, path, run, simple = false, crystal = false, keepsake = false, sound, startSound, stopSound }) {
    const classDef = getClass(classId);
    this.hero = new classDef.entity(classDef, 0, 0);
    this.hero.setLook(path.at(-1) ?? null);
    this.form = CompanionRenderer.form(run);
    Object.assign(this, { simple, crystal, keepsake, sound, startSound, stopSound });
    this.boss = new Boss(0, 0, CONFIG.difficulty.levels.length);
    this.boss.angle = (CONFIG.bossIntro.boss.angle * Math.PI) / 180;
    this.shatter = new BossShatter(this.boss, CONFIG.bossOutro.shatter);
    this.time = 0;
    const { room, snow, flakesFromBody } = ENDING_VIEW;
    const random = new SeededRandom(room.seed);
    this.cracks = Array.from({ length: room.cracks }, () => {
      let [x, y] = [random.range(-560, 560), random.range(-380, 380)];
      const turn = random.range(0, TAU);
      return Array.from({ length: 4 }, () => {
        x += Math.cos(turn + random.range(-0.7, 0.7)) * random.range(16, 48);
        y += Math.sin(turn + random.range(-0.7, 0.7)) * random.range(16, 48);
        return { x, y };
      });
    });
    const drift = new SeededRandom(snow.seed);
    this.flakes = Array.from({ length: snow.count }, () => ({ x: drift.range(-snow.area[0] / 2, snow.area[0] / 2), y: drift.range(0, snow.area[1]), size: drift.range(...snow.size), speed: drift.range(...snow.speed), phase: drift.range(0, TAU) }));
    const melt = new SeededRandom(flakesFromBody.seed);
    this.melt = Array.from({ length: flakesFromBody.count }, () => ({ angle: melt.range(0, TAU), reach: Math.sqrt(melt.next()) * flakesFromBody.spread, rise: melt.range(...flakesFromBody.rise), size: melt.range(...flakesFromBody.size), delay: melt.next(), sway: melt.range(-1, 1) }));
  }

  speak(lines) {
    return new SpokenLine(lines, { simple: this.simple, onWord: () => this.sound('zenWord') });
  }

  update(dt) {
    this.time += dt;
  }

  inWorld(ctx, { x, y, zoom }, draw) {
    const { width, height } = CONFIG.canvas;
    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.scale(zoom, zoom);
    ctx.translate(-x, -y);
    draw();
    ctx.restore();
  }

  floor(ctx, light = 1) {
    const { inner, middle, outer, ring, crack, tiles } = ENDING_VIEW.room;
    const glow = ctx.createRadialGradient(0, 0, 30, 0, 0, 640);
    glow.addColorStop(0, inner);
    glow.addColorStop(0.45, middle);
    glow.addColorStop(1, outer);
    ctx.fillStyle = glow;
    ctx.fillRect(-1300, -900, 2600, 1800);
    ctx.save();
    ctx.globalAlpha *= 0.22 * light;
    ctx.strokeStyle = ring;
    ctx.lineWidth = 3;
    for (let index = 1; index <= tiles; index++) {
      ctx.beginPath();
      ctx.arc(0, 0, index * 95, 0, TAU);
      ctx.stroke();
    }
    ctx.globalAlpha *= 2.4;
    ctx.strokeStyle = crack;
    ctx.lineWidth = 2;
    this.cracks.forEach((points) => {
      ctx.beginPath();
      points.forEach(({ x, y }) => ctx.lineTo(x, y));
      ctx.stroke();
    });
    ctx.restore();
  }

  shadow(ctx, x, y, radius, opacity = 1) {
    ctx.save();
    ctx.globalAlpha *= ENDING_VIEW.shadow.opacity * opacity;
    ctx.fillStyle = ENDING_VIEW.shadow.color;
    ctx.beginPath();
    ctx.ellipse(x, y + radius * 0.75, radius * 1.05, radius * 0.45, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  zen(ctx, { face = 'zenGrief', kneel = 0, gone = 0, look = { x: 0, y: 0 } }) {
    const { zen, body } = ENDING_VIEW;
    const { radius, tier } = this.boss;
    if (gone < 1) {
      ctx.save();
      ctx.globalAlpha *= (1 - gone) ** 1.4;
      this.shadow(ctx, zen.x, zen.y, radius, 1);
      ctx.translate(zen.x, zen.y + body.drop * kneel);
      ctx.rotate(body.tilt * kneel);
      ctx.scale(1 + (body.spread - 1) * kneel, 1 + (body.kneel - 1) * kneel);
      this.shatter.renderBody(ctx, 0, this.time);
      FaceRenderer.render(ctx, face, 0, 0, radius * CONFIG.enemyView.face.combatScale, { time: this.time, gaze: { x: look.x * radius * 0.16, y: look.y * radius * 0.16 }, look: tier.face });
      ctx.restore();
    }
    if (gone > 0) this.meltAway(ctx, gone);
  }

  meltAway(ctx, gone) {
    const { zen, snow } = ENDING_VIEW;
    ctx.save();
    ctx.fillStyle = snow.color;
    this.melt.forEach(({ angle, reach, rise, size, delay, sway }) => {
      const share = Math.max(0, Math.min(1, gone * 1.6 - delay * 0.6));
      if (share <= 0 || share >= 1) return;
      ctx.globalAlpha = Math.sin(share * Math.PI) * 0.95;
      ctx.beginPath();
      ctx.arc(zen.x + Math.cos(angle) * reach + Math.sin(share * 5 + angle) * 12 * sway, zen.y + Math.sin(angle) * reach - Math.sin(share * 2.4) * rise + share * share * 60, size, 0, TAU);
      ctx.fill();
    });
    ctx.restore();
  }

  player(ctx, { x, y }, angle = -Math.PI / 2, opacity = 1) {
    ctx.save();
    ctx.globalAlpha *= opacity;
    this.shadow(ctx, x, y, this.hero.radius);
    this.hero.aimAngle = angle;
    ctx.translate(x, y);
    this.hero.render(ctx, this.time);
    ctx.restore();
  }

  companion(ctx, { x, y, face = 'open', look, opacity = 1, tilt = 0 }) {
    CompanionRenderer.render(ctx, { x, y: y + Math.sin(this.time * 2.1) * 4, time: this.time, scale: ENDING_VIEW.companion, face, look, opacity, tilt, form: this.form });
  }

  snowfall(ctx, amount = 1) {
    const { area, sway, color } = ENDING_VIEW.snow;
    ctx.save();
    ctx.fillStyle = color;
    this.flakes.forEach(({ x, y, size, speed, phase }, index) => {
      const shown = Math.max(0, Math.min(1, amount * this.flakes.length - index));
      if (shown <= 0) return;
      ctx.globalAlpha = shown * 0.7;
      ctx.beginPath();
      ctx.arc(x + Math.sin(this.time * 0.9 + phase) * sway, ((y + this.time * speed) % area[1]) - area[1] / 2, size, 0, TAU);
      ctx.fill();
    });
    ctx.restore();
  }

  glow(ctx, { x, y }, radius, color, opacity) {
    GlowDisc.render(ctx, x, y, radius, color, opacity);
  }
}
