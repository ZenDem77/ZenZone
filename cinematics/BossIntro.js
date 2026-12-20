import { CONFIG } from '../data/config.js';
import { StarPortal } from '../effects/StarPortal.js';

const toRadians = (degrees) => (degrees * Math.PI) / 180;
const clamp01 = (value) => Math.min(1, Math.max(0, value));
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeOut = (t) => 1 - (1 - t) ** 3;

export class BossIntro {
  constructor(state) {
    this.state = state;
    this.settings = CONFIG.bossIntro;
    this.finished = true;
    this.time = this.settings.duration;
    this.skipAge = null;
    this.fadeInAge = Infinity;
    this.fired = new Set();
    this.portal = null;
    this.boss = null;
  }

  get playing() {
    return !this.finished;
  }

  get fadingIn() {
    return this.fadeInAge < this.settings.skip.fadeIn;
  }

  get canSkip() {
    return this.playing && this.skipAge === null && this.time >= this.settings.skip.showFrom;
  }

  ramp(start, duration) {
    return clamp01((this.time - start) / duration);
  }

  start(boss) {
    this.boss = boss;
    this.baseRadius = boss.radius;
    this.finished = false;
    this.time = 0;
    this.skipAge = null;
    this.fadeInAge = Infinity;
    this.fired.clear();
    this.portal = new StarPortal(boss.x, boss.y, this.settings.portal);
    this.state.camera.shake(this.settings.lock.shake);
    this.applyCamera();
  }

  skip() {
    if (this.canSkip) this.skipAge = 0;
  }

  update(realDt) {
    if (this.fadingIn) this.fadeInAge += realDt;
    if (!this.playing) return;
    this.time += realDt;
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
    this.fireEvents();
    this.applyCamera();
    this.updatePortal();
  }

  finish(skipped) {
    const { width, height } = this.state.room;
    this.finished = true;
    this.time = this.settings.duration;
    this.boss.radius = this.baseRadius;
    this.boss.angle = toRadians(this.settings.boss.rotationTo);
    this.state.camera.frame(width / 2, height / 2, 1);
    this.fadeInAge = skipped ? 0 : Infinity;
    this.state.startBattle();
  }

  fireEvents() {
    const { portal, close } = this.settings;
    const events = [
      ['portalOpen', portal.openStart, () => this.state.camera.shake(portal.shake)],
      ['portalClose', portal.closeStart, () => {
        this.state.camera.shake(close.shake);
        this.state.effects.ring(this.boss.x, this.boss.y, portal.color, close.ring);
      }],
    ];
    for (const [name, at, action] of events) {
      if (this.time < at || this.fired.has(name)) continue;
      this.fired.add(name);
      action();
    }
  }

  framing() {
    const { pan, zoomOut } = this.settings;
    const { width, height } = this.state.room;
    const home = { x: width / 2, y: height / 2 };
    const focus = { x: this.boss.x, y: this.boss.y };
    const between = (from, to, amount) => ({ x: from.x + (to.x - from.x) * amount, y: from.y + (to.y - from.y) * amount });
    if (this.time < pan.start) return { center: home, zoom: 1 };
    if (this.time < pan.end) {
      const amount = easeInOut(this.ramp(pan.start, pan.end - pan.start));
      return { center: between(home, focus, amount), zoom: 1 + (pan.zoom - 1) * amount };
    }
    if (this.time < zoomOut.start) return { center: focus, zoom: pan.zoom };
    const amount = easeOut(this.ramp(zoomOut.start, zoomOut.duration));
    return { center: between(focus, home, amount), zoom: pan.zoom + (1 - pan.zoom) * amount };
  }

  applyCamera() {
    const { camera, room } = this.state;
    const { center, zoom } = this.framing();
    const halfWidth = camera.viewWidth / (2 * zoom);
    const halfHeight = camera.viewHeight / (2 * zoom);
    const x = Math.min(Math.max(center.x, halfWidth), room.width - halfWidth);
    const y = Math.min(Math.max(center.y, halfHeight), room.height - halfHeight);
    camera.frame(x, y, zoom);
  }

  updatePortal() {
    const settings = this.settings.portal;
    const { portal } = this;
    const emergeStart = this.settings.boss.emergeStart;
    if (this.time < settings.openStart) return;
    const opened = this.time - settings.openStart;
    portal.spiralProgress = opened / settings.particles.duration;
    if (this.time >= settings.closeStart) {
      const closing = this.ramp(settings.closeStart, settings.closeDuration);
      portal.scale = 1 - closing;
      portal.rotation = toRadians(settings.openRotation + settings.closeRotation * closing);
      return;
    }
    portal.rotation = toRadians(settings.openRotation) * clamp01(opened / settings.rotateDuration);
    if (this.time >= emergeStart) {
      const wave = 0.5 - 0.5 * Math.cos(((this.time - emergeStart) / settings.pulsePeriod) * Math.PI * 2);
      portal.scale = settings.pulseMin + (settings.pulseMax - settings.pulseMin) * wave;
      return;
    }
    const t = clamp01(opened / settings.scaleDuration);
    const overshoot = settings.overshoot;
    portal.scale = 1 + (overshoot + 1) * (t - 1) ** 3 + overshoot * (t - 1) ** 2;
  }

  hudAlpha() {
    if (!this.playing) return 1;
    const { hud } = this.settings;
    if (this.time < hud.fadeInStart) return 1 - this.ramp(0, hud.fadeOut);
    return this.ramp(hud.fadeInStart, hud.fadeIn);
  }

  sealProgress() {
    return this.playing ? this.ramp(0, this.settings.lock.sealDuration) : 1;
  }

  dimAmount() {
    const { dim } = this.settings;
    return this.ramp(dim.start, dim.fadeIn) * (1 - this.ramp(dim.fadeOutStart, dim.fadeOut));
  }

  renderWorld(ctx, clock) {
    const { dim } = this.settings;
    const { width, height } = this.state.room;
    const amount = this.dimAmount();
    if (amount > 0) {
      ctx.save();
      ctx.globalAlpha = (1 - dim.brightness) * amount;
      ctx.fillStyle = dim.color;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }
    this.portal.render(ctx);
    this.renderBoss(ctx, clock);
  }

  renderBoss(ctx, clock) {
    const settings = this.settings.boss;
    if (this.time < settings.emergeStart) return;
    const amount = easeOut(this.ramp(settings.emergeStart, settings.emergeDuration));
    const scale = settings.startScale + (1 - settings.startScale) * amount;
    const { boss } = this;
    boss.radius = this.baseRadius * scale;
    boss.angle = toRadians(settings.rotationFrom + (settings.rotationTo - settings.rotationFrom) * amount);
    this.state.views.render(ctx, boss, clock);
    this.renderBossParticles(ctx, boss.radius);
    boss.radius = this.baseRadius;
  }

  renderBossParticles(ctx, radius) {
    const { count, orbitScale, size, spin, wobble, wobbleSpeed, color } = this.settings.boss.particles;
    const age = this.time - this.settings.boss.emergeStart;
    ctx.save();
    ctx.fillStyle = color;
    ctx.globalAlpha = 1 - this.ramp(this.settings.portal.closeStart, this.settings.portal.closeDuration);
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + age * spin * (i % 2 === 0 ? 1 : -1);
      const distance = radius * orbitScale + Math.sin(age * wobbleSpeed + i) * wobble;
      ctx.beginPath();
      ctx.arc(this.boss.x + Math.cos(angle) * distance, this.boss.y + Math.sin(angle) * distance, size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  renderScreen(ctx) {
    if (this.playing) {
      this.renderVignette(ctx);
      this.renderBars(ctx);
      this.renderNameCard(ctx);
      this.renderSkipHint(ctx);
      this.renderCloseFlash(ctx);
    }
    this.renderBlack(ctx);
  }

  renderVignette(ctx) {
    const { dim } = this.settings;
    const amount = this.dimAmount();
    if (amount <= 0) return;
    const { width, height } = CONFIG.canvas;
    const outer = Math.hypot(width, height) / 2;
    const gradient = ctx.createRadialGradient(width / 2, height / 2, outer * dim.vignetteInner, width / 2, height / 2, outer);
    gradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
    gradient.addColorStop(1, dim.color);
    ctx.save();
    ctx.globalAlpha = dim.vignetteOpacity * amount;
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  renderBars(ctx) {
    const { bars } = this.settings;
    const amount = easeOut(this.ramp(0, bars.slideIn)) * (1 - easeOut(this.ramp(bars.retractStart, bars.retract)));
    if (amount <= 0) return;
    const { width, height } = CONFIG.canvas;
    const size = bars.height * amount;
    ctx.fillStyle = bars.color;
    ctx.fillRect(0, 0, width, size);
    ctx.fillRect(0, height - size, width, size);
  }

  renderNameCard(ctx) {
    const card = this.settings.nameCard;
    const alpha = this.ramp(card.start, card.fadeIn) * (1 - this.ramp(card.fadeOutStart, card.fadeOut));
    if (alpha <= 0) return;
    const { theme, canvas } = CONFIG;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = card.color;
    ctx.textBaseline = 'middle';
    ctx.font = `bold ${card.titleSize}px ${theme.font}`;
    ctx.textAlign = 'left';
    const letters = [...card.title];
    const widths = letters.map((letter) => ctx.measureText(letter).width);
    const total = widths.reduce((sum, value) => sum + value, 0) + card.letterSpacing * (letters.length - 1);
    let x = canvas.width / 2 - total / 2;
    letters.forEach((letter, i) => {
      ctx.fillText(letter, x, card.y);
      x += widths[i] + card.letterSpacing;
    });
    ctx.globalAlpha = alpha * card.subtitleOpacity;
    ctx.font = `bold ${card.subtitleSize}px ${theme.font}`;
    ctx.textAlign = 'center';
    ctx.fillText(card.subtitle, canvas.width / 2, card.y + card.gap);
    ctx.restore();
  }

  renderSkipHint(ctx) {
    const { skip, bars } = this.settings;
    if (!this.canSkip) return;
    const { theme, canvas } = CONFIG;
    ctx.save();
    ctx.globalAlpha = skip.opacity;
    ctx.fillStyle = skip.color;
    ctx.font = `${skip.size}px ${theme.font}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(skip.text, canvas.width - skip.margin, canvas.height - bars.height / 2);
    ctx.restore();
  }

  renderCloseFlash(ctx) {
    const { flash } = this.settings.close;
    const age = this.time - this.settings.portal.closeStart;
    if (age < 0 || age >= flash.duration) return;
    ctx.save();
    ctx.globalAlpha = flash.opacity * (1 - age / flash.duration);
    ctx.fillStyle = flash.color;
    ctx.fillRect(0, 0, CONFIG.canvas.width, CONFIG.canvas.height);
    ctx.restore();
  }

  renderBlack(ctx) {
    const { skip } = this.settings;
    let alpha = 0;
    if (this.playing && this.skipAge !== null) alpha = clamp01(this.skipAge / skip.fadeOut);
    else if (this.fadingIn) alpha = 1 - clamp01(this.fadeInAge / skip.fadeIn);
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = skip.fadeColor;
    ctx.fillRect(0, 0, CONFIG.canvas.width, CONFIG.canvas.height);
    ctx.restore();
  }
}
