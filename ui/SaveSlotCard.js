import { CHARACTER_VIEW } from '../data/characterScreen.js';
import { CONFIG } from '../data/config.js';
import { getClass } from '../data/classes.js';
import { KEEPSAKE_IDS } from '../data/keepsakes.js';
import { MENU_FIGURE, SAVES_VIEW } from '../data/menuScreens.js';
import { SAVE_TEXT } from '../data/menuText.js';
import { CompanionRenderer } from '../render/CompanionRenderer.js';
import { KeepsakeRenderer } from '../render/KeepsakeRenderer.js';
import { TouchTargets } from '../systems/TouchTargets.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { CompanionLog } from '../world/CompanionLog.js';
import { Run } from '../world/Run.js';
import { SaveLabel } from './saves/SaveLabel.js';
import { SealRenderer } from './saves/SealRenderer.js';
import { TextFit } from './TextFit.js';
import { ThemePanel } from './ThemePanel.js';
import { UiSounds } from './UiSounds.js';
import { WorldName } from './WorldName.js';

export class SaveSlotCard {
  constructor(slot) {
    Object.assign(this, { slot, x: 0, y: 0, width: 0, height: 0 });
    this.data = null;
    this.puppet = null;
    this.hover = 0;
    this.lifted = 0;
    this.time = 0;
  }

  get look() {
    return SAVES_VIEW.card;
  }

  place(rect) {
    Object.assign(this, rect);
  }

  show(data) {
    this.data = data;
    this.puppet = data ? SaveSlotCard.dress(data) : null;
  }

  static dress({ classId, classPath }) {
    const classDef = getClass(classId);
    const puppet = new classDef.entity(classDef, 0, 0);
    puppet.aimAngle = { ...CHARACTER_VIEW.figure.restAngle, ...MENU_FIGURE.restAngle }[classId] ?? 0;
    puppet.setLook(classPath?.at(-1) ?? null);
    return puppet;
  }

  contains(point) {
    return point.x >= this.x && point.x <= this.x + this.width && point.y >= this.y && point.y <= this.y + this.height;
  }

  isClicked(input) {
    return input.wasPressed('Mouse0') !== null && this.contains(input.mouse);
  }

  update(realDt, mouse, chosen) {
    const step = realDt / this.look.hoverTime;
    const toward = (value, on) => Math.max(0, Math.min(1, value + (on ? step : -step)));
    if (chosen) this.time += realDt;
    this.hover = toward(this.hover, !chosen && this.contains(mouse));
    this.lifted = toward(this.lifted, chosen);
  }

  render(ctx, mouse, { simple, now, chosen }) {
    const { seeds, paper, chosen: look } = this.look;
    TouchTargets.add(this);
    if (!chosen && this.contains(mouse)) UiSounds.hover(`slot-${this.slot}`);
    ctx.save();
    ctx.translate(this.x, this.y - look.lift * this.lifted);
    ctx.save();
    ctx.globalAlpha *= chosen ? 1 : paper + (1 - paper) * this.hover;
    ThemePanel.parchment(ctx, 0, 0, this.width, this.height, seeds[(this.slot - 1) % seeds.length]);
    ctx.restore();
    ctx.textBaseline = 'middle';
    if (this.data) this.renderSave(ctx, simple, now);
    else this.renderEmpty(ctx, simple);
    this.renderSlot(ctx, simple);
    this.renderEdge(ctx, chosen);
    ctx.restore();
  }

  renderEdge(ctx, chosen) {
    const { line, inset, radius, mark } = this.look.chosen;
    if (!chosen && this.hover <= 0) return;
    ctx.save();
    if (!chosen) ctx.globalAlpha *= this.hover;
    ctx.strokeStyle = mark.fill;
    ctx.lineWidth = chosen ? line : line / 2;
    ctx.beginPath();
    ctx.roundRect(inset, inset, this.width - inset * 2, this.height - inset * 2, radius);
    ctx.stroke();
    if (chosen) this.renderMark(ctx, mark);
    ctx.restore();
  }

  renderMark(ctx, { radius, inset, line, fill, edge }) {
    ctx.translate(this.width - inset, inset);
    ctx.fillStyle = fill;
    ctx.strokeStyle = edge;
    ctx.lineWidth = line * 0.7;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = line;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-radius * 0.42, radius * 0.04);
    ctx.lineTo(-radius * 0.1, radius * 0.38);
    ctx.lineTo(radius * 0.46, -radius * 0.34);
    ctx.stroke();
  }

  renderSlot(ctx, simple) {
    const { slot, padding } = this.look;
    ctx.textAlign = 'right';
    ctx.fillStyle = CONFIG.theme.textMuted;
    TextFit.fillLine(ctx, TutorialText.pick(SAVE_TEXT.slot, simple, { slot: this.slot }), this.width - padding, slot.y, slot.room, slot.size);
  }

  renderEmpty(ctx, simple) {
    const { theme } = CONFIG;
    const { empty, padding } = this.look;
    const centerX = this.width / 2;
    const room = this.width - padding * 2;
    ctx.save();
    ctx.strokeStyle = theme.textMuted;
    ctx.lineWidth = empty.width;
    ctx.lineCap = 'round';
    ctx.save();
    ctx.translate(centerX, empty.y);
    ctx.rotate(this.time * empty.turn);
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
    TextFit.fillLine(ctx, TutorialText.pick(SAVE_TEXT.empty, simple), centerX, empty.titleY, room, empty.title, { bold: true });
  }

  renderSave(ctx, simple, now) {
    const { theme } = CONFIG;
    const { padding, name, slot, text, foot } = this.look;
    const { data } = this;
    const room = this.width - text.x - padding;
    this.renderArt(ctx);
    ctx.textAlign = 'left';
    ctx.fillStyle = theme.text;
    TextFit.fillLine(ctx, SaveLabel.name(this.slot, data.name, simple), padding, name.y, this.width - padding * 2 - slot.room, name.size, { bold: true });
    ctx.fillStyle = theme.accent;
    TextFit.fillLine(ctx, SaveLabel.build(data), text.x, text.rows[0], room, text.title, { bold: true });
    ctx.fillStyle = theme.textMuted;
    [WorldName.line(data.difficulty, simple), SaveLabel.place(data, simple), Run.formatTime(data.playtime)].forEach((line, index) => {
      TextFit.fillLine(ctx, line, text.x, text.rows[index + 1], room, text.size);
    });
    const used = this.renderKeepsakes(ctx, this.renderSeals(ctx));
    ctx.textAlign = 'right';
    ctx.fillStyle = theme.textMuted;
    TextFit.fillLine(ctx, SaveLabel.ago(data.savedAt, now, simple), this.width - padding, foot, this.width - padding - used, text.size);
  }

  renderSeals(ctx) {
    const { padding, foot, seals } = this.look;
    const { data } = this;
    const step = seals.radius * 2 + seals.gap;
    const first = padding + seals.radius;
    const { levels } = CONFIG.difficulty;
    levels.forEach((_, index) => SealRenderer.render(ctx, first + index * step, foot, seals.radius, index, (data.bossesDefeated ?? []).includes(index + 1)));
    const ended = data.story?.ended === true;
    if (ended) SealRenderer.snow(ctx, first + levels.length * step, foot, seals.radius);
    return padding + (levels.length + (ended ? 1 : 0)) * step;
  }

  renderKeepsakes(ctx, from) {
    const { keepsakes: owned } = this.data;
    const { keepsakes: { radius, gap, room }, foot } = this.look;
    if (!Array.isArray(owned) || owned.length === 0) return from + room;
    const found = KEEPSAKE_IDS.filter((id) => owned.includes(id));
    found.forEach((id, index) => KeepsakeRenderer.icon(ctx, id, from + room + radius + index * gap, foot, radius, true));
    return from + room * 2 + found.length * gap;
  }

  renderArt(ctx) {
    const { art } = this.look;
    const { size, radius, center } = art;
    const { classDef } = this.puppet;
    const scale = art.long.includes(classDef.id) ? art.longScale : art.scale;
    const frame = () => {
      ctx.beginPath();
      ctx.roundRect(0, 0, size, size, radius);
    };
    ctx.save();
    ctx.translate(art.x, art.y);
    ctx.save();
    frame();
    ctx.fillStyle = art.back;
    ctx.fill();
    ctx.fillStyle = `${classDef.color}${art.tint}`;
    ctx.fill();
    ctx.clip();
    ctx.save();
    ctx.translate(center.x, center.y);
    ctx.scale(scale, scale);
    this.puppet.render(ctx, this.time);
    ctx.restore();
    this.renderCompanion(ctx, art.companion);
    ctx.restore();
    frame();
    ctx.strokeStyle = art.edge;
    ctx.lineWidth = art.line;
    ctx.stroke();
    ctx.restore();
  }

  renderCompanion(ctx, { x, y, scale }) {
    const { companion } = this.data;
    if (!companion?.found) return;
    CompanionRenderer.render(ctx, { x, y: y + Math.sin(this.time * 2) * 2, time: this.time, scale, form: CompanionRenderer.form({ companion: new CompanionLog(companion) }) });
  }
}
