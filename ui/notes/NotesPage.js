import { getClass } from '../../data/classes.js';
import { CONFIG } from '../../data/config.js';
import { PATCH_NOTES_VIEW } from '../../data/patchNotesView.js';
import { BossIcon } from '../../render/BossIcon.js';
import { GlyphRenderer } from '../GlyphRenderer.js';
import { TextFit } from '../TextFit.js';
import { ThemePanel } from '../ThemePanel.js';
import { ClassList } from '../menu/ClassList.js';

export class NotesPage {
  constructor() {
    this.portraits = new ClassList();
    this.clear();
  }

  clear() {
    this.parts = [];
    this.anchors = [];
    this.height = 0;
    this.notes = null;
  }

  static font(size, bold = false) {
    return TextFit.font(size, { bold, family: CONFIG.characterScreen.font });
  }

  lay(ctx, notes, width) {
    if (this.notes === notes && this.width === width) return;
    this.clear();
    Object.assign(this, { notes, width });
    ctx.save();
    const { page } = PATCH_NOTES_VIEW;
    let y = page.top;
    for (const section of notes.sections) {
      this.anchors.push(y - page.top);
      this.add(y, page.band.height, (at, top) => this.renderBand(at, section, top));
      y += page.band.height + page.band.below;
      section.entries.forEach((entry, index) => {
        if (index > 0 && !section.list) y = this.layRule(y);
        y = this.layEntry(ctx, entry, y) + (section.list ? page.entry.listGap : page.entry.gap);
      });
      y += page.after;
    }
    this.height = y;
    ctx.restore();
  }

  add(y, height, draw) {
    this.parts.push({ y, height, draw });
  }

  layRule(y) {
    const { inset, entry, colors } = PATCH_NOTES_VIEW.page;
    this.add(y, entry.rule, (ctx, top) => {
      ctx.fillStyle = colors.rule;
      ctx.fillRect(inset, top, this.width - inset * 2, entry.rule);
    });
    return y + entry.gap;
  }

  layEntry(ctx, entry, from) {
    const { inset, portrait, tag, name, point, change, colors } = PATCH_NOTES_VIEW.page;
    const classDef = entry.class ? getClass(entry.class) : null;
    const pictured = Boolean(classDef || entry.boss);
    const x = inset + (pictured ? portrait.room : 0);
    const room = this.width - inset - x;
    const title = classDef?.name ?? entry.name ?? (entry.boss ? BossIcon.nameOf(entry.boss) : undefined);
    let y = from;
    if (classDef) this.add(y, portrait.least, (at, top) => this.renderPortrait(at, classDef, inset, top + portrait.drop));
    if (entry.boss) this.add(y, portrait.least, (at, top) => BossIcon.render(at, entry.boss, inset, top + portrait.drop, portrait.size));
    if (entry.tag) {
      this.add(y, tag.height, (at, top) => NotesPage.renderTag(at, entry.tag, x, top));
      y += tag.height + tag.below;
    }
    if (title) {
      this.add(y, name.line, (at, top) => NotesPage.write(at, title, x, top + name.y, { size: name.size, bold: true, color: colors.accent }));
      y += name.line;
    }
    if (entry.text) y = this.layText(ctx, entry.text, x, y, room);
    for (const text of entry.points ?? []) {
      y += point.above;
      this.add(y, point.gemY * 2, (at, top) => {
        at.fillStyle = colors.accent;
        ThemePanel.gem(at, x + point.gemX, top + point.gemY, point.gem);
      });
      y = this.layText(ctx, text, x + point.indent, y, room - point.indent);
    }
    if (entry.gallery) y = this.layGallery(entry.gallery, x, y, room);
    if (entry.changes) y += change.above;
    for (const row of entry.changes ?? []) {
      this.add(y, change.height, (at, top) => NotesPage.renderChange(at, row, { x, y: top, width: Math.min(room, change.width) }));
      y += change.step;
    }
    return pictured ? Math.max(y, from + portrait.least) : y;
  }

  layGallery(ids, x, from, room) {
    const { gallery } = PATCH_NOTES_VIEW.page;
    const { columns, height, gap } = gallery;
    const cell = room / columns;
    const rows = Math.ceil(ids.length / columns);
    const top = from + gallery.above;
    for (let row = 0; row < rows; row++) {
      const shown = ids.slice(row * columns, (row + 1) * columns);
      this.add(top + row * (height + gap), height, (at, y) => shown.forEach((id, index) => NotesPage.renderFace(at, id, x + cell * (index + 0.5), y, cell)));
    }
    return top + rows * height + (rows - 1) * gap;
  }

  layText(ctx, value, x, from, room) {
    const { text, colors } = PATCH_NOTES_VIEW.page;
    ctx.font = NotesPage.font(text.size);
    const lines = TextFit.lines(ctx, value, room);
    lines.forEach((row, index) => this.add(from + index * text.line, text.line, (at, top) => NotesPage.write(at, row, x, top + text.y, { size: text.size, color: colors.ink })));
    return from + lines.length * text.line;
  }

  render(ctx, { x, y, width, height }, scroll) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, width, height);
    ctx.clip();
    ctx.translate(x, y);
    for (const part of this.parts) {
      const top = part.y - scroll;
      if (top + part.height >= 0 && top <= height) part.draw(ctx, top);
    }
    ctx.restore();
  }

  renderBand(ctx, { id, name }, y) {
    const { band } = PATCH_NOTES_VIEW.page;
    const wash = ctx.createLinearGradient(0, 0, this.width, 0);
    wash.addColorStop(0, band.fill);
    wash.addColorStop(band.fade, band.fill);
    wash.addColorStop(1, band.clear);
    ctx.fillStyle = wash;
    ctx.beginPath();
    ctx.roundRect(0, y, this.width, band.height, band.radius);
    ctx.fill();
    ctx.save();
    ctx.translate(band.icon.x, y + band.height / 2);
    GlyphRenderer.draw(ctx, PATCH_NOTES_VIEW.icons[id], band.icon.size, { color: band.ink, lineWidth: band.icon.line });
    ctx.restore();
    NotesPage.write(ctx, name, band.nameX, y + band.nameY, { size: band.size, bold: true, color: band.ink });
  }

  renderPortrait(ctx, classDef, x, y) {
    const { portraits } = this;
    portraits.renderPortrait(ctx, classDef, { x: x - portraits.look.portrait.x, y, height: PATCH_NOTES_VIEW.page.portrait.size }, false);
  }

  static renderFace(ctx, id, x, y, width) {
    const { gallery, colors } = PATCH_NOTES_VIEW.page;
    BossIcon.render(ctx, id, x - gallery.size / 2, y, gallery.size);
    ctx.fillStyle = colors.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    TextFit.fillLine(ctx, BossIcon.nameOf(id), x, y + gallery.y, width, gallery.name, { bold: true, family: CONFIG.characterScreen.font });
  }

  static write(ctx, value, x, y, { size, color, bold = false, align = 'left' }) {
    ctx.font = NotesPage.font(size, bold);
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(value, x, y);
  }

  static renderTag(ctx, label, x, y) {
    const { tag, band, colors } = PATCH_NOTES_VIEW.page;
    ctx.font = NotesPage.font(tag.size, true);
    const width = ctx.measureText(label).width + tag.padding * 2;
    ctx.fillStyle = colors.accent;
    ctx.beginPath();
    ctx.roundRect(x, y, width, tag.height, tag.radius);
    ctx.fill();
    NotesPage.write(ctx, label, x + tag.padding, y + tag.y, { size: tag.size, bold: true, color: band.ink });
  }

  static renderChange(ctx, [label, before, after], { x, y, width }) {
    const { change, colors } = PATCH_NOTES_VIEW.page;
    const { arrow } = change;
    ctx.fillStyle = colors.chip;
    ctx.beginPath();
    ctx.roundRect(x, y, width, change.height, change.radius);
    ctx.fill();
    const right = x + width - change.padding;
    NotesPage.write(ctx, after, right, y + change.y, { size: change.size, bold: true, color: colors.accent, align: 'right' });
    const tip = right - ctx.measureText(after).width - change.gap;
    const middle = y + arrow.y;
    ctx.strokeStyle = colors.muted;
    ctx.lineWidth = arrow.line;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(tip - arrow.width, middle);
    ctx.lineTo(tip, middle);
    ctx.moveTo(tip - arrow.head, middle - arrow.spread);
    ctx.lineTo(tip, middle);
    ctx.lineTo(tip - arrow.head, middle + arrow.spread);
    ctx.stroke();
    NotesPage.write(ctx, before, tip - arrow.width - change.gap, y + change.y, { size: change.size, color: colors.muted, align: 'right' });
    NotesPage.write(ctx, label, x + change.padding, y + change.y, { size: change.label, color: colors.ink });
  }
}
