import { CONFIG } from '../../data/config.js';
import { ClassSystem } from '../../systems/ClassSystem.js';
import { StatSystem } from '../../systems/StatSystem.js';
import { TITLE_LIMIT, TITLE_PAGE, TITLE_TEXT, TITLES } from '../../data/titles.js';
import { TitleEffect } from '../../systems/TitleEffect.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { GlyphRenderer } from '../GlyphRenderer.js';
import { TextFit } from '../TextFit.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { PhoneSizes } from '../../systems/PhoneSizes.js';
import { TouchTargets } from '../../systems/TouchTargets.js';

export class CharacterPortrait {
  constructor() {
    this.showsTitles = true;
    this.puppet = null;
    this.time = 0;
    this.hoveredCharacter = false;
    this.hoveredSlot = null;
    this.celebratedAt = -Infinity;
    this.tufts = this.buildTufts();
  }

  get settings() {
    return CONFIG.characterScreen.portrait;
  }

  get text() {
    return CONFIG.characterScreen.text;
  }

  get font() {
    return CONFIG.characterScreen.font;
  }

  buildTufts() {
    const { grass } = this.settings;
    const random = new SeededRandom(CONFIG.characterScreen.book.bookSeed + 11);
    return Array.from({ length: grass.tufts }, () => ({
      x: random.range(-0.42, 0.42) * grass.width,
      y: random.range(-0.15, 0.2) * grass.height,
      height: random.range(grass.tuftHeight.min, grass.tuftHeight.max),
      lean: random.range(-0.4, 0.4),
    }));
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

  get restAngle() {
    return this.settings.restAngle[this.puppet.classDef.id] ?? 0;
  }

  center(page) {
    return { x: page.x + page.width / 2, y: page.y + this.settings.centerY };
  }

  get scale() {
    const { scale, lookScale, longLooks } = this.settings;
    return this.puppet.look ? longLooks[this.puppet.classDef.id] ?? lookScale : scale;
  }

  bodyRadius() {
    return this.puppet.radius * this.scale;
  }

  slotCenter(page, index) {
    const { slots } = this.settings;
    const span = (TITLE_LIMIT - 1) * (slots.radius * 2 + slots.gap);
    return { x: page.x + page.width / 2 - span / 2 + index * (slots.radius * 2 + slots.gap), y: page.y + slots.top };
  }

  update(realDt, input, page, { player, previewId = null }) {
    if (this.puppet?.classDef !== player.classDef) this.reset(player);
    this.time += realDt;
    this.sync(player, previewId);
    const { mouse } = input;
    const center = this.center(page);
    const inside = mouse.x >= page.x && mouse.x <= page.x + page.width && mouse.y >= page.y && mouse.y <= page.y + page.height;
    this.puppet.aimAngle = inside ? Math.atan2(mouse.y - center.y, mouse.x - center.x) : this.restAngle;
    this.hoveredCharacter = Math.hypot(mouse.x - center.x, mouse.y - center.y) <= this.bodyRadius() * this.settings.clickRadius;
    this.hoveredSlot = Array.from({ length: this.showsTitles ? TITLE_LIMIT : 0 }).findIndex((_, index) => {
      const slot = this.slotCenter(page, index);
      return Math.hypot(mouse.x - slot.x, mouse.y - slot.y) <= this.settings.slots.radius;
    });
    if (this.hoveredSlot === -1) this.hoveredSlot = null;
    if (this.hoveredCharacter && input.wasPressed('Mouse0')) this.puppet.previewAttack(this.time);
    this.puppet.updatePreview(this.time);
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

  get hoveredTab() {
    return this.hoveredSlot === null ? null : 'titles';
  }

  isHovering() {
    return this.hoveredCharacter || this.hoveredTab !== null;
  }

  breath() {
    const { amount, frequency } = this.settings.breath;
    return 1 + amount * (0.5 - 0.5 * Math.cos(Math.PI * 2 * frequency * this.time));
  }

  render(ctx, page, { player, state }) {
    if (this.puppet?.classDef !== player.classDef) this.reset(player);
    const center = this.center(page);
    this.renderGrass(ctx, center);
    const celebration = this.celebration();
    if (celebration.glow > 0) this.renderGlow(ctx, center, celebration.glow);
    ctx.save();
    ctx.beginPath();
    ctx.rect(page.x, page.y, page.width, page.height);
    ctx.clip();
    ctx.translate(center.x, center.y);
    const scale = this.scale * this.breath() * celebration.pop;
    ctx.scale(scale, scale);
    this.puppet.render(ctx, this.time);
    ctx.restore();
    this.renderInfo(ctx, page, player);
    if (this.showsTitles) this.renderSlots(ctx, page, state);
  }

  renderOverlay(ctx, mouse, { state }, room = { x: 0, width: CONFIG.canvas.width }) {
    if (this.hoveredSlot === null) return;
    this.renderTooltip(ctx, this.titleTooltip(state), mouse, room.x + room.width);
  }

  titleTooltip({ game }) {
    const worn = game.run.titles.worn[this.hoveredSlot];
    const entry = worn ? TITLES[worn].effect : TITLE_TEXT.slot;
    return TutorialText.pick(entry, game.tutorialProgress.simpleMode, { ...TutorialText.values(), ...(worn ? TitleEffect.values(worn) : {}) });
  }

  renderGrass(ctx, center) {
    const { grass } = this.settings;
    const y = center.y + this.bodyRadius() * grass.offset;
    ctx.save();
    ctx.globalAlpha *= grass.opacity;
    ctx.fillStyle = grass.color;
    ctx.beginPath();
    ctx.ellipse(center.x, y, grass.width / 2, grass.height / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha /= grass.opacity;
    ctx.strokeStyle = grass.ink;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const tuft of this.tufts) {
      const baseX = center.x + tuft.x;
      const baseY = y + tuft.y;
      for (const spread of [-0.35, 0, 0.35]) {
        ctx.moveTo(baseX, baseY);
        ctx.lineTo(baseX + (tuft.lean + spread) * tuft.height, baseY - tuft.height * (1 - Math.abs(spread) * 0.4));
      }
    }
    ctx.stroke();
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

  renderInfo(ctx, page, player) {
    const { info } = this.settings;
    const x = page.x + page.width / 2;
    let y = page.y + info.top;
    const difficulty = CONFIG.difficulty.levels[player.difficulty - 1]?.name ?? '';
    this.label(ctx, this.shownName(player), x, y, { size: info.nameSize, bold: true, halo: info.halo });
    y += info.lineGap;
    this.label(ctx, `Lv ${player.level} / ${player.levelCap}`, x, y, { bold: true, color: this.text.accent, halo: info.halo });
    y += info.lineGap;
    this.label(ctx, difficulty, x, y, { color: this.text.muted, halo: info.halo });
    y += info.lineGap * 0.6;
    const bar = info.hpBar;
    const left = x - bar.width / 2;
    ctx.save();
    ctx.fillStyle = bar.back;
    ctx.beginPath();
    ctx.roundRect(left, y, bar.width, bar.height, bar.height / 2);
    ctx.fill();
    const fraction = Math.max(0, Math.min(1, player.hp / player.maxHp));
    if (fraction > 0) {
      ctx.fillStyle = bar.fill;
      ctx.beginPath();
      ctx.roundRect(left, y, Math.max(bar.height, bar.width * fraction), bar.height, bar.height / 2);
      ctx.fill();
    }
    ctx.strokeStyle = this.text.color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(left, y, bar.width, bar.height, bar.height / 2);
    ctx.stroke();
    ctx.restore();
    this.label(ctx, StatSystem.hpText(player), x, y + bar.height + 18, { size: this.text.small, color: this.text.muted });
  }

  renderSlots(ctx, page, { game }) {
    const { slots } = this.settings;
    const worn = game.run?.titles.worn ?? [];
    const { simpleMode } = game.tutorialProgress;
    Array.from({ length: TITLE_LIMIT }, (_, index) => worn[index]).forEach((title, index) => {
      const { x, y } = this.slotCenter(page, index);
      TouchTargets.circle(x, y, slots.radius);
      ctx.save();
      ctx.strokeStyle = this.text.color;
      ctx.lineWidth = slots.lineWidth;
      if (!title) ctx.setLineDash(slots.dash);
      ctx.globalAlpha *= this.hoveredSlot === index ? 1 : 0.7;
      ctx.beginPath();
      ctx.arc(x, y, slots.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      if (!title) {
        this.label(ctx, TutorialText.pick(TITLE_TEXT.none, simpleMode), x, y + slots.radius + slots.labelGap, { size: this.text.small, color: this.text.muted });
        return;
      }
      ctx.save();
      ctx.translate(x, y);
      GlyphRenderer.draw(ctx, TITLES[title].glyph, slots.radius * TITLE_PAGE.slotGlyph, { color: this.text.accent, lineWidth: slots.lineWidth });
      ctx.restore();
      ctx.fillStyle = this.text.accent;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      TextFit.fillLine(ctx, TutorialText.pick(TITLES[title].name, simpleMode), x, y + slots.radius + slots.labelGap, TITLE_PAGE.slotLabel, this.text.small, { bold: true, family: this.font });
    });
  }

  renderTooltip(ctx, value, mouse, right) {
    const { tooltip } = CONFIG.characterScreen;
    ctx.save();
    ctx.font = `${this.text.small}px ${this.font}`;
    const width = ctx.measureText(value).width + 20;
    const x = Math.min(mouse.x + 14, right - width - 14);
    const y = mouse.y + 14 - (PhoneSizes.on ? 80 : 0);
    ctx.fillStyle = tooltip.background;
    ctx.strokeStyle = tooltip.outline;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, width, 26, 5);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    this.label(ctx, value, x + 10, y + 17, { size: this.text.small, align: 'left' });
  }
}
