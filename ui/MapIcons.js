import { CONFIG } from '../data/config.js';
import { DUNGEON_RANKS } from '../data/dungeons.js';
import { STORY_FLOWER } from '../data/storyQuest.js';
import { StoryFlower } from '../render/StoryFlower.js';

const TAU = Math.PI * 2;

export class MapIcons {
  static get colors() {
    return CONFIG.worldMap.icons;
  }

  static draw(ctx, type, x, y, size, options = {}) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    ctx.lineJoin = 'round';
    ctx.lineWidth = 0.22;
    ctx.strokeStyle = MapIcons.colors.outline;
    MapIcons[type](ctx, options);
    ctx.restore();
  }

  static fillShape(ctx, color, points) {
    ctx.beginPath();
    points.forEach(([x, y], index) => (index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.fill();
  }

  static player(ctx, { angle = 0 }) {
    ctx.rotate(angle + Math.PI / 2);
    MapIcons.fillShape(ctx, MapIcons.colors.player, [[0, -1.1], [0.8, 0.85], [0, 0.4], [-0.8, 0.85]]);
  }

  static entrance(ctx) {
    const { portal, portalEdge } = MapIcons.colors;
    const { sides } = CONFIG.boss;
    const points = Array.from({ length: sides }, (_, index) => {
      const angle = ((index + 0.5) * TAU) / sides;
      return [Math.cos(angle), Math.sin(angle)];
    });
    MapIcons.fillShape(ctx, portalEdge, points);
    MapIcons.fillShape(ctx, portal, points.map(([x, y]) => [x * 0.7, y * 0.7]));
  }

  static waypoint(ctx, { unlocked = false }) {
    const { waypoint, waypointCore, locked } = MapIcons.colors;
    MapIcons.fillShape(ctx, unlocked ? waypoint : locked, [[0, -1.25], [0.8, 0], [0, 1.25], [-0.8, 0]]);
    ctx.fillStyle = unlocked ? waypointCore : MapIcons.colors.lockedCore;
    ctx.beginPath();
    ctx.moveTo(0, -0.62);
    ctx.lineTo(0.36, 0);
    ctx.lineTo(0, 0.62);
    ctx.lineTo(-0.36, 0);
    ctx.fill();
  }

  static chime(ctx) {
    const { chime, chimeEdge } = MapIcons.colors;
    MapIcons.fillShape(ctx, chimeEdge, Array.from({ length: 8 }, (_, index) => {
      const reach = index % 2 ? 0.45 : 1.3;
      return [Math.cos((index / 8) * TAU) * reach, Math.sin((index / 8) * TAU) * reach];
    }));
    ctx.fillStyle = chime;
    ctx.beginPath();
    ctx.arc(0, 0, 0.42, 0, TAU);
    ctx.fill();
  }

  static waystone(ctx) {
    const { waystone, waystoneCore } = MapIcons.colors;
    MapIcons.fillShape(ctx, waystone, [[-0.1, -1.25], [0.75, -0.4], [0.55, 0.7], [0, 1.15], [-0.7, 0.5], [-0.75, -0.5]]);
    ctx.fillStyle = waystoneCore;
    ctx.beginPath();
    ctx.arc(0, 0, 0.3, 0, TAU);
    ctx.fill();
  }

  static camp(ctx, { status = 'held' }) {
    const { camp, campDone, cloth } = MapIcons.colors;
    MapIcons.fillShape(ctx, status === 'held' ? camp : campDone, [[0, -1], [1.1, 0.85], [-1.1, 0.85]]);
    ctx.fillStyle = cloth;
    ctx.beginPath();
    ctx.moveTo(0, -0.05);
    ctx.lineTo(0.42, 0.85);
    ctx.lineTo(-0.42, 0.85);
    ctx.fill();
    if (status === 'cleared') MapIcons.fillShape(ctx, MapIcons.colors.chest, [[0.45, -1.1], [1.35, -1.1], [1.35, -0.35], [0.45, -0.35]]);
  }

  static settlement(ctx, { kind = 'village', known = true, asking = 0 }) {
    MapIcons.town(ctx, kind, known);
    if (known && asking > 0) MapIcons.fillShape(ctx, MapIcons.colors.quest, [[1.2, -1.75], [1.75, -1.1], [1.2, -0.45], [0.65, -1.1]]);
  }

  static town(ctx, kind, known) {
    const { town, townRoof, locked, lockedCore } = MapIcons.colors;
    const wall = known ? town : lockedCore;
    const roof = known ? townRoof : locked;
    if (kind === 'kingdom') {
      MapIcons.fillShape(ctx, wall, [[-1.2, 1], [-1.2, -0.9], [-0.7, -0.9], [-0.7, -0.4], [-0.3, -0.4], [-0.3, -0.9], [0.3, -0.9], [0.3, -0.4], [0.7, -0.4], [0.7, -0.9], [1.2, -0.9], [1.2, 1]]);
      MapIcons.fillShape(ctx, roof, [[-0.35, 1], [-0.35, 0.25], [0.35, 0.25], [0.35, 1]]);
      return;
    }
    MapIcons.fillShape(ctx, wall, [[-0.8, 1], [-0.8, -0.1], [0.8, -0.1], [0.8, 1]]);
    MapIcons.fillShape(ctx, roof, [[-1.2, 0], [0, -1.15], [1.2, 0]]);
  }

  static quest(ctx, { ready = false, tracked = true, story = false, petals = 0 }) {
    if (story) {
      StoryFlower.render(ctx, 0, 0, STORY_FLOWER.map, { petals, ready });
      return;
    }
    const { quest, questReady, questIdle, gateInk } = MapIcons.colors;
    MapIcons.fillShape(ctx, ready ? questReady : tracked ? quest : questIdle, [[0, -1.35], [1.05, -0.2], [0, 1.35], [-1.05, -0.2]]);
    ctx.fillStyle = gateInk;
    ctx.font = `bold 1.4px ${CONFIG.theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ready ? '?' : '!', 0, -0.1);
  }

  static gate(ctx, { rank = 'A', extra = false }) {
    const { name, color } = DUNGEON_RANKS[rank];
    if (extra) {
      MapIcons.fillShape(ctx, MapIcons.colors.gateInk, Array.from({ length: 32 }, (_, index) => {
        const reach = [1.5, 1.8, 1.8, 1.5][index % 4];
        return [Math.cos((index / 32) * TAU) * reach, Math.sin((index / 32) * TAU) * reach];
      }));
    }
    MapIcons.fillShape(ctx, color, Array.from({ length: 8 }, (_, index) => {
      const reach = index % 2 ? 0.95 : 1.3;
      return [Math.cos((index / 8) * TAU) * reach, Math.sin((index / 8) * TAU) * reach];
    }));
    ctx.fillStyle = MapIcons.colors.gateInk;
    ctx.font = `bold 1.75px ${CONFIG.theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(name, 0, 0.08);
  }

  static pin(ctx) {
    const { pin, cloth } = MapIcons.colors;
    ctx.beginPath();
    ctx.moveTo(0, 0.1);
    ctx.quadraticCurveTo(-1, -1, -0.8, -1.5);
    ctx.arc(0, -1.6, 0.8, Math.PI, 0);
    ctx.quadraticCurveTo(1, -1, 0, 0.1);
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = pin;
    ctx.fill();
    ctx.fillStyle = cloth;
    ctx.beginPath();
    ctx.arc(0, -1.55, 0.34, 0, TAU);
    ctx.fill();
  }
}
