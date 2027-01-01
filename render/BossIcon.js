import { BOSS_ICON, BOSS_ICONS } from '../data/bossIcons.js';
import { CONFIG } from '../data/config.js';
import { DUNGEON_TIERS } from '../data/enemies.js';
import { Boss } from '../entities/Boss.js';
import { DungeonSpawner } from '../systems/DungeonSpawner.js';
import { KiyoHeadArt } from './kiyo/KiyoHeadArt.js';

export class BossIcon {
  static sitters = new Map();

  static nameOf(id) {
    return id === 'zen' ? CONFIG.boss.name : BOSS_ICONS[id].name ?? DUNGEON_TIERS[id].name;
  }

  static sitter(id) {
    const { sitters } = BossIcon;
    if (!sitters.has(id)) sitters.set(id, BossIcon.create(id));
    return sitters.get(id);
  }

  static create(id) {
    const { difficulty, level } = BOSS_ICON;
    const spot = { x: 0, y: 0 };
    const boss = id === 'zen'
      ? new Boss(spot.x, spot.y, difficulty)
      : DungeonSpawner.create(id, spot, level, { difficulty, settings: CONFIG.difficulty.levels[difficulty - 1] });
    boss.angle = Math.PI / 2;
    boss.renderStatus = () => {};
    return boss;
  }

  static figure(ctx, { kind, turn, radius }) {
    if (kind === 'kiyo') KiyoHeadArt.draw(ctx, { x: 0, y: 0, angle: turn, radius });
    else BossIcon.sitter(kind).render(ctx, 0);
  }

  static render(ctx, id, x, y, size = BOSS_ICON.size) {
    const icon = BOSS_ICONS[id];
    const { size: whole, radius, line, back, edge, tint } = BOSS_ICON;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / whole, size / whole);
    ctx.beginPath();
    ctx.roundRect(0, 0, whole, whole, radius);
    ctx.save();
    ctx.fillStyle = back;
    ctx.fill();
    ctx.fillStyle = `${icon.color}${tint}`;
    ctx.fill();
    ctx.clip();
    ctx.translate(icon.x, icon.y);
    ctx.scale(icon.scale, icon.scale);
    BossIcon.figure(ctx, icon);
    ctx.restore();
    ctx.strokeStyle = edge;
    ctx.lineWidth = line;
    ctx.beginPath();
    ctx.roundRect(0, 0, whole, whole, radius);
    ctx.stroke();
    ctx.restore();
  }
}
