import { CONFIG } from '../data/config.js';
import { Comfort } from '../systems/Comfort.js';
import { BossShatter } from '../effects/BossShatter.js';
import { DimensionalRift } from '../effects/DimensionalRift.js';
import { ZEN_FACES } from '../data/zenFaces.js';
import { FaceRenderer } from '../render/FaceRenderer.js';
import { WorldPortal } from '../effects/WorldPortal.js';
import { CrystalReward } from '../effects/CrystalReward.js';
import { CinematicOverlay } from './CinematicOverlay.js';
import { Easing } from './Easing.js';

export class BossOutro {
  constructor(state) {
    this.state = state;
    this.settings = CONFIG.bossOutro;
    this.reset();
  }

  reset() {
    this.playing = false;
    this.leadsOn = false;
    this.time = 0;
    this.hold = 0;
    this.skipAge = null;
    this.events = [];
    this.boss = null;
    this.shatter = null;
    this.rift = null;
    this.crystal = null;
  }

  get canSkip() {
    return this.playing && this.skipAge === null && this.time >= CONFIG.bossIntro.skip.showFrom && this.time < this.settings.fade.start;
  }

  get atGate() {
    return this.playing && this.time >= this.settings.gate.cutAt;
  }

  ramp(start, duration) {
    return Easing.clamp01((this.time - start) / duration);
  }

  start(boss, dropsCrystal = false, leadsOn = false) {
    const { camera } = this.state;
    this.reset();
    this.playing = true;
    this.leadsOn = leadsOn;
    this.boss = boss;
    this.shatter = new BossShatter(boss, this.settings.shatter);
    this.rift = new DimensionalRift(boss.x, boss.y, this.settings.rift, boss.radius);
    if (dropsCrystal) this.crystal = new CrystalReward(boss.x, boss.y, this.settings.crystal);
    this.from = { x: camera.viewX + camera.viewWidth / 2, y: camera.viewY + camera.viewHeight / 2, zoom: camera.zoom };
    this.events = this.timeline();
    this.state.clearTimeEffects();
    this.applyCamera();
  }

  timeline() {
    const { blow, cracks, shatter, gate, title } = this.settings;
    const { state, boss } = this;
    const steps = Array.from({ length: gate.steps }, (_, index) => ({
      at: gate.walkStart + (index / gate.steps) * gate.walkDuration,
      action: () => state.sound('cinematicStep'),
    }));
    return [
      { at: 0, action: () => { state.camera.shake(blow.shake); state.sound('outroBlow'); } },
      ...cracks.sounds.map((at) => ({ at, action: () => state.sound('outroCrack') })),
      {
        at: shatter.at,
        action: () => {
          this.hold = shatter.hold;
          state.camera.shake(shatter.shake);
          state.effects.ring(boss.x, boss.y, CONFIG.dimensionalRift.color, shatter.ring);
          state.sound('outroBreak');
        },
      },
      ...this.rift.events(state),
      ...(this.crystal ? [{ at: this.settings.crystal.at, action: () => state.sound('crystalGain') }] : []),
      { at: gate.cutAt, action: () => this.placePlayer() },
      { at: gate.openStart, action: () => state.openGate() },
      { at: gate.leaveStart, action: () => state.sound('portalPass') },
      ...steps,
      ...(this.leadsOn ? [] : [{ at: title.start, action: () => state.sound('victory') }]),
    ].map((event) => ({ ...event, fired: false }));
  }

  placePlayer() {
    const { player, camera } = this.state;
    player.aimAngle = Math.PI / 2;
    camera.shakeRemaining = 0;
    this.movePlayer();
  }

  movePlayer() {
    const { walkFrom, walkStart, walkDuration } = this.settings.gate;
    const { player, room } = this.state;
    const { x, y } = WorldPortal.spot(room);
    player.x = x;
    player.y = walkFrom + (y - walkFrom) * this.ramp(walkStart, walkDuration);
  }

  skip() {
    if (this.canSkip) this.skipAge = 0;
  }

  update(realDt) {
    if (!this.playing) return;
    const held = Math.min(this.hold, realDt);
    this.hold -= held;
    this.time += realDt - held;
    if (this.skipAge !== null) {
      this.skipAge += realDt;
      if (this.skipAge >= CONFIG.bossIntro.skip.fadeOut) {
        this.finish();
        return;
      }
    }
    if (this.time >= (this.leadsOn ? this.settings.title.start + this.settings.title.fadeIn : this.settings.duration)) {
      this.finish();
      return;
    }
    for (const event of this.events) {
      if (event.fired || this.time < event.at) continue;
      event.fired = true;
      event.action();
    }
    if (this.atGate) this.movePlayer();
    this.rift.time = this.time;
    this.applyCamera();
  }

  finish() {
    const tunePlayed = this.time >= this.settings.title.start;
    this.playing = false;
    if (!tunePlayed && !this.leadsOn) this.state.sound('victory');
    this.state.onOutroFinished();
  }

  framing() {
    const { push, drift, gate } = this.settings;
    const { boss, from } = this;
    const { width } = this.state.room;
    if (this.atGate) return { x: width / 2, y: gate.cameraY, zoom: gate.zoom };
    const amount = Easing.inOut(this.ramp(push.start, push.duration));
    const back = Easing.inOut(this.ramp(drift.start, drift.duration));
    const zoom = from.zoom + (push.zoom - from.zoom) * amount;
    return {
      x: from.x + (boss.x - from.x) * amount,
      y: from.y + (boss.y - from.y) * amount,
      zoom: zoom + (drift.zoom - push.zoom) * back,
    };
  }

  applyCamera() {
    const { camera, room } = this.state;
    const { x, y, zoom } = this.framing();
    if (this.atGate) {
      camera.frame(x, y, zoom);
      return;
    }
    const halfWidth = camera.viewWidth / (2 * zoom);
    const halfHeight = camera.viewHeight / (2 * zoom);
    camera.frame(
      Math.min(Math.max(x, halfWidth), room.width - halfWidth),
      Math.min(Math.max(y, halfHeight), room.height - halfHeight),
      zoom,
    );
  }

  hudAlpha() {
    return 1 - this.ramp(0, this.settings.hud.fadeOut);
  }

  dimAmount() {
    if (this.atGate) return 0;
    const { dim } = this.settings;
    return this.ramp(dim.start, dim.fadeIn) * (1 - this.ramp(dim.fadeOutStart, dim.fadeOut));
  }

  get gateTheme() {
    return 'leave';
  }

  gateOpening() {
    if (!this.playing) return 0;
    const { openStart, openDuration, closeStart, closeDuration } = this.settings.gate;
    return Easing.outBack(this.ramp(openStart, openDuration), CONFIG.worldPortal.overshoot) * (1 - Easing.in(this.ramp(closeStart, closeDuration)));
  }

  sealOpacity() {
    return 1;
  }

  presence() {
    const { leaveStart, leaveDuration } = this.settings.gate;
    return 1 - Easing.in(this.ramp(leaveStart, leaveDuration));
  }

  renderWorld(ctx) {
    if (this.atGate) return;
    const { room } = this.state;
    const { cracks, shatter, pull } = this.settings;
    CinematicOverlay.renderDim(ctx, CONFIG.bossIntro.dim, this.dimAmount(), room);
    this.rift.render(ctx);
    if (this.time < shatter.at) {
      const progress = this.ramp(cracks.start, cracks.duration);
      this.shatter.renderBody(ctx, progress, this.time);
      if (this.boss.peaceful) FaceRenderer.render(ctx, ZEN_FACES.peace.idle, this.boss.x, this.boss.y, this.boss.radius * CONFIG.enemyView.face.combatScale, { time: this.time, look: this.boss.tier.face });
      return;
    }
    const age = this.time - shatter.at;
    this.shatter.renderShards(ctx, Easing.out(Easing.clamp01(age / shatter.shards.burst)), age, (shard) => (
      Easing.in(this.ramp(pull.start + shard.delay * pull.stagger, pull.duration - pull.stagger))
    ));
    this.shatter.renderEmbers(ctx, this.time - pull.start - pull.duration);
    this.rift.renderBolts(ctx);
    this.crystal?.render(ctx, this.time - this.settings.crystal.at);
  }

  renderScreen(ctx) {
    const { bars, dim, skip } = CONFIG.bossIntro;
    const { blow, bars: ownBars, fade } = this.settings;
    CinematicOverlay.renderVignette(ctx, dim, this.dimAmount());
    CinematicOverlay.renderFill(ctx, CONFIG.dimensionalRift.flash.color, this.rift.flash());
    CinematicOverlay.renderBars(ctx, bars, Easing.out(this.ramp(0, ownBars.slideIn)));
    CinematicOverlay.renderFill(ctx, blow.flash.color, Comfort.flash(blow.flash.opacity) * (1 - this.ramp(0, blow.flash.duration)));
    CinematicOverlay.renderFill(ctx, fade.color, this.ramp(fade.start, fade.duration));
    this.renderTitle(ctx);
    if (this.canSkip) CinematicOverlay.renderSkipHint(ctx, skip, bars.height);
    if (this.skipAge !== null) CinematicOverlay.renderFill(ctx, skip.fadeColor, Easing.clamp01(this.skipAge / skip.fadeOut));
  }

  renderTitle(ctx) {
    const { start, fadeIn, text, size, color } = this.settings.title;
    const alpha = this.ramp(start, fadeIn);
    if (alpha <= 0 || this.leadsOn) return;
    const { canvas, theme } = CONFIG;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.font = `bold ${size}px ${theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, canvas.width / 2, canvas.height / 2);
    ctx.restore();
  }
}
