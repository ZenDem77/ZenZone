import { CONFIG } from '../data/config.js';
import { Comfort } from '../systems/Comfort.js';
import { BossShatter } from '../effects/BossShatter.js';
import { DimensionalRift } from '../effects/DimensionalRift.js';
import { ZEN_LINES, ZEN_SPEECH } from '../data/zenLines.js';
import { Companion } from '../entities/Companion.js';
import { SpokenLine } from './SpokenLine.js';
import { StoryProgress } from '../systems/StoryProgress.js';
import { WorldPortal } from '../effects/WorldPortal.js';
import { FaceRenderer } from '../render/FaceRenderer.js';
import { BossNameCard } from './BossNameCard.js';
import { CinematicOverlay } from './CinematicOverlay.js';
import { Easing } from './Easing.js';

export class BossIntro {
  constructor(state) {
    this.state = state;
    this.settings = CONFIG.bossIntro;
    this.nameCard = new BossNameCard(this.settings.nameCard);
    this.finished = true;
    this.time = this.settings.duration;
    this.skipAge = null;
    this.hold = 0;
    this.fadeInAge = Infinity;
    this.events = [];
    this.rift = null;
    this.shatter = null;
    this.boss = null;
    this.playerHome = null;
    this.speech = null;
    this.glance = null;
    this.hasGuest = false;
    this.talkTime = 0;
    this.hushed = false;
  }

  static linesFor(run) {
    const { story, difficulty } = run;
    if (StoryProgress.lastFight(run)) return story.tell('youKnowNow') ? ZEN_LINES.last : null;
    if (story.ended) return ZEN_LINES.rematch[story.rematches++ % ZEN_LINES.rematch.length];
    return story.hear(difficulty) ? ZEN_LINES.intro[difficulty] : null;
  }

  prepareTalk(lines) {
    const { state } = this;
    this.talkTime = 0;
    this.hushed = false;
    this.speech = null;
    this.glance = null;
    this.hasGuest = false;
    if (!lines) return;
    const { run, tutorialProgress } = state.game;
    this.speech = new SpokenLine(lines, { simple: tutorialProgress.simpleMode, onWord: () => state.sound('zenWord'), onHush: () => this.hush() });
    this.glance = !run.story.ended && Companion.isHere(state) ? ZEN_SPEECH.glance[run.difficulty] ?? null : null;
    this.hasGuest = Companion.isHere(state);
  }

  hush() {
    this.hushed = true;
    this.state.game.audio.duck(0, ZEN_SPEECH.hush.fade);
  }

  talk(realDt) {
    const { zoomOut } = this.settings;
    if (!this.speech || this.speech.finished || this.time < zoomOut.start) return;
    this.time = zoomOut.start - CONFIG.loop.timeEpsilon;
    this.talkTime += realDt;
    if (this.talkTime >= (this.glance?.time ?? 0)) this.speech.update(realDt);
  }

  get glancing() {
    return this.glance !== null && this.talkTime > 0 && (this.glance.keeps || this.talkTime < this.glance.time);
  }

  bringGuest() {
    if (!this.hasGuest || this.time < ZEN_SPEECH.guestFrom) return;
    const { companion, game } = this.state;
    const { x, y } = ZEN_SPEECH.guest;
    const spot = { x: this.boss.x + x, y: this.boss.y + y };
    if (!companion.puppet) companion.place({ x: spot.x + 30, y: spot.y + 170 });
    const afraid = !game.run.story.violet && !game.run.story.ended;
    companion.puppet = { mood: 'scene', ...spot, ease: 2.4, look: this.boss, face: afraid ? 'wide' : 'open', shake: afraid ? 1 : 0 };
  }

  get playing() {
    return !this.finished;
  }

  get fadingIn() {
    return this.fadeInAge < this.settings.skip.fadeIn;
  }

  get canSkip() {
    return this.playing && this.skipAge === null && this.time >= this.settings.skip.showFrom && this.time < this.settings.zoomOut.start;
  }

  ramp(start, duration) {
    return Easing.clamp01((this.time - start) / duration);
  }

  start(boss, lines = null) {
    const { player } = this.state;
    this.boss = boss;
    this.prepareTalk(lines);
    boss.angle = (this.settings.boss.angle * Math.PI) / 180;
    this.finished = false;
    this.time = 0;
    this.hold = 0;
    this.skipAge = null;
    this.fadeInAge = Infinity;
    this.rift = new DimensionalRift(boss.x, boss.y, this.settings.rift, boss.radius);
    this.shatter = new BossShatter(boss, CONFIG.bossOutro.shatter);
    this.events = this.timeline();
    this.playerHome = { x: player.x, y: player.y };
    player.aimAngle = -Math.PI / 2;
    this.movePlayer();
    this.applyCamera();
  }

  timeline() {
    const { enter, gate, rumbleAt, form, nameCard } = this.settings;
    const { state, boss } = this;
    const steps = Array.from({ length: enter.steps }, (_, index) => ({
      at: enter.walkStart + (index / enter.steps) * enter.walkDuration,
      action: () => state.sound('cinematicStep'),
    }));
    return [
      { at: gate.openStart, action: () => state.sound('portalOpen') },
      { at: enter.emergeStart, action: () => state.sound('portalPass') },
      ...steps,
      {
        at: gate.closeStart + gate.closeDuration,
        always: true,
        action: () => { state.camera.shake(gate.shake); state.sound('portalSeal'); },
      },
      { at: rumbleAt, action: () => state.sound('riftRumble') },
      ...this.rift.events(state),
      {
        at: form.at,
        action: () => {
          this.hold = form.hold;
          state.camera.shake(form.shake);
          state.effects.ring(boss.x, boss.y, CONFIG.dimensionalRift.color, form.ring);
          state.sound('introForm');
        },
      },
      { at: nameCard.start + nameCard.slam.at + nameCard.slam.duration, action: () => state.sound('introName') },
    ].map((event) => ({ ...event, fired: false }));
  }

  movePlayer() {
    const { walkStart, walkDuration } = this.settings.enter;
    const { player, room } = this.state;
    const from = WorldPortal.spot(room).y;
    player.x = this.playerHome.x;
    player.y = from + (this.playerHome.y - from) * Easing.out(this.ramp(walkStart, walkDuration));
  }

  skip() {
    if (this.canSkip) this.skipAge = 0;
  }

  update(realDt) {
    if (this.fadingIn) this.fadeInAge += realDt;
    if (!this.playing) return;
    const held = Math.min(this.hold, realDt);
    this.hold -= held;
    this.time += realDt - held;
    this.talk(realDt);
    this.bringGuest();
    if (this.skipAge !== null) {
      this.skipAge += realDt;
      if (this.skipAge >= this.settings.skip.fadeOut) {
        this.finish(true);
        return;
      }
    }
    if (this.time >= this.settings.duration) {
      this.finish(false);
      return;
    }
    for (const event of this.events) {
      if (event.fired || this.time < event.at) continue;
      event.fired = true;
      event.action();
    }
    this.movePlayer();
    this.rift.time = this.time;
    this.applyCamera();
  }

  finish(skipped) {
    const { player, camera, room } = this.state;
    this.finished = true;
    if (this.hushed) this.state.game.audio.duck(1, ZEN_SPEECH.hush.back);
    if (this.hasGuest) this.state.companion.puppet = null;
    this.time = this.settings.duration;
    this.events.filter((event) => event.always && !event.fired).forEach((event) => event.action());
    player.x = this.playerHome.x;
    player.y = this.playerHome.y;
    camera.frame(room.width / 2, room.height / 2, 1);
    this.fadeInAge = skipped ? 0 : Infinity;
    this.state.startBattle();
  }

  focusOn(point, zoom) {
    const { camera, room } = this.state;
    const halfWidth = camera.viewWidth / (2 * zoom);
    const halfHeight = camera.viewHeight / (2 * zoom);
    return {
      x: Math.min(Math.max(point.x, halfWidth), room.width - halfWidth),
      y: Math.min(Math.max(point.y, halfHeight), room.height - halfHeight),
      zoom,
    };
  }

  framing() {
    const { enter, pan, push, zoomOut } = this.settings;
    const { width, height } = this.state.room;
    const between = (from, to, amount) => ({
      x: from.x + (to.x - from.x) * amount,
      y: from.y + (to.y - from.y) * amount,
      zoom: from.zoom + (to.zoom - from.zoom) * amount,
    });
    const entry = { x: width / 2, y: enter.cameraY, zoom: enter.zoom };
    if (this.time < pan.end) return between(entry, this.focusOn(this.boss, pan.zoom), Easing.inOut(this.ramp(pan.start, pan.end - pan.start)));
    const close = this.focusOn(this.boss, pan.zoom + (push.zoom - pan.zoom) * Easing.out(this.ramp(push.start, push.duration)));
    return between(close, { x: width / 2, y: height / 2, zoom: 1 }, Easing.inOut(this.ramp(zoomOut.start, zoomOut.duration)));
  }

  applyCamera() {
    const { x, y, zoom } = this.framing();
    this.state.camera.frame(x, y, zoom);
  }

  hudAlpha() {
    if (!this.playing) return 1;
    const { hud } = this.settings;
    return this.ramp(hud.fadeInStart, hud.fadeIn);
  }

  get gateTheme() {
    return 'arrive';
  }

  gateOpening() {
    if (!this.playing) return 0;
    const { openStart, openDuration, closeStart, closeDuration } = this.settings.gate;
    return Easing.outBack(this.ramp(openStart, openDuration), CONFIG.worldPortal.overshoot) * (1 - Easing.in(this.ramp(closeStart, closeDuration)));
  }

  sealOpacity() {
    if (!this.playing) return 1;
    const { closeStart, closeDuration, sealFade } = this.settings.gate;
    return this.ramp(closeStart + closeDuration, sealFade);
  }

  presence() {
    const { emergeStart, emergeDuration } = this.settings.enter;
    return this.playing ? Easing.out(this.ramp(emergeStart, emergeDuration)) : 1;
  }

  dimAmount() {
    const { dim } = this.settings;
    return this.ramp(dim.start, dim.fadeIn) * (1 - this.ramp(dim.fadeOutStart, dim.fadeOut));
  }

  renderWorld(ctx) {
    const { form } = this.settings;
    CinematicOverlay.renderDim(ctx, this.settings.dim, this.dimAmount(), this.state.room);
    this.rift.render(ctx);
    if (this.time < form.at) this.renderEmergence(ctx);
    else {
      this.renderBody(ctx, this.bodyScale(), 1 - this.ramp(form.healStart, form.healDuration), 0);
      this.renderFace(ctx);
    }
    this.rift.renderBolts(ctx);
  }

  bodyScale() {
    const { start, duration, from, hold, leapAt, leapDuration, overshoot } = this.settings.emerge;
    const near = from + (hold - from) * Easing.inOut(this.ramp(start, duration));
    return near + (1 - hold) * Easing.outBack(this.ramp(leapAt, leapDuration), overshoot);
  }

  renderBody(ctx, scale, energy, shade) {
    const { boss } = this;
    ctx.save();
    ctx.translate(boss.x, boss.y);
    ctx.scale(scale, scale);
    ctx.translate(-boss.x, -boss.y);
    this.shatter.renderBody(ctx, energy, this.time);
    this.shatter.renderShade(ctx, this.settings.emerge.shade, shade);
    ctx.restore();
  }

  renderEmergence(ctx) {
    const { start, leapAt, duration } = this.settings.emerge;
    const { boss, time } = this;
    if (time < start) return;
    const scale = this.bodyScale();
    ctx.save();
    if (time < leapAt) this.rift.clip(ctx);
    ctx.save();
    ctx.globalAlpha = this.ramp(start, duration);
    this.renderBody(ctx, scale, 0, 1 - this.ramp(leapAt, this.settings.form.at - leapAt));
    ctx.restore();
    FaceRenderer.render(ctx, 'lurking', boss.x, boss.y, boss.radius * scale * CONFIG.enemyView.face.combatScale, { time, age: time - start, look: boss.tier.face });
    ctx.restore();
  }

  renderFace(ctx) {
    const { boss, time, glancing } = this;
    const { faceAt } = this.settings.boss;
    const { x = 0, y = 0 } = (glancing && this.glance.look) || {};
    const face = glancing ? this.glance.face : boss.expression.id;
    FaceRenderer.render(ctx, time < faceAt ? 'lurking' : face, boss.x, boss.y, boss.radius * CONFIG.enemyView.face.combatScale, { time: time + this.talkTime, gaze: { x: x * boss.radius * 0.2, y: y * boss.radius * 0.2 }, age: time < faceAt ? Infinity : time - faceAt, look: boss.tier.face });
  }

  renderScreen(ctx) {
    const { bars, dim, enter, form, skip } = this.settings;
    if (this.playing) {
      CinematicOverlay.renderVignette(ctx, dim, this.dimAmount());
      CinematicOverlay.renderFill(ctx, CONFIG.dimensionalRift.flash.color, this.time < form.at ? this.rift.flash() : 0);
      CinematicOverlay.renderBars(ctx, bars, 1 - Easing.out(this.ramp(bars.retractStart, bars.retract)));
      this.nameCard.render(ctx, this.time);
      this.speech?.render(ctx, CONFIG.canvas.width / 2, ZEN_SPEECH.screen.y, ZEN_SPEECH.screen.size);
      if (this.canSkip) CinematicOverlay.renderSkipHint(ctx, skip, bars.height);
      if (this.time >= form.at) CinematicOverlay.renderFill(ctx, form.flash.color, Comfort.flash(form.flash.opacity) * (1 - this.ramp(form.at, form.flash.duration)));
      CinematicOverlay.renderFill(ctx, skip.fadeColor, 1 - this.ramp(0, enter.fadeIn));
    }
    this.renderBlack(ctx);
  }

  renderBlack(ctx) {
    const { skip } = this.settings;
    let alpha = 0;
    if (this.playing && this.skipAge !== null) alpha = Easing.clamp01(this.skipAge / skip.fadeOut);
    else if (this.fadingIn) alpha = 1 - Easing.clamp01(this.fadeInAge / skip.fadeIn);
    CinematicOverlay.renderFill(ctx, skip.fadeColor, alpha);
  }
}
