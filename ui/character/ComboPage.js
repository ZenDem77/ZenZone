import { COMBO_PAGE } from '../../data/reaper/comboList.js';
import { ComboTotals } from '../../scroll/ComboTotals.js';
import { BloodSign } from '../../scroll/BloodSign.js';
import { ScrollText } from '../../scroll/ScrollText.js';
import { REAPER_GLYPHS } from '../../data/reaper/glyphs.js';
import { TouchMode } from '../../systems/TouchMode.js';
import { GlyphRenderer } from '../GlyphRenderer.js';
import { TextFit } from '../TextFit.js';

const { keys: KEYS } = COMBO_PAGE;
const SKILL_GLYPH = REAPER_GLYPHS.wound;
const HELD = { hold1: 1, hold2: 2, hold3: 3 };

export class ComboPage {
  static render(ctx, { left, width, sheet }, { page, player, simple, colors, family }) {
    const { note, rows, text } = COMBO_PAGE;
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = colors.soft;
    TextFit.fillBlock(ctx, ScrollText.pick(page.note, player, simple), left, sheet.y + note.top, width, note.room, note.size, { family, lineGap: text.line });
    page.rows.forEach((row, index) => ComboPage.row(ctx, row, { x: left, y: sheet.y + rows.top + index * rows.height, width, last: index === page.rows.length - 1 }, { player, simple, colors, family }));
    ctx.restore();
  }

  static row(ctx, entry, { x, y, width, last }, { player, simple, colors, family }) {
    const { name, total, text, rule, rows } = COMBO_PAGE;
    const known = player.path.length >= entry.rank;
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.fillStyle = colors.ink;
    ctx.font = TextFit.font(name.size, { bold: true, family });
    ctx.fillText(entry.name, x, y);
    const start = x + ctx.measureText(entry.name).width + name.space;
    ctx.font = TextFit.font(name.level, { family });
    ctx.fillStyle = known ? colors.soft : colors.glow;
    ctx.fillText(`Level ${ComboTotals.level(entry.rank)}`, start, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = colors.glow;
    ctx.font = TextFit.font(total.size, { bold: true, family });
    ctx.fillText(ComboTotals.shown(entry, player), x + width, y);
    ComboPage.keys(ctx, entry.keys, x, y + KEYS.top, width, family);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = colors.ink;
    TextFit.fillBlock(ctx, ScrollText.pick(entry.text, player, simple), x, y + text.top, width, text.room, simple ? text.size.simple : text.size.standard, { family, lineGap: text.line });
    if (last) return;
    ctx.save();
    ctx.globalAlpha *= rule.opacity;
    ctx.strokeStyle = colors.line;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y + rows.height - rule.below - rows.gap * 0.25);
    ctx.lineTo(x + width, y + rows.height - rule.below - rows.gap * 0.25);
    ctx.stroke();
    ctx.restore();
  }

  static wide(key) {
    return HELD[key] ? KEYS.size * (0.8 + HELD[key] * 0.62) : key === 'click' ? KEYS.size * 0.72 : KEYS.size;
  }

  static spaces(list) {
    return list.map((key, index) => (index > 0 && (key === 'click' || HELD[key]) && list[index - 1] === 'skill' ? KEYS.turn : 0));
  }

  static length(list) {
    return list.reduce((sum, key) => sum + ComboPage.wide(key) + KEYS.gap, -KEYS.gap) + ComboPage.spaces(list).reduce((sum, space) => sum + space, 0);
  }

  static keys(ctx, list, x, y, width, family) {
    const spaces = ComboPage.spaces(list);
    const scale = Math.min(1, width / ComboPage.length(list));
    ctx.save();
    ctx.translate(x, y + (KEYS.size * (1 - scale)) / 2);
    ctx.scale(scale, scale);
    ctx.lineWidth = KEYS.line;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = KEYS.ink;
    let at = 0;
    list.forEach((key, index) => {
      at += spaces[index];
      ctx.save();
      ctx.translate(at, 0);
      ComboPage.key(ctx, key, family);
      ctx.restore();
      at += ComboPage.wide(key) + KEYS.gap;
    });
    ctx.restore();
  }

  static key(ctx, key, family) {
    if (key === 'skill') ComboPage.cap(ctx, family);
    else if (key === 'dodge') ComboPage.dodge(ctx);
    else if (TouchMode.on) ComboPage.attack(ctx, HELD[key] ?? 0);
    else ComboPage.mouse(ctx, HELD[key] ?? 0);
  }

  static cap(ctx, family, look = KEYS, glyph = SKILL_GLYPH) {
    const { size, fill, ink } = look;
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(0, 0, size, size, size * 0.22);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = TextFit.font(size * 0.72, { bold: true, family });
    if (!TouchMode.on) {
      ctx.fillText('E', size / 2, size * 0.54);
      return;
    }
    ctx.translate(size / 2, size / 2);
    GlyphRenderer.draw(ctx, glyph, size * 0.4, { color: ink, lineWidth: look.line });
  }

  static attack(ctx, drops, look = KEYS, glyph = REAPER_GLYPHS.attack) {
    const { size } = look;
    const wide = size * 0.72;
    ctx.save();
    ctx.translate(wide / 2, size / 2);
    GlyphRenderer.draw(ctx, glyph, size * 0.5, { color: look.ink, lineWidth: look.line });
    ctx.restore();
    ComboPage.drops(ctx, drops, wide);
  }

  static mouse(ctx, drops, look = KEYS) {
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
    ComboPage.drops(ctx, drops, wide);
  }

  static drops(ctx, drops, wide) {
    const { size } = KEYS;
    for (let index = 0; index < drops; index++) {
      ctx.save();
      ctx.translate(wide + size * (0.4 + index * 0.62), size * 0.55);
      BloodSign.drop(ctx, size * 0.34, 1);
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
