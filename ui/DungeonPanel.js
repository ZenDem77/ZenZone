import { CONFIG } from '../data/config.js';
import { DUNGEON_PANEL, DUNGEON_RANKS } from '../data/dungeons.js';
import { DUNGEON_TEXT } from '../data/dungeonText.js';
import { DungeonProps } from '../render/DungeonProps.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { ScreenFit } from '../systems/ScreenFit.js';
import { Enlarged } from './Enlarged.js';
import { TextFit } from './TextFit.js';

const NOWHERE = { x: -1, y: -1 };

export class DungeonPanel {
  static render(ctx, view) {
    const { x, y } = DUNGEON_PANEL;
    Enlarged.of('dungeon', { x: ScreenFit.edge + x, y }).render(ctx, NOWHERE, () => DungeonPanel.renderCard(ctx, view));
  }

  static renderCard(ctx, { gate, theme, floor, cleared, enemies, simple }) {
    const x = ScreenFit.edge + DUNGEON_PANEL.x;
    const { y, width, height, padding, radius, background, opacity, edgeWidth, badge, title, small, text, muted, dot } = DUNGEON_PANEL;
    const { color, rooms } = DUNGEON_RANKS[gate.rank];
    const pick = (entry, values) => TutorialText.pick(entry, simple, values);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    ctx.globalAlpha *= opacity;
    ctx.fillStyle = background;
    ctx.fill();
    ctx.globalAlpha /= opacity;
    ctx.strokeStyle = color;
    ctx.lineWidth = edgeWidth;
    ctx.stroke();
    DungeonProps.rankBadge(ctx, gate.rank, x + padding + badge / 2, y + padding + badge / 2 - 2, badge);
    const left = x + padding * 1.8 + badge;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = text;
    TextFit.fillLine(ctx, theme.name, left, y + padding + 7, width - badge - padding * 2.8, title, { bold: true });
    ctx.fillStyle = muted;
    const place = floor === rooms ? pick(DUNGEON_TEXT.bossRoom) : pick(DUNGEON_TEXT.room, { room: floor + 1, rooms });
    const state = cleared ? pick(DUNGEON_TEXT.clear) : pick(DUNGEON_TEXT.enemies, { count: enemies });
    TextFit.fillLine(ctx, `${place} · Lv ${gate.level} · ${state}`, left, y + padding + 27, width - badge - padding * 2.8, small);
    for (let index = 0; index <= rooms; index++) {
      const at = { x: x + padding + badge / 2 + index * dot.gap, y: y + dot.y + 14 };
      const done = index < floor || (index === floor && cleared);
      ctx.fillStyle = done ? dot.done : index === floor ? color : dot.idle;
      ctx.beginPath();
      if (index === rooms) [[0, -1.5], [1.4, 0], [0, 1.5], [-1.4, 0]].forEach(([dx, dy]) => ctx.lineTo(at.x + dx * dot.size * 0.8, at.y + dy * dot.size * 0.8));
      else ctx.arc(at.x, at.y, dot.size * (index === floor ? 0.9 : 0.65), 0, Math.PI * 2);
      ctx.fill();
      if (index === floor) {
        ctx.strokeStyle = CONFIG.theme.textInverse;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}
