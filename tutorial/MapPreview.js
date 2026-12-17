import { CONFIG } from '../data/config.js';
import { ENEMY_SPAWNS, ENEMY_TIERS } from '../data/enemies.js';
import { GameMap } from '../world/GameMap.js';
import { WaterSystem } from '../systems/WaterSystem.js';

export class MapPreview {
  constructor() {
    this.map = new GameMap(CONFIG.map);
    this.ponds = new WaterSystem(this.map, CONFIG.map).ponds;
    const inset = ENEMY_SPAWNS.legendCornerInset;
    const { width, height } = this.map;
    this.corners = [
      { x: inset, y: inset },
      { x: width - inset, y: inset },
      { x: inset, y: height - inset },
      { x: width - inset, y: height - inset },
    ];
    this.found = this.corners.map(() => false);
    this.rect = null;
    this.scale = 1;
  }

  get settings() {
    return CONFIG.tutorial.mapPreview;
  }

  get foundCount() {
    return this.found.filter(Boolean).length;
  }

  reset() {
    this.found = this.corners.map(() => false);
  }

  place(top) {
    const { width, height, padding } = this.settings;
    const x = (CONFIG.canvas.width - width) / 2;
    const y = Math.max(this.settings.top, top);
    this.rect = { x, y, width, height };
    this.scale = Math.min((width - padding * 2) / this.map.width, (height - padding * 2) / this.map.height);
    this.origin = {
      x: x + (width - this.map.width * this.scale) / 2,
      y: y + (height - this.map.height * this.scale) / 2,
    };
  }

  toScreen(point) {
    return { x: this.origin.x + point.x * this.scale, y: this.origin.y + point.y * this.scale };
  }

  contains(point) {
    const { rect } = this;
    return Boolean(rect) && point.x >= rect.x && point.x <= rect.x + rect.width && point.y >= rect.y && point.y <= rect.y + rect.height;
  }

  cornerAt(point) {
    if (!this.rect) return -1;
    return this.corners.findIndex((corner) => {
      const screen = this.toScreen(corner);
      return Math.hypot(point.x - screen.x, point.y - screen.y) <= this.settings.cornerHitRadius;
    });
  }

  click(point) {
    const index = this.cornerAt(point);
    if (index >= 0) this.found[index] = true;
    return index >= 0;
  }

  nextCornerPoint() {
    const index = this.found.indexOf(false);
    return index >= 0 && this.rect ? this.toScreen(this.corners[index]) : null;
  }

  render(ctx, mouse, time, { showCorners }) {
    const settings = this.settings;
    const minimap = CONFIG.minimap;
    const { rect } = this;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(rect.x, rect.y, rect.width, rect.height, settings.radius);
    ctx.globalAlpha = minimap.backgroundAlpha;
    ctx.fillStyle = minimap.background;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.lineWidth = minimap.borderWidth;
    ctx.strokeStyle = minimap.border;
    ctx.stroke();
    const corner = this.toScreen({ x: 0, y: 0 });
    ctx.globalAlpha = minimap.floorAlpha;
    ctx.fillStyle = minimap.floor;
    ctx.fillRect(corner.x, corner.y, this.map.width * this.scale, this.map.height * this.scale);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = minimap.mapEdge;
    ctx.lineWidth = minimap.mapEdgeWidth;
    ctx.strokeRect(corner.x, corner.y, this.map.width * this.scale, this.map.height * this.scale);
    this.renderPonds(ctx);
    ctx.fillStyle = minimap.obstacle;
    for (const obstacle of this.map.obstacles) {
      const point = this.toScreen(obstacle);
      ctx.fillRect(point.x, point.y, obstacle.width * this.scale, obstacle.height * this.scale);
    }
    this.renderEntrance(ctx);
    if (showCorners) this.renderCorners(ctx, mouse, time);
    const center = this.toScreen(this.map.center);
    ctx.fillStyle = settings.playerColor;
    ctx.beginPath();
    ctx.arc(center.x, center.y, minimap.playerDotSize / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  renderPonds(ctx) {
    ctx.fillStyle = CONFIG.water.minimapColor;
    for (const pond of this.ponds) {
      ctx.beginPath();
      pond.outline().forEach((point, index) => {
        const screen = this.toScreen(point);
        if (index === 0) ctx.moveTo(screen.x, screen.y);
        else ctx.lineTo(screen.x, screen.y);
      });
      ctx.closePath();
      ctx.fill();
    }
  }

  renderEntrance(ctx) {
    const minimap = CONFIG.minimap;
    const point = this.toScreen(CONFIG.map.bossEntrance);
    MapPreview.polygon(ctx, point.x, point.y, minimap.entranceSize, CONFIG.boss.sides, Math.PI / CONFIG.boss.sides);
    ctx.fillStyle = this.settings.entranceColor;
    ctx.fill();
    ctx.strokeStyle = minimap.entranceOutline;
    ctx.lineWidth = minimap.entranceOutlineWidth;
    ctx.stroke();
  }

  renderCorners(ctx, mouse, time) {
    const settings = this.settings;
    const zone = CONFIG.water.placement.legendCornerZone * this.scale;
    const hovered = this.cornerAt(mouse);
    this.corners.forEach((corner, index) => {
      const point = this.toScreen(corner);
      const found = this.found[index];
      const zoneX = corner.x < this.map.width / 2 ? this.origin.x : this.origin.x + this.map.width * this.scale - zone;
      const zoneY = corner.y < this.map.height / 2 ? this.origin.y : this.origin.y + this.map.height * this.scale - zone;
      if (found || index === hovered) {
        ctx.globalAlpha = settings.zoneOpacity * (found ? 1 : 0.6);
        ctx.fillStyle = found ? settings.foundColor : settings.cornerColor;
        ctx.fillRect(zoneX, zoneY, zone, zone);
        ctx.globalAlpha = 1;
      }
      if (!found) return;
      const pulse = 1 + 0.08 * Math.sin(time * 4 + index);
      MapPreview.polygon(ctx, point.x, point.y, settings.cornerRadius * 0.5 * pulse, ENEMY_TIERS.legend.sides, -Math.PI / 2);
      ctx.fillStyle = ENEMY_TIERS.legend.color;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = CONFIG.theme.outline;
      ctx.stroke();
    });
  }

  static polygon(ctx, x, y, radius, sides, rotation) {
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const angle = rotation + (i * Math.PI * 2) / sides;
      const vx = x + Math.cos(angle) * radius;
      const vy = y + Math.sin(angle) * radius;
      if (i === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
  }
}
