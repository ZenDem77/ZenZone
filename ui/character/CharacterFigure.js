import { CONFIG } from '../../data/config.js';
import { ClassSystem } from '../../systems/ClassSystem.js';

export class CharacterFigure {
  constructor() {
    this.puppet = null;
    this.time = 0;
    this.hoveredCharacter = false;
    this.celebratedAt = -Infinity;
  }

  get portrait() {
    return CONFIG.characterScreen.portrait;
  }

  get text() {
    return CONFIG.characterScreen.text;
  }

  get font() {
    return CONFIG.characterScreen.font;
  }

  get scale() {
    const { scale, lookScale, longLooks } = this.portrait;
    return this.puppet.look ? longLooks[this.puppet.classDef.id] ?? lookScale : scale;
  }

  get restAngle() {
    return this.portrait.restAngle[this.puppet.classDef.id] ?? 0;
  }

  reset(player) {
    if (!this.puppet || this.puppet.classDef !== player.classDef) this.puppet = new player.constructor(player.classDef, 0, 0);
    this.puppet.aimAngle = this.restAngle;
    this.sync(player);
  }

  sync(player, previewId = null) {
    const lookId = previewId ?? player.path.at(-1) ?? null;
    if (this.lookId !== lookId || this.dressed !== this.puppet) {
      this.lookId = lookId;
      this.dressed = this.puppet;
      this.puppet.setLook(lookId);
    }
    this.puppet.level = player.level;
    this.puppet.modifiers = player.modifiers;
  }

  shownName(player) {
    if (this.lookId === (player.path.at(-1) ?? null)) return player.className;
    const stage = player.classDef.paths.flatMap(ClassSystem.branchStages).find(({ id }) => id === this.lookId);
    return stage ? `${stage.name} (preview)` : player.className;
  }

  bodyRadius() {
    return this.puppet.radius * this.scale;
  }

  advance(realDt, input, { player, previewId = null }, center, inside) {
    if (this.puppet?.classDef !== player.classDef) this.reset(player);
    this.time += realDt;
    this.sync(player, previewId);
    const { mouse } = input;
    this.puppet.aimAngle = inside ? Math.atan2(mouse.y - center.y, mouse.x - center.x) : this.restAngle;
    this.hoveredCharacter = Math.hypot(mouse.x - center.x, mouse.y - center.y) <= this.bodyRadius() * this.portrait.clickRadius;
    if (this.hoveredCharacter && input.wasPressed('Mouse0')) this.swing();
    this.puppet.updatePreview(this.time);
  }

  swing() {
    this.puppet.previewAttack(this.time);
  }

  celebrate() {
    this.celebratedAt = this.time;
  }

  celebration() {
    const { portrait } = CONFIG.characterScreen.levelUp;
    const age = this.time - this.celebratedAt;
    const pop = age < portrait.duration ? 1 + (portrait.pop - 1) * Math.sin(Math.PI * (age / portrait.duration)) : 1;
    const glow = age < portrait.duration + portrait.glowFade ? Math.min(1, 1 - (age - portrait.duration) / portrait.glowFade) : 0;
    return { pop, glow };
  }

  breath() {
    const { amount, frequency } = this.portrait.breath;
    return 1 + amount * (0.5 - 0.5 * Math.cos(Math.PI * 2 * frequency * this.time));
  }

  renderGlow(ctx, center, strength) {
    const { portrait } = CONFIG.characterScreen.levelUp;
    const radius = this.bodyRadius() * portrait.glowRadius;
    const gradient = ctx.createRadialGradient(center.x, center.y, this.bodyRadius() * 0.5, center.x, center.y, radius);
    gradient.addColorStop(0, portrait.glowColor);
    gradient.addColorStop(1, 'rgba(93, 255, 138, 0)');
    ctx.save();
    ctx.globalAlpha *= portrait.glowOpacity * strength;
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(center.x, center.y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  renderBody(ctx, center) {
    const { pop, glow } = this.celebration();
    if (glow > 0) this.renderGlow(ctx, center, glow);
    const scale = this.scale * this.breath() * pop;
    ctx.save();
    ctx.translate(center.x, center.y);
    ctx.scale(scale, scale);
    this.puppet.render(ctx, this.time);
    ctx.restore();
  }

  label(ctx, value, x, y, { size = this.text.body, bold = false, color = this.text.color, align = 'center', halo = null } = {}) {
    ctx.font = `${bold ? 'bold ' : ''}${size}px ${this.font}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    if (halo) {
      ctx.strokeStyle = halo.color;
      ctx.lineWidth = halo.width;
      ctx.lineJoin = 'round';
      ctx.strokeText(value, x, y);
    }
    ctx.fillText(value, x, y);
  }
}
