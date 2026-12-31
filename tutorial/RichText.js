import { CONFIG } from '../data/config.js';
import { TouchTargets } from '../systems/TouchTargets.js';

const TERM_PATTERN = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g;

export class RichText {
  static strip(text) {
    return text.replace(TERM_PATTERN, (match, label) => label);
  }

  static tokens(text) {
    const tokens = [];
    const pushText = (chunk, term) => {
      chunk.split(/(\n| )/).forEach((part) => {
        if (part === '\n') tokens.push({ type: 'newline' });
        else if (part === ' ') tokens.push({ type: 'space', term });
        else if (part) tokens.push({ type: 'text', text: part, term });
      });
    };
    let cursor = 0;
    for (const match of text.matchAll(TERM_PATTERN)) {
      pushText(text.slice(cursor, match.index), null);
      pushText(match[1], (match[2] ?? match[1]).trim().toLowerCase());
      cursor = match.index + match[0].length;
    }
    pushText(text.slice(cursor), null);
    return tokens;
  }

  static words(text) {
    const words = [];
    let current = null;
    for (const token of RichText.tokens(text)) {
      if (token.type === 'newline') {
        words.push({ newline: true });
        current = null;
      } else if (token.type === 'space') {
        current = null;
      } else if (current) {
        current.pieces.push({ text: token.text, term: token.term });
      } else {
        current = { pieces: [{ text: token.text, term: token.term }] };
        words.push(current);
      }
    }
    return words;
  }

  static layout(ctx, text, maxWidth) {
    const space = ctx.measureText(' ').width;
    const lines = [];
    let line = { words: [], width: 0 };
    for (const word of RichText.words(text)) {
      if (word.newline) {
        lines.push(line);
        line = { words: [], width: 0 };
        continue;
      }
      word.pieces.forEach((piece) => { piece.width = ctx.measureText(piece.text).width; });
      word.width = word.pieces.reduce((sum, piece) => sum + piece.width, 0);
      if (line.words.length && line.width + space + word.width > maxWidth) {
        lines.push(line);
        line = { words: [], width: 0 };
      }
      line.width += (line.words.length ? space : 0) + word.width;
      line.words.push(word);
    }
    lines.push(line);
    return { lines, space };
  }

  static render(ctx, layout, { x, y, lineHeight, fontSize, align = 'center', color, targets = true }) {
    const style = CONFIG.tutorial.term;
    const boxes = [];
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    layout.lines.forEach((line, lineIndex) => {
      let cursor = align === 'center' ? x - line.width / 2 : x;
      const top = y + lineIndex * lineHeight;
      line.words.forEach((word, wordIndex) => {
        const next = line.words[wordIndex + 1];
        word.pieces.forEach((piece, pieceIndex) => {
          ctx.fillStyle = piece.term ? style.color : color;
          ctx.fillText(piece.text, cursor, top);
          if (piece.term) {
            const joinsNext = pieceIndex === word.pieces.length - 1 && next?.pieces[0].term === piece.term;
            const width = piece.width + (joinsNext ? layout.space : 0);
            RichText.underline(ctx, cursor, top + fontSize + style.underlineOffset, width, style);
            boxes.push({ x: cursor, y: top, width, height: lineHeight, term: piece.term });
          }
          cursor += piece.width;
        });
        cursor += layout.space;
      });
    });
    ctx.restore();
    if (targets) boxes.forEach((box) => TouchTargets.add(box));
    return boxes;
  }

  static underline(ctx, x, y, width, style) {
    ctx.save();
    ctx.strokeStyle = style.color;
    ctx.lineWidth = style.underlineWidth;
    ctx.setLineDash(style.dash);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + width, y);
    ctx.stroke();
    ctx.restore();
  }

  static termAt(boxes, point) {
    return boxes.find((box) => point.x >= box.x && point.x <= box.x + box.width && point.y >= box.y && point.y <= box.y + box.height)?.term ?? null;
  }
}
