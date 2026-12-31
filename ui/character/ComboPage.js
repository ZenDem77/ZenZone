import { COMBO_PAGE } from '../../data/reaper/comboList.js';
import { ScrollText } from '../../scroll/ScrollText.js';
import { TouchMode } from '../../systems/TouchMode.js';
import { GlyphRenderer } from '../GlyphRenderer.js';
import { TextFit } from '../TextFit.js';

const { keys: KEYS } = COMBO_PAGE;
const HELD = { hold1: 1, hold2: 2, hold3: 3 };

export class ComboPage {
  static known(pages, steps) {
    return pages.map((page) => ({ ...page, rows: page.rows.filter(({ rank }) => rank <= steps) })).filter(({ rows }) => rows.length > 0);
  }

  static rowRects({ words: { left, width }, top }, { rows }) {
    const { height, gap } = COMBO_PAGE.rows;
    return rows.map((_, index) => ({ x: left, y: top + index * (height + gap), width, height }));
  }

  static noteRect(layout, page) {
    const last = ComboPage.rowRects(layout, page).at(-1);
    const y = last.y + last.height + COMBO_PAGE.note.gap;
    return { x: last.x, y, width: last.width, height: layout.practice.y - COMBO_PAGE.note.gap - y };
  }

  static underVideo({ stage, practice }) {
    const { strip, text, keys } = COMBO_PAGE;
    const y = stage.y + stage.height + strip.gap;
    const below = y + keys.size * strip.most + text.gap;
    return { x: stage.x, y, width: stage.width, text: below, room: practice.y - text.gap / 2 - below };
  }

  static render(ctx, layout, { page, chosen, hovered, pressed, player, simple, book, family }) {
    const { note, text } = COMBO_PAGE;
    const { colors, comboKit: kit } = book;
    ctx.save();
    ComboPage.rowRects(layout, page).forEach((rect, index) => ComboPage.row(ctx, page.rows[index], rect, { player, colors, kit, family, active: index === chosen, hovered: index === hovered }));
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = colors.soft;
    const foot = ComboPage.noteRect(layout, page);
    TextFit.fillBlock(ctx, ScrollText.pick(page.note, player, simple), foot.x, foot.y, foot.width, foot.height, note.size, { family, lineGap: text.line, minSize: note.least });
    const row = page.rows[chosen];
    const under = ComboPage.underVideo(layout);
    ComboPage.keys(ctx, kit.script.keys(row), under.x, under.y, under.width, family, { kit, most: COMBO_PAGE.strip.most, pressed, glow: colors.glow });
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = colors.ink;
    TextFit.fillBlock(ctx, ScrollText.pick(row.text, player, simple), under.x, under.text, under.width, under.room, simple ? text.size.simple : text.size.standard, { family, lineGap: text.line, minSize: text.least });
    ctx.restore();
  }

  static row(ctx, entry, { x, y, width, height }, { player, colors, kit, family, active, hovered }) {
    const { name, total, rows } = COMBO_PAGE;
    const left = x + rows.inset;
    const right = x + width - rows.inset;
    ctx.save();
    ctx.strokeStyle = active ? colors.glow : colors.line;
    ctx.fillStyle = colors.glow;
    ctx.lineWidth = active ? rows.line * 2 : rows.line;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, rows.radius);
    ctx.save();
    ctx.globalAlpha *= active ? rows.chosen : hovered ? rows.hovered : 0;
    ctx.fill();
    ctx.restore();
    ctx.stroke();
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'right';
    ctx.fillStyle = colors.glow;
    ctx.font = TextFit.font(total.size, { bold: true, family });
    const damage = kit.totals.shown(entry, player);
    ctx.fillText(damage, right, y + rows.name);
    const room = right - ctx.measureText(damage).width - left - name.space;
    ctx.font = TextFit.font(name.level, { family });
    const level = `Level ${kit.totals.level(entry.rank)}`;
    const levelWidth = ctx.measureText(level).width;
    ctx.textAlign = 'left';
    ctx.fillStyle = colors.ink;
    ctx.font = TextFit.font(name.size, { bold: true, family });
    const nameWidth = Math.min(ctx.measureText(entry.name).width, room - levelWidth - name.space);
    TextFit.fillLine(ctx, entry.name, left, y + rows.name, nameWidth + 1, name.size, { bold: true, family });
    ctx.fillStyle = colors.soft;
    ctx.font = TextFit.font(name.level, { family });
    ctx.fillText(level, left + nameWidth + name.space, y + rows.name);
    ComboPage.keys(ctx, entry.keys, left, y + rows.keys, right - left, family, { kit });
    ctx.restore();
  }

  static wide(key) {
    if (key === 'guard' && !TouchMode.on) return KEYS.size * KEYS.space;
    return HELD[key] ? KEYS.size * (0.8 + HELD[key] * 0.62) : key === 'click' ? KEYS.size * 0.72 : KEYS.size;
  }

  static spaces(list) {
    return list.map((key, index) => (index > 0 && (key === 'click' || HELD[key]) && list[index - 1] === 'skill' ? KEYS.turn : 0));
  }

  static length(list) {
    return list.reduce((sum, key) => sum + ComboPage.wide(key) + KEYS.gap, -KEYS.gap) + ComboPage.spaces(list).reduce((sum, space) => sum + space, 0);
  }

  static keys(ctx, list, x, y, width, family, { kit, most = 1, pressed = null, glow = null }) {
    const look = { ...KEYS, ...kit.look };
    const spaces = ComboPage.spaces(list);
    const scale = Math.min(most, width / ComboPage.length(list));
    const { strip } = COMBO_PAGE;
    ctx.save();
    ctx.translate(x, y + (KEYS.size * (most - scale)) / 2);
    ctx.scale(scale, scale);
    ctx.lineWidth = KEYS.line;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = look.ink;
    let at = 0;
    list.forEach((key, index) => {
      at += spaces[index];
      ctx.save();
      ctx.translate(at, 0);
      if (pressed !== null && index >= pressed) ctx.globalAlpha *= strip.waiting;
      if (pressed !== null && index === pressed - 1) ComboPage.lit(ctx, ComboPage.wide(key), glow);
      ComboPage.key(ctx, key, family, look, kit.glyphs);
      ctx.restore();
      at += ComboPage.wide(key) + KEYS.gap;
    });
    ctx.restore();
  }

  static lit(ctx, wide, color) {
    const { offset, opacity } = COMBO_PAGE.strip.glow;
    ctx.save();
    ctx.globalAlpha *= opacity;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(-offset, -offset, wide + offset * 2, KEYS.size + offset * 2, offset * 2);
    ctx.fill();
    ctx.restore();
  }

  static key(ctx, key, family, look, glyphs) {
    if (key === 'skill') ComboPage.cap(ctx, family, look, glyphs.skill);
    else if (key === 'guard') ComboPage.guard(ctx, family, look, glyphs.guard);
    else if (key === 'dodge') ComboPage.dodge(ctx);
    else if (TouchMode.on) ComboPage.attack(ctx, HELD[key] ?? 0, look, glyphs.attack);
    else ComboPage.mouse(ctx, HELD[key] ?? 0, look);
  }

  static guard(ctx, family, look, glyph) {
    if (TouchMode.on) ComboPage.cap(ctx, family, look, glyph);
    else ComboPage.cap(ctx, family, look, null, { wide: look.size * look.space, label: 'Space', share: 0.6 });
  }

  static cap(ctx, family, look, glyph, { wide = look.size, label = 'E', share = 0.72 } = {}) {
    const { size, fill, ink } = look;
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(0, 0, wide, size, size * 0.22);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = TextFit.font(size * share, { bold: true, family });
    if (!TouchMode.on) {
      ctx.fillText(label, wide / 2, size * 0.54);
      return;
    }
    ctx.translate(size / 2, size / 2);
    GlyphRenderer.draw(ctx, glyph, size * 0.4, { color: ink, lineWidth: look.line });
  }

  static attack(ctx, drops, look, glyph) {
    const { size } = look;
    const wide = size * 0.72;
    ctx.save();
    ctx.translate(wide / 2, size / 2);
    GlyphRenderer.draw(ctx, glyph, size * 0.5, { color: look.ink, lineWidth: look.line });
    ctx.restore();
    ComboPage.drops(ctx, drops, wide, look);
  }

  static mouse(ctx, drops, look) {
    const { size, fill, blood } = look;
    const wide = size * 0.72;
    const body = () => {
      ctx.beginPath();
      ctx.roundRect(0, 0, wide, size, wide * 0.48);
    };
    body();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = blood;
    ctx.fillRect(0, 0, wide / 2, size * 0.45);
    ctx.restore();
    body();
    ctx.moveTo(0, size * 0.45);
    ctx.lineTo(wide, size * 0.45);
    ctx.moveTo(wide / 2, 0);
    ctx.lineTo(wide / 2, size * 0.45);
    ctx.stroke();
    ComboPage.drops(ctx, drops, wide, look);
  }

  static drops(ctx, drops, wide, { drop }) {
    const { size } = KEYS;
    for (let index = 0; index < drops; index++) {
      ctx.save();
      ctx.translate(wide + size * (0.4 + index * 0.62), size * 0.55);
      drop(ctx, size * 0.34, 1);
      ctx.restore();
    }
  }

  static dodge(ctx) {
    const { size } = KEYS;
    ctx.beginPath();
    for (const start of [0.2, 0.52]) {
      ctx.moveTo(size * start, size * 0.22);
      ctx.lineTo(size * (start + 0.28), size * 0.5);
      ctx.lineTo(size * start, size * 0.78);
    }
    ctx.lineWidth = KEYS.line * 1.6;
    ctx.stroke();
  }

  static sign(ctx, size, color) {
    const { width, long, step, line } = COMBO_PAGE.sign;
    ctx.strokeStyle = color;
    ctx.lineWidth = line;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const row of [-1, 0, 1]) {
      ctx.moveTo((-size * width) / 2, row * size * step);
      ctx.lineTo(size * width * (row === 1 ? long - 0.6 : 0.5), row * size * step);
    }
    ctx.stroke();
  }
}
