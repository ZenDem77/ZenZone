import { COMBO_STRIP, KATANA_COMBO } from '../../data/katana/comboPage.js';
import { KATANA_GLYPHS } from '../../data/katana/glyphs.js';
import { KatanaNotes } from '../../scroll/KatanaNotes.js';
import { TouchMode } from '../../systems/TouchMode.js';
import { WholeNumber } from '../../systems/WholeNumber.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { TextFit } from '../TextFit.js';
import { ComboPage } from './ComboPage.js';

export class ComboStrip {
  static wide(act) {
    return act === 'draw' ? COMBO_STRIP.size * 0.72 : COMBO_STRIP.size;
  }

  static render(ctx, { left, width, top }, { player, stage, simple, colors, family }) {
    const { size, total, waiting, label } = COMBO_STRIP;
    const { keys, labels } = KATANA_COMBO;
    const y = top;
    const step = (width - total.room) / keys.length;
    const { pressed } = stage;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    keys.forEach((key, index) => {
      const x = left + step * (index + 0.5);
      if (index > 0) ComboStrip.arrow(ctx, x - step / 2, y + size / 2, colors.soft);
      ctx.save();
      ctx.globalAlpha *= index < pressed ? 1 : waiting;
      ctx.translate(x - ComboStrip.wide(key.act) / 2, y);
      ComboStrip.key(ctx, key.act, index === pressed - 1, colors, family);
      ctx.restore();
      if (!key.label) return;
      ctx.fillStyle = colors.soft;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      TextFit.fillLine(ctx, TutorialText.pick(labels[key.label], simple), x, y + size + label.below, step, label.size, { bold: true, family });
    });
    ctx.fillStyle = colors.glow;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.font = TextFit.font(total.size, { bold: true, family });
    ctx.fillText(WholeNumber.percent(KatanaNotes.comboTotal(player)), left + width, y + size / 2);
    ctx.restore();
  }

  static arrow(ctx, x, y, color) {
    const { size, line } = COMBO_STRIP.arrow;
    ctx.strokeStyle = color;
    ctx.lineWidth = line;
    ctx.beginPath();
    ctx.moveTo(x - size / 2, y - size);
    ctx.lineTo(x + size / 2, y);
    ctx.lineTo(x - size / 2, y + size);
    ctx.stroke();
  }

  static frame(ctx, wide, offset, radius) {
    const { size } = COMBO_STRIP;
    ctx.beginPath();
    ctx.roundRect(-offset, -offset, wide + offset * 2, size + offset * 2, size * radius);
  }

  static key(ctx, act, active, colors, family) {
    const { keys, glow } = COMBO_STRIP;
    const wide = ComboStrip.wide(act);
    if (active) {
      ctx.save();
      ctx.globalAlpha *= glow.opacity;
      ctx.fillStyle = colors.glow;
      ComboStrip.frame(ctx, wide, glow.offset, glow.radius);
      ctx.fill();
      ctx.restore();
    }
    if (act === 'slip') ComboStrip.danger(ctx, wide, colors);
    ctx.strokeStyle = keys.ink;
    ctx.lineWidth = keys.line;
    if (act !== 'draw') ComboPage.cap(ctx, family, keys, KATANA_GLYPHS.blademaster);
    else if (TouchMode.on) ComboPage.attack(ctx, 0, keys, KATANA_GLYPHS.attack);
    else ComboPage.mouse(ctx, 0, keys);
  }

  static danger(ctx, wide, colors) {
    const { size, danger } = COMBO_STRIP;
    ctx.lineWidth = danger.line;
    [[colors.red, -danger.offset * 2], [colors.gold, wide / 2]].forEach(([color, start]) => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(start, -size, wide / 2 + danger.offset * 2, size * 3);
      ctx.clip();
      ctx.strokeStyle = color;
      ComboStrip.frame(ctx, wide, danger.offset, danger.radius);
      ctx.stroke();
      ctx.restore();
    });
  }
}
