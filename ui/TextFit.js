import { CONFIG } from '../data/config.js';

export class TextFit {
  static font(size, { bold = false, family = CONFIG.theme.font } = {}) {
    return `${bold ? 'bold ' : ''}${size}px ${family}`;
  }

  static fitSize(ctx, text, maxWidth, size, options = {}) {
    const minSize = options.minSize ?? Math.ceil(size * CONFIG.textFit.minScale);
    let current = size;
    ctx.font = TextFit.font(current, options);
    while (current > minSize && ctx.measureText(text).width > maxWidth) {
      current -= 1;
      ctx.font = TextFit.font(current, options);
    }
    return current;
  }

  static fillLine(ctx, text, x, y, maxWidth, size, options = {}) {
    TextFit.fitSize(ctx, text, maxWidth, size, options);
    ctx.fillText(TextFit.clip(ctx, text, maxWidth), x, y);
  }

  static clip(ctx, text, maxWidth) {
    if (ctx.measureText(text).width <= maxWidth) return text;
    const ellipsis = CONFIG.textFit.ellipsis;
    let cut = text;
    while (cut.length > 1 && ctx.measureText(cut + ellipsis).width > maxWidth) cut = cut.slice(0, -1);
    return cut.trimEnd() + ellipsis;
  }

  static lines(ctx, text, maxWidth) {
    const lines = [];
    for (const paragraph of String(text).split('\n')) {
      let line = '';
      for (const word of paragraph.split(' ')) {
        const candidate = line ? `${line} ${word}` : word;
        if (line && ctx.measureText(candidate).width > maxWidth) {
          lines.push(line);
          line = word;
        } else {
          line = candidate;
        }
      }
      lines.push(line);
    }
    return lines;
  }

  static fitBlock(ctx, text, maxWidth, maxHeight, size, options = {}) {
    const lineGap = options.lineGap ?? CONFIG.textFit.lineGap;
    const minSize = options.minSize ?? Math.ceil(size * CONFIG.textFit.minScale);
    for (let current = size; current >= minSize; current--) {
      ctx.font = TextFit.font(current, options);
      const lines = TextFit.lines(ctx, text, maxWidth);
      const lineHeight = current * lineGap;
      if (lines.length * lineHeight <= maxHeight || current === minSize) {
        const maxLines = Math.max(1, Math.floor(maxHeight / lineHeight));
        if (lines.length > maxLines) {
          lines.length = maxLines;
          lines[maxLines - 1] = TextFit.clip(ctx, `${lines[maxLines - 1]}${CONFIG.textFit.ellipsis}`, maxWidth);
        }
        return { size: current, lineHeight, lines: lines.map((line) => TextFit.clip(ctx, line, maxWidth)) };
      }
    }
    return { size, lineHeight: size * lineGap, lines: [] };
  }

  static fillBlock(ctx, text, x, y, maxWidth, maxHeight, size, options = {}) {
    const block = TextFit.fitBlock(ctx, text, maxWidth, maxHeight, size, options);
    block.lines.forEach((line, index) => ctx.fillText(line, x, y + index * block.lineHeight));
    return block;
  }
}
