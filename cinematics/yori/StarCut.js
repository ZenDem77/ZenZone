import { YORI_STAR } from '../../data/yori/ultimate.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { StarArt } from '../../render/bosses/StarArt.js';
import { Comfort } from '../../systems/Comfort.js';
import { Smoothness } from '../../systems/Smoothness.js';
import { Easing } from '../Easing.js';
import { StarScene } from './StarScene.js';

const { camera: CAMERA, night: NIGHT, cut: CUT, sand: SAND } = YORI_STAR;
const REACH = 2600;

export class StarCut extends StarScene {
  get kind() {
    return 'cut';
  }

  get settings() {
    return CUT;
  }

  prepare() {
    const { boss, player, state: { map } } = this;
    const { star } = boss;
    this.star = star;
    this.at = { x: player.x, y: player.y };
    this.held = { x: star.x, y: star.y };
    this.way = { x: Math.cos(star.angle), y: Math.sin(star.angle) };
    const room = Math.max(0, map.edgeDistance(player, star.angle, player.radius) - CUT.margin);
    this.goes = Math.min(CUT.thrown, room);
    player.hitFlashUntil = -Infinity;
  }

  timeline() {
    const { beats, state, player } = this;
    return [
      { at: 0, run: () => this.sound('yoriStarLine') },
      { at: beats.line, run: () => {
        this.sound('yoriStarHit', { at: player });
        state.camera.shake({ magnitude: 15, duration: 0.45, decay: true });
      } },
      { at: beats.apart, run: () => this.apart() },
    ];
  }

  apart() {
    const { boss, state } = this;
    this.broken = true;
    boss.scatter(state);
  }

  act(dt) {
    const { beats, star, held, way, time, player, at, goes, body } = this;
    const flown = Math.max(0, time - beats.line);
    this.pose(time < beats.apart ? 'star' : 'waiting', { blow: time < beats.line });
    if (!this.broken) {
      Object.assign(star, { x: held.x + way.x * flown * CUT.speed, y: held.y + way.y * flown * CUT.speed, blur: flown > 0 ? 1 : 0 });
      star.turn += flown > 0 ? dt * YORI_STAR.spin.flying : 0;
    }
    const thrown = this.share(beats.line, beats.line + 0.85);
    const gone = Easing.out(thrown) * goes;
    Object.assign(player, { x: at.x + way.x * gone, y: at.y + way.y * gone });
    Object.assign(body, { lift: Math.sin(thrown * Math.PI) * CUT.hop, spin: Math.PI * 2 * CUT.turns * Easing.out(thrown) * (way.x < 0 ? -1 : 1) });
  }

  cameraKeys() {
    const { beats, from, at, way, goes } = this;
    const after = { x: at.x + way.x * goes * 0.5, y: at.y + way.y * goes * 0.5 };
    return [
      { at: 0, spot: from },
      { at: beats.line, spot: { ...at, zoom: from.zoom * 1.06 }, ease: Easing.out },
      { at: beats.apart, spot: { ...after, zoom: CAMERA.hold } },
      { at: beats.end, spot: this.homeView },
    ];
  }

  conclude() {
    this.boss.endStar();
  }

  renderUnder(ctx) {
    const { beats, at, star, time } = this;
    this.shade(ctx, NIGHT.color, NIGHT.cut * (1 - this.share(beats.line, beats.open)));
    const open = this.share(beats.line, beats.open);
    if (open <= 0) return;
    const left = 1 - this.share(beats.apart, beats.end);
    ctx.save();
    ctx.translate(at.x, at.y);
    ctx.rotate(star.angle);
    ctx.globalAlpha = 0.75 * left;
    ctx.fillStyle = NIGHT.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, 900, 13 * Easing.out(open), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    this.renderSand(ctx, time - beats.line);
  }

  renderSand(ctx, age) {
    const { at, way } = this;
    const count = Math.ceil(26 * Smoothness.look.sparks);
    const share = Easing.clamp01(age / 0.8);
    if (share >= 1) return;
    for (let index = 0; index < count; index++) {
      const along = ((index + 0.5) / count - 0.5) * 1500;
      const side = index % 2 ? 1 : -1;
      const puff = 0.5 + 0.5 * Math.abs(Math.sin(index * 7.7));
      const out = side * (12 + 130 * puff * Easing.out(share));
      GlowDisc.render(ctx, at.x + way.x * along - way.y * out, at.y + way.y * along + way.x * out - 60 * puff * Math.sin(share * Math.PI), 34 + 90 * puff * share, SAND.color, 0.55 * (1 - share));
    }
  }

  renderOver(ctx) {
    const { beats, star, time } = this;
    this.drawBoss(ctx);
    if (!this.broken) StarArt.draw(ctx, { ...star, opacity: 1 - this.share(beats.open, beats.apart) * 0.5 });
    this.drawPlayer(ctx);
    if (time < beats.open) this.renderLine(ctx);
  }

  renderLine(ctx) {
    const { beats, at, star, time } = this;
    const open = Easing.in(this.share(beats.line, beats.open));
    const grown = Easing.out(Easing.clamp01((time + 0.02) / (beats.line * 0.5)));
    ctx.save();
    ctx.translate(at.x, at.y);
    ctx.rotate(star.angle);
    ctx.globalAlpha = (1 - open) * (0.6 + 0.4 * Comfort.flash(1));
    ctx.fillStyle = YORI_STAR.light.core;
    ctx.beginPath();
    ctx.ellipse(0, 0, REACH * grown, 3.5 + 20 * this.share(beats.line, beats.open), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
