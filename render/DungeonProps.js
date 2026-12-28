import { CAMP_RULES } from '../data/camps.js';
import { DUNGEON_RANKS, DUNGEON_ROOM, DUNGEON_VIEW, ROOM_TYPES } from '../data/dungeons.js';
import { DUNGEON_TEXT } from '../data/dungeonText.js';
import { WorldPortal } from '../effects/WorldPortal.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { GlyphRenderer } from '../ui/GlyphRenderer.js';
import { OutlinedText } from '../ui/OutlinedText.js';
import { CampRenderer } from './CampRenderer.js';
import { GateRenderer } from './GateRenderer.js';
import { GroundLight } from './GroundLight.js';

const TAU = Math.PI * 2;

export class DungeonProps {
  static label(ctx, text, x, y, size = DUNGEON_VIEW.door.label) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    OutlinedText.render(ctx, text, x, y, size);
    ctx.restore();
  }

  static door(ctx, { x, type }, { open, time, theme }) {
    const { width, height, icon, iconLift, locked, bars } = DUNGEON_VIEW.door;
    const { glyph } = ROOM_TYPES[type];
    const base = 6;
    ctx.save();
    ctx.translate(x, base);
    if (open) GroundLight.render(ctx, 0, 26, 70 + Math.sin(time * 3) * 4, { color: theme.glow, opacity: 0.6 });
    ctx.lineWidth = 5;
    ctx.strokeStyle = DUNGEON_VIEW.outline;
    DungeonProps.arch(ctx, width / 2 + 11, height + 11);
    ctx.fillStyle = theme.wallTop;
    ctx.fill();
    ctx.stroke();
    DungeonProps.arch(ctx, width / 2, height);
    ctx.fillStyle = locked;
    ctx.fill();
    if (open) {
      const glow = ctx.createLinearGradient(0, -height, 0, 0);
      glow.addColorStop(0, `${theme.glow}30`);
      glow.addColorStop(1, theme.glow);
      ctx.fillStyle = glow;
      ctx.fill();
    } else {
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = bars;
      ctx.lineWidth = 5;
      for (let bar = -2; bar <= 2; bar++) {
        ctx.beginPath();
        ctx.moveTo(bar * 21, -height);
        ctx.lineTo(bar * 21, 0);
        ctx.stroke();
      }
      ctx.restore();
    }
    DungeonProps.arch(ctx, width / 2, height);
    ctx.strokeStyle = open ? theme.trim : DUNGEON_VIEW.outline;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.translate(0, -iconLift - 14);
    ctx.fillStyle = DUNGEON_VIEW.outline;
    ctx.globalAlpha = 0.82;
    ctx.beginPath();
    ctx.arc(0, 0, icon + 7, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = open ? 1 : 0.6;
    GlyphRenderer.draw(ctx, glyph, icon * 0.72, { color: '#ffffff', lineWidth: 2.5 });
    ctx.restore();
  }

  static doorLabel(ctx, { x, type }, simple) {
    DungeonProps.label(ctx, TutorialText.pick(ROOM_TYPES[type].name, simple), x, 24);
  }

  static arch(ctx, half, height) {
    ctx.beginPath();
    ctx.moveTo(-half, 0);
    ctx.lineTo(-half, -height + half);
    ctx.arc(0, -height + half, half, Math.PI, TAU);
    ctx.lineTo(half, 0);
    ctx.closePath();
  }

  static exit(ctx, { time, opening, progress }) {
    const { scale, ring } = DUNGEON_VIEW.exit;
    const spot = DUNGEON_ROOM.exit;
    WorldPortal.render(ctx, spot, scale * (1 - (1 - opening) ** 3), time, 'leave');
    if (opening === 1) GateRenderer.ring(ctx, spot, progress, '#bdf7ec', ring);
  }

  static exitLabel(ctx, simple) {
    const { x, y } = DUNGEON_ROOM.exit;
    DungeonProps.label(ctx, TutorialText.pick(DUNGEON_TEXT.leave, simple), x, y + 66);
  }

  static prompt(ctx, entry, simple) {
    const { x, y } = DUNGEON_ROOM.prize;
    DungeonProps.label(ctx, TutorialText.pick(entry, simple, TutorialText.values()), x, y + 78, DUNGEON_VIEW.door.label);
  }

  static chest(ctx, { x, y }, looted, time) {
    const { chest } = CAMP_RULES;
    CampRenderer.chest(ctx, { x: x - chest.x, y: y - chest.y, status: looted ? 'opened' : 'cleared' }, time);
  }

  static spring(ctx, { x, y }, used, time) {
    const { radius, stone, stoneEdge, water, shine, dry } = DUNGEON_VIEW.spring;
    ctx.save();
    ctx.translate(x, y);
    if (!used) GroundLight.render(ctx, 0, 0, radius * 1.5, { color: water, opacity: 0.5 });
    ctx.lineWidth = 4;
    ctx.strokeStyle = stoneEdge;
    ctx.fillStyle = stone;
    ctx.beginPath();
    ctx.ellipse(0, 4, radius, radius * 0.72, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = used ? dry : water;
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 0.76, radius * 0.5, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    if (!used) {
      ctx.strokeStyle = shine;
      ctx.lineWidth = 2;
      for (let index = 0; index < 3; index++) {
        const wave = (time * 0.4 + index / 3) % 1;
        ctx.globalAlpha = 1 - wave;
        ctx.beginPath();
        ctx.ellipse(0, 0, radius * 0.7 * wave, radius * 0.45 * wave, 0, 0, TAU);
        ctx.stroke();
      }
      ctx.fillStyle = shine;
      for (let index = 0; index < 7; index++) {
        const lift = (time * 0.5 + index / 7) % 1;
        ctx.globalAlpha = Math.sin(lift * Math.PI);
        ctx.beginPath();
        ctx.arc(Math.sin(index * 2.4) * radius * 0.55, -lift * 62, 2.6, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  static captive(ctx, { x, y }, { open, freedAge, time }) {
    const { radius, body, cloth, ink, cage, cageEdge, width, height, bars } = DUNGEON_VIEW.captive;
    const gone = freedAge === null ? 0 : Math.min(1, Math.max(0, freedAge - 1.6) / 0.6);
    const hop = freedAge !== null ? Math.abs(Math.sin(time * 7)) * 9 : Math.sin(time * 2) * 1.5;
    if (gone < 1) {
      ctx.save();
      ctx.globalAlpha *= 1 - gone;
      ctx.translate(x, y - hop);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3;
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = cloth;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0.25, Math.PI - 0.25);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = ink;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(side * 7, -4, 2.6, 0, TAU);
        ctx.fill();
      }
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (freedAge !== null) ctx.arc(0, -2, 5, 0.2, Math.PI - 0.2);
      else ctx.arc(0, 5, 4, Math.PI + 0.3, TAU - 0.3);
      ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    ctx.translate(x, y + 34);
    ctx.lineCap = 'round';
    const spread = freedAge === null ? 0 : Math.min(1, freedAge / 0.25);
    for (const [color, line] of [[cageEdge, 8], [cage, 4]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = line;
      ctx.beginPath();
      ctx.ellipse(0, 0, width / 2, 13, 0, 0, TAU);
      ctx.stroke();
      ctx.globalAlpha = 1 - spread;
      if (spread < 1) {
        for (let bar = 0; bar < bars; bar++) {
          const at = (bar / (bars - 1) - 0.5) * width;
          ctx.beginPath();
          ctx.moveTo(at, 0);
          ctx.quadraticCurveTo(at, -height * 0.8, at * 0.2, -height);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    }
    if (open && freedAge === null) GroundLight.render(ctx, 0, -20, 60 + Math.sin(time * 3) * 4, { color: '#fff2c8', opacity: 0.35 });
    ctx.restore();
  }

  static rankBadge(ctx, rank, x, y, size) {
    const { name, color } = DUNGEON_RANKS[rank];
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.strokeStyle = DUNGEON_VIEW.outline;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let index = 0; index < 8; index++) {
      const reach = (index % 2 ? 0.84 : 1) * size * 0.55;
      ctx.lineTo(Math.cos((index / 8) * TAU) * reach, Math.sin((index / 8) * TAU) * reach);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = DUNGEON_VIEW.outline;
    ctx.font = `bold ${Math.round(size * 0.56)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(name, 0, 1);
    ctx.restore();
  }
}
