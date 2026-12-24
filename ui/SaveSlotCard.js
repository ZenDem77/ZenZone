import { CONFIG } from '../data/config.js';
import { getClass } from '../data/classes.js';
import { SAVE_TEXT } from '../data/menuText.js';
import { ClassLook } from '../render/ClassLook.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { Run } from '../world/Run.js';
import { COMPANION_VIEW } from '../data/companion.js';
import { KEEPSAKE_IDS } from '../data/keepsakes.js';
import { CompanionRenderer } from '../render/CompanionRenderer.js';
import { KeepsakeRenderer } from '../render/KeepsakeRenderer.js';
import { CompanionLog } from '../world/CompanionLog.js';
import { SaveLabel } from './saves/SaveLabel.js';
import { SealRenderer } from './saves/SealRenderer.js';
import { TextFit } from './TextFit.js';
import { ThemePanel } from './ThemePanel.js';
import { UiSounds } from './UiSounds.js';

export class SaveSlotCard {
  constructor(slot, x, y, width, height) {
    Object.assign(this, { slot, x, y, width, height });
    this.data = null;
    this.warned = false;
    this.hover = 0;
    this.time = 0;
  }

  get settings() {
    return CONFIG.menus.slotCard;
  }

  contains(point) {
    return point.x >= this.x && point.x <= this.x + this.width && point.y >= this.y && point.y <= this.y + this.height;
  }

  isClicked(input) {
    return input.wasPressed('Mouse0') !== null && this.contains(input.mouse);
  }

  update(realDt, mouse) {
    const step = realDt / this.settings.hoverTime;
    this.time += realDt;
    this.hover = Math.max(0, Math.min(1, this.hover + (this.contains(mouse) ? step : -step)));
  }

  render(ctx, mouse, { simple, now }) {
    const { theme } = CONFIG;
    const { seeds, lift } = this.settings;
    if (this.contains(mouse)) UiSounds.hover(`slot-${this.slot}`);
    ctx.save();
    ctx.translate(this.x, this.y - lift * this.hover);
    ctx.save();
    if (!this.data) ctx.globalAlpha *= this.settings.disabledOpacity + (1 - this.settings.disabledOpacity) * this.hover;
    ThemePanel.parchment(ctx, 0, 0, this.width, this.height, seeds[(this.slot - 1) % seeds.length]);
    ctx.restore();
    this.renderEdge(ctx);
    ctx.textBaseline = 'middle';
    if (this.data) this.renderSave(ctx, simple, now);
    else this.renderEmpty(ctx, simple);
    if (this.warned) {
      ctx.textAlign = 'center';
      ctx.fillStyle = theme.danger;
      TextFit.fillLine(ctx, TutorialText.pick(SAVE_TEXT.overwrite, simple), this.width / 2, this.settings.notice.y, this.width - this.settings.padding * 2, this.settings.notice.size, { bold: true });
    }
    ctx.restore();
  }

  renderEdge(ctx) {
    if (this.hover <= 0) return;
    ctx.save();
    ctx.globalAlpha *= this.hover;
    ctx.strokeStyle = CONFIG.theme.accent;
    ctx.lineWidth = 2;
    ctx.strokeRect(9, 9, this.width - 18, this.height - 18);
    ctx.restore();
  }

  renderEmpty(ctx, simple) {
    const { theme } = CONFIG;
    const { empty } = this.settings;
    const centerX = this.width / 2;
    ctx.save();
    ctx.strokeStyle = theme.textMuted;
    ctx.lineWidth = empty.width;
    ctx.lineCap = 'round';
    ctx.save();
    ctx.translate(centerX, empty.y);
    ctx.rotate(this.time * this.hover * 0.8);
    ctx.setLineDash(empty.dash);
    ctx.beginPath();
    ctx.arc(0, 0, empty.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(centerX - empty.plus, empty.y);
    ctx.lineTo(centerX + empty.plus, empty.y);
    ctx.moveTo(centerX, empty.y - empty.plus);
    ctx.lineTo(centerX, empty.y + empty.plus);
    ctx.stroke();
    ctx.restore();
    ctx.textAlign = 'center';
    ctx.fillStyle = theme.text;
    ctx.font = `bold ${empty.titleSize}px ${theme.font}`;
    ctx.fillText(TutorialText.pick(SAVE_TEXT.empty, simple), centerX, empty.titleY);
    ctx.fillStyle = theme.textMuted;
    ctx.font = `italic ${empty.hintSize}px ${theme.font}`;
    ctx.fillText(TutorialText.pick(SAVE_TEXT.begin, simple), centerX, empty.hintY);
    this.renderSlot(ctx, simple);
  }

  renderSlot(ctx, simple) {
    ctx.textAlign = 'right';
    ctx.fillStyle = CONFIG.theme.textMuted;
    ctx.font = `${this.settings.slot.size}px ${CONFIG.theme.font}`;
    ctx.fillText(TutorialText.pick(SAVE_TEXT.slot, simple, { slot: this.slot }), this.width - this.settings.padding, this.height - this.settings.padding);
  }

  renderSave(ctx, simple, now) {
    const { theme } = CONFIG;
    const { textX, padding, name, build, detail, seals, time, art } = this.settings;
    const { data } = this;
    const textWidth = this.width - textX - padding;
    this.renderArt(ctx, art);
    ctx.textAlign = 'left';
    ctx.fillStyle = theme.text;
    TextFit.fillLine(ctx, SaveLabel.name(this.slot, data.name, simple), padding, name.y, this.width - padding * 2, name.size, { bold: true });
    ctx.fillStyle = theme.accent;
    TextFit.fillLine(ctx, SaveLabel.build(data), textX, build.y, textWidth, build.size, { bold: true });
    ctx.fillStyle = theme.textMuted;
    [Run.difficultyName(data.difficulty), SaveLabel.place(data, simple), Run.formatTime(data.playtime)].forEach((line, index) => {
      TextFit.fillLine(ctx, line, textX, detail.rows[index], textWidth, detail.size);
    });
    this.renderKeepsakes(ctx);
    if (this.warned) return;
    CONFIG.difficulty.levels.forEach((_, index) => {
      SealRenderer.render(ctx, padding + seals.radius + index * (seals.radius * 2 + seals.gap), seals.y, seals.radius, index, (data.bossesDefeated ?? []).includes(index + 1));
    });
    if (data.story?.ended === true) SealRenderer.snow(ctx, padding + seals.radius + CONFIG.difficulty.levels.length * (seals.radius * 2 + seals.gap), seals.y, seals.radius);
    ctx.textAlign = 'right';
    ctx.fillStyle = theme.textMuted;
    ctx.font = `italic ${time.size}px ${theme.font}`;
    ctx.fillText(SaveLabel.ago(data.savedAt, now, simple), this.width - padding, seals.y);
    this.renderSlot(ctx, simple);
  }

  renderKeepsakes(ctx) {
    const { keepsakes } = this.data;
    if (!Array.isArray(keepsakes) || keepsakes.length === 0) return;
    const { y, radius, gap } = COMPANION_VIEW.icons;
    KEEPSAKE_IDS.forEach((id, index) => KeepsakeRenderer.icon(ctx, id, this.settings.textX + radius + index * gap, y, radius, keepsakes.includes(id)));
  }

  renderCompanion(ctx, x, y) {
    const { card } = COMPANION_VIEW;
    const { companion } = this.data;
    if (!companion?.found) return;
    CompanionRenderer.render(ctx, { x: x + card.x, y: y + card.y + Math.sin(this.time * 2) * 2, time: this.time, scale: card.scale, form: CompanionRenderer.form({ companion: new CompanionLog(companion) }) });
  }

  renderArt(ctx, { x, y, radius, grass, grassDrop }) {
    const { portrait } = CONFIG.characterScreen;
    ctx.save();
    ctx.globalAlpha *= portrait.grass.opacity;
    ctx.fillStyle = portrait.grass.color;
    ctx.beginPath();
    ctx.ellipse(x, y + grassDrop, grass[0] / 2, grass[1] / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ClassLook.renderIcon(ctx, getClass(this.data.classId), this.data.classPath, x, y, radius, this.time);
    this.renderCompanion(ctx, x, y);
  }
}
