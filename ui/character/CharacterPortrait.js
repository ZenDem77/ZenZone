import { CONFIG } from '../../data/config.js';
import { StatSystem } from '../../systems/StatSystem.js';
import { TITLE_LIMIT, TITLE_PAGE, TITLE_TEXT, TITLES } from '../../data/titles.js';
import { TitleEffect } from '../../systems/TitleEffect.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { GlyphRenderer } from '../GlyphRenderer.js';
import { TextFit } from '../TextFit.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { PhoneSizes } from '../../systems/PhoneSizes.js';
import { TouchTargets } from '../../systems/TouchTargets.js';
import { CharacterFigure } from './CharacterFigure.js';

export class CharacterPortrait extends CharacterFigure {
  constructor() {
    super();
    this.showsTitles = true;
    this.hoveredSlot = null;
    this.tufts = this.buildTufts();
  }

  get settings() {
    return CONFIG.characterScreen.portrait;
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

  center(page) {
    return { x: page.x + page.width / 2, y: page.y + this.settings.centerY };
  }

  slotCenter(page, index) {
    const { slots } = this.settings;
    const span = (TITLE_LIMIT - 1) * (slots.radius * 2 + slots.gap);
    return { x: page.x + page.width / 2 - span / 2 + index * (slots.radius * 2 + slots.gap), y: page.y + slots.top };
  }

  update(realDt, input, page, context) {
    const { mouse } = input;
    this.advance(realDt, input, context, this.center(page), TouchTargets.holding(page, mouse));
    this.hoveredSlot = Array.from({ length: this.showsTitles ? TITLE_LIMIT : 0 }).findIndex((_, index) => {
      const slot = this.slotCenter(page, index);
      return Math.hypot(mouse.x - slot.x, mouse.y - slot.y) <= this.settings.slots.radius;
    });
    if (this.hoveredSlot === -1) this.hoveredSlot = null;
  }

  get hoveredTab() {
    return this.hoveredSlot === null ? null : 'titles';
  }

  isHovering() {
    return this.hoveredCharacter || this.hoveredTab !== null;
  }

  render(ctx, page, { player, state }) {
    if (this.puppet?.classDef !== player.classDef) this.reset(player);
    const center = this.center(page);
    this.renderGrass(ctx, center);
    ctx.save();
    ctx.beginPath();
    ctx.rect(page.x, page.y, page.width, page.height);
    ctx.clip();
    this.renderBody(ctx, center);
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
