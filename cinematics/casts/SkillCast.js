import { CONFIG } from '../../data/config.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { Easing } from '../Easing.js';
import { CutIn } from './CutIn.js';

const TAU = Math.PI * 2;

export class SkillCast {
  constructor(skill) {
    this.player = skill.player;
    this.time = 0;
    this.art = new skill.settings.cast.type(skill);
    this.cutIn = new CutIn(skill);
    const { spikes } = this.settings.ink;
    const random = new SeededRandom(skill.settings.cast.seed + 9);
    this.spikes = Array.from({ length: spikes.count }, (_, index) => ({ angle: ((index + random.range(0.1, 0.9)) / spikes.count) * TAU, near: random.range(spikes.near, spikes.near * 1.8), width: random.range(0.3, 1) * spikes.width }));
  }

  get settings() {
    return CONFIG.skillCast;
  }

  get finished() {
    return this.time >= this.settings.windup + this.settings.release;
  }

  get share() {
    return Easing.clamp01(this.time / this.settings.windup);
  }

  get releaseShare() {
    return Easing.clamp01((this.time - this.settings.windup) / this.settings.release);
  }

  get releasing() {
    return this.time >= this.settings.windup;
  }

  get inking() {
    const { windup, ink } = this.settings;
    return !this.releasing && this.time >= windup - ink.duration;
  }

  update(realDt) {
    this.time += realDt;
  }

  playerLift() {
    return this.releasing ? 0 : this.art.lift(this.share);
  }

  atPlayer(ctx, draw) {
    ctx.save();
    ctx.translate(this.player.x, this.player.y);
    draw();
    ctx.restore();
  }

  fill(ctx, view, opacity) {
    ctx.save();
    ctx.globalAlpha *= opacity;
    ctx.fillStyle = this.art.colors.dark;
    ctx.fillRect(view.left, view.top, view.right - view.left, view.bottom - view.top);
    ctx.restore();
  }

  renderUnder(ctx, view) {
    const { dim, dimIn } = this.settings;
    this.fill(ctx, view, dim * Easing.clamp01(this.time / dimIn) * (1 - this.releaseShare));
    if (!this.releasing) this.atPlayer(ctx, () => this.art.renderUnder(ctx, this.share));
  }

  renderInk(ctx, view) {
    if (!this.inking) return;
    this.fill(ctx, view, this.settings.ink.opacity);
    const { reach } = this.settings.ink.spikes;
    this.atPlayer(ctx, () => {
      ctx.translate(0, -this.playerLift());
      ctx.fillStyle = this.art.colors.mid;
      ctx.beginPath();
      this.spikes.forEach(({ angle, near, width }) => {
        ctx.moveTo(Math.cos(angle) * near, Math.sin(angle) * near);
        ctx.lineTo(Math.cos(angle - width) * reach, Math.sin(angle - width) * reach);
        ctx.lineTo(Math.cos(angle + width) * reach, Math.sin(angle + width) * reach);
        ctx.closePath();
      });
      ctx.fill();
    });
  }

  renderOver(ctx) {
    this.atPlayer(ctx, () => {
      if (this.releasing) this.art.renderRelease(ctx, this.releaseShare);
      else this.art.renderOver(ctx, this.share);
    });
  }

  renderScreen(ctx) {
    const { enter, leaveAt, leave } = this.settings.cutIn;
    this.cutIn.render(ctx, this.time, Easing.clamp01(this.time / enter), Easing.clamp01((this.time - leaveAt) / leave));
  }
}
