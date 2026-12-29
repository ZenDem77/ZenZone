import { CONFIG } from '../../data/config.js';
import { PASH_SCENES } from '../../data/pash/scenes.js';
import { Comfort } from '../../systems/Comfort.js';
import { CinematicOverlay } from '../CinematicOverlay.js';
import { Easing } from '../Easing.js';
import { BreathArt } from './BreathArt.js';
import { BreathScene } from './BreathScene.js';
import { UnderMirror } from './UnderMirror.js';

const { mirror: MIRROR, camera: { throughMirror: CAMERA }, colors: COLORS, fist: FIST } = PASH_SCENES;
const TAU = Math.PI * 2;

export class ThroughMirror extends BreathScene {
  get reach() {
    return this.boss.radius + this.player.radius + MIRROR.apart;
  }

  endSpot() {
    const { boss, player, state: { map } } = this;
    const away = Math.hypot(player.x - boss.x, player.y - boss.y);
    const turned = Math.abs(Math.atan2(Math.sin(this.way - Math.atan2(player.y - boss.y, player.x - boss.x)), Math.cos(this.way - Math.atan2(player.y - boss.y, player.x - boss.x)))) > 0.01;
    const room = map.edgeDistance(boss, this.way, player.radius);
    return this.along(Math.min(room, Math.max(this.reach, turned ? this.reach : away) + MIRROR.throw));
  }

  get landAt() {
    const { burst, end } = this.beats;
    return burst + (end - burst) * MIRROR.land;
  }

  timeline() {
    const { punch, under, hit, burst } = this.beats;
    const { start, end } = this.spots;
    const { shake } = PASH_SCENES;
    return [
      { at: 0.02, run: () => this.sound('pashLiftUp', { at: this.player }) },
      { at: punch - MIRROR.slam, run: () => this.sound('pashFallingFist') },
      { at: punch, run: () => {
        this.sound('pashThrough');
        this.state.camera.shake(shake.slam);
        this.ring(start, { size: 2 });
      } },
      { at: under, run: () => {
        this.state.game.audio.muffle(hit - under);
        this.sound('pashUnder');
      } },
      { at: hit, run: () => {
        this.sound('pashMirrorHit');
        this.hit();
      } },
      { at: burst, run: () => {
        this.sound('pashBurstOut');
        this.state.camera.shake(shake.slam);
        this.ring(start, { size: 2.6, skip: true });
      } },
      { at: this.landAt, run: () => {
        this.sound('pashMirrorLand', { at: this.player });
        this.ring(end, { size: 1, skip: true });
        this.state.camera.shake(shake.skip);
      } },
    ];
  }

  act() {
    const { time, beats, boss, player, body, spots: { start, end } } = this;
    const { punch, hit, burst } = beats;
    const slam = time >= punch - MIRROR.slam && time < burst;
    this.pose(boss.figure, slam ? 'slam' : time < burst ? 'lift' : 'done', { quick: slam });
    if (time < punch) this.pose(boss.other, 'looking');
    else if (time < burst) this.pose(boss.other, time < hit ? 'drawn' : 'thrust', { angle: 0, quick: time >= hit });
    else boss.other.staged = null;
    player.aimAngle = this.flatCovers ? Math.PI + PASH_SCENES.carry : this.way + PASH_SCENES.carry;
    boss.expression.id = slam ? 'determined' : 'gentle';
    if (time < punch) {
      const up = Easing.inOut(this.share(0, punch * 0.8));
      Object.assign(player, start);
      Object.assign(body, { lift: MIRROR.lift * up, scale: 1 + (MIRROR.grow - 1) * up, spin: Math.sin(time * 3) * MIRROR.sway * up, opacity: 1 });
      return;
    }
    if (time < burst) {
      const down = this.share(punch, punch + MIRROR.gone);
      Object.assign(body, { lift: MIRROR.lift * (1 - Easing.clamp01(down * 3)), scale: MIRROR.grow * (1 - 0.8 * down), spin: down * 2.4, opacity: 1 - Easing.in(down) });
      return;
    }
    const share = this.share(burst, this.landAt);
    Object.assign(player, { x: start.x + (end.x - start.x) * share, y: start.y + (end.y - start.y) * share });
    const high = Math.sin(Math.min(1, share) ** 0.75 * Math.PI);
    Object.assign(body, { lift: MIRROR.high * high, scale: 1 + (MIRROR.big - 1) * high, spin: share < 1 ? TAU * Easing.inOut(share) : 0, opacity: 1 });
  }

  cameraKeys() {
    const { from, rest, boss, beats: { punch, burst, end } } = this;
    const { start } = this.spots;
    const middle = { x: start.x * 0.7 + boss.x * 0.3, y: start.y * 0.7 + boss.y * 0.3 - 30 };
    return [
      { at: 0, spot: from },
      { at: punch * 0.8, spot: this.near(middle, CAMERA.lift) },
      { at: punch, spot: this.near(middle, CAMERA.lift) },
      { at: punch + 0.18, spot: this.near(start, CAMERA.punch), ease: Easing.out },
      { at: burst - 0.01, spot: this.near(start, CAMERA.punch) },
      { at: burst, spot: this.near({ x: start.x, y: start.y - MIRROR.high * 0.5 }, CAMERA.burst) },
      { at: end - (end - burst) * 0.45, spot: this.near({ x: start.x, y: start.y - MIRROR.high * 0.5 }, CAMERA.burst) },
      { at: end, spot: rest },
    ];
  }

  get flatCovers() {
    return this.time >= this.beats.under && this.time < this.beats.burst;
  }

  get flash() {
    const { hit, burst } = this.beats;
    if (this.time < hit) return 0;
    if (this.time < burst) return 1 - Easing.inOut(this.share(hit + 0.03, burst));
    return 0.75 * (1 - Easing.out(this.share(burst, burst + 0.25)));
  }

  get glare() {
    return Comfort.flash(this.flash);
  }

  get open() {
    const { punch, burst, end } = this.beats;
    if (this.time < burst) return Easing.out(this.share(punch, punch + 0.14));
    return 1 - Easing.inOut(this.share(this.landAt - 0.1, end - 0.06));
  }

  renderUnder(ctx) {
    const { time, beats, open, spots: { start } } = this;
    const { punch, burst, end } = beats;
    this.mirrorBoss(ctx);
    if (time < punch) {
      const seen = Easing.inOut(this.share(0, punch * 0.7));
      this.drawReflection(ctx, { x: start.x, y: start.y + 26, scale: 0.7 + 0.75 * seen, opacity: seen });
    }
    BreathArt.cracks(ctx, start, time < burst ? open : 1, time < punch ? 0 : open);
    if (time >= punch) BreathArt.hole(ctx, start, MIRROR.hole * open);
    if (time >= burst && time < end) this.mirrorPlayer(ctx);
    this.renderRings(ctx);
  }

  renderOver(ctx) {
    const { time, beats, spots: { start }, player, body } = this;
    const { punch, burst } = beats;
    this.shade(ctx, COLORS.deep, 0.32 * (time < burst ? this.share(0, punch * 0.6) : 1 - this.share(burst, this.landAt)));
    if (time >= burst) {
      this.shade(ctx, BreathArt.tone.ground, this.flash);
      BreathArt.moon(ctx, { x: player.x, y: player.y - body.lift }, MIRROR.moon * (0.8 + 0.2 * this.share(burst, burst + 0.3)), Easing.clamp01(body.lift / 90) * 0.92);
    }
    this.drawBoss(ctx);
    if (time < punch) BreathArt.streaks(ctx, start, -time * 0.5 + 4, this.share(0, 0.2) * 0.7);
    this.drawPlayer(ctx);
    if (time >= burst) BreathArt.shards(ctx, start, this.share(burst, burst + 0.85));
    this.renderFallingFist(ctx);
  }

  renderFallingFist(ctx) {
    const { time, beats: { punch }, spots: { start } } = this;
    const { slam } = MIRROR;
    if (time < punch - slam || time > punch + 0.24) return;
    const down = Easing.in(this.share(punch - slam, punch));
    const gone = this.share(punch + 0.05, punch + 0.24);
    BreathArt.fist(ctx, { x: start.x, y: start.y - 40 - 520 * (1 - down) }, FIST.slam * (1.7 - 0.7 * down), Math.PI / 2, { opacity: 1 - gone, age: time, trail: 2.2 });
  }

  renderFlatCover(ctx) {
    const { width, height } = CONFIG.canvas;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, width, height);
    ctx.clip();
    UnderMirror.render(ctx, this);
    ctx.restore();
    this.renderBars(ctx);
  }

  renderScreen(ctx) {
    const { under } = this.beats;
    if (!this.isSolid && this.time < under) CinematicOverlay.renderFill(ctx, COLORS.deep, Easing.in(this.share(under - 0.2, under)));
    super.renderScreen(ctx);
  }
}
