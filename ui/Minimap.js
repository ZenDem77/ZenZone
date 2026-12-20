import { CONFIG } from '../data/config.js';

export class Minimap {
  constructor(viewWidth) {
    const settings = CONFIG.minimap;
    this.settings = settings;
    this.radius = settings.diameter / 2;
    this.centerX = settings.margin + this.radius;
    this.centerY = settings.margin + this.radius;
    this.scale = settings.diameter / (viewWidth * settings.minimapViewScale);
    this.worldRadius = this.radius / this.scale;
  }

  toScreen(origin, x, y) {
    return {
      x: this.centerX + (x - origin.x) * this.scale,
      y: this.centerY + (y - origin.y) * this.scale,
    };
  }

  entrancePoint(player, entrance) {
    const point = this.toScreen(player, entrance.x, entrance.y);
    const inside = Math.hypot(point.x - this.centerX, point.y - this.centerY) <= this.radius - this.settings.entranceSize;
    return inside ? point : null;
  }

  render(ctx, { player, enemies, map, entrance, camera }) {
    const { settings } = this;
    ctx.save();
    ctx.beginPath();
    ctx.arc(this.centerX, this.centerY, this.radius, 0, Math.PI * 2);
    ctx.globalAlpha = settings.backgroundAlpha;
    ctx.fillStyle = settings.background;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.clip();

    this.renderMapArea(ctx, player, map);
    this.renderPonds(ctx, player, map);
    this.renderObstacles(ctx, player, map);
    this.renderEntrance(ctx, player, entrance);
    this.renderEnemies(ctx, player, enemies);
    this.renderCameraView(ctx, player, camera);
    this.renderPlayer(ctx);
    ctx.restore();

    ctx.beginPath();
    ctx.arc(this.centerX, this.centerY, this.radius, 0, Math.PI * 2);
    ctx.strokeStyle = settings.border;
    ctx.lineWidth = settings.borderWidth;
    ctx.stroke();
  }

  renderPonds(ctx, player, map) {
    ctx.fillStyle = CONFIG.water.minimapColor;
    for (const pond of map.ponds) {
      ctx.beginPath();
      pond.outline().forEach((point, index) => {
        const screen = this.toScreen(player, point.x, point.y);
        if (index === 0) ctx.moveTo(screen.x, screen.y);
        else ctx.lineTo(screen.x, screen.y);
      });
      ctx.closePath();
      ctx.fill();
    }
  }

  renderMapArea(ctx, player, map) {
    const { settings } = this;
    const corner = this.toScreen(player, 0, 0);
    const width = map.width * this.scale;
    const height = map.height * this.scale;
    ctx.globalAlpha = settings.floorAlpha;
    ctx.fillStyle = settings.floor;
    ctx.fillRect(corner.x, corner.y, width, height);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = settings.mapEdge;
    ctx.lineWidth = settings.mapEdgeWidth;
    ctx.strokeRect(corner.x, corner.y, width, height);
  }

  renderObstacles(ctx, player, map) {
    ctx.fillStyle = this.settings.obstacle;
    for (const obstacle of map.obstacles) {
      const corner = this.toScreen(player, obstacle.x, obstacle.y);
      ctx.fillRect(corner.x, corner.y, obstacle.width * this.scale, obstacle.height * this.scale);
    }
  }

  renderEntrance(ctx, player, entrance) {
    if (!entrance) return;
    const { settings } = this;
    const point = this.toScreen(player, entrance.x, entrance.y);
    const size = settings.entranceSize;
    const sides = CONFIG.boss.sides;
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const angle = (i * Math.PI * 2) / sides + Math.PI / sides;
      const vx = point.x + Math.cos(angle) * size;
      const vy = point.y + Math.sin(angle) * size;
      if (i === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
    ctx.fillStyle = settings.entrance;
    ctx.fill();
    ctx.strokeStyle = settings.entranceOutline;
    ctx.lineWidth = settings.entranceOutlineWidth;
    ctx.stroke();
  }

  renderEnemies(ctx, player, enemies) {
    const { enemyDotRadius } = this.settings;
    for (const enemy of enemies) {
      if (Math.hypot(enemy.x - player.x, enemy.y - player.y) > this.worldRadius) continue;
      const point = this.toScreen(player, enemy.x, enemy.y);
      ctx.fillStyle = enemy.tier.color;
      ctx.beginPath();
      ctx.arc(point.x, point.y, enemyDotRadius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  renderCameraView(ctx, player, camera) {
    const corner = this.toScreen(player, camera.x, camera.y);
    ctx.strokeStyle = this.settings.viewOutline;
    ctx.lineWidth = this.settings.viewOutlineWidth;
    ctx.strokeRect(corner.x, corner.y, camera.viewWidth * this.scale, camera.viewHeight * this.scale);
  }

  renderPlayer(ctx) {
    ctx.fillStyle = this.settings.player;
    ctx.beginPath();
    ctx.arc(this.centerX, this.centerY, this.settings.playerDotSize / 2, 0, Math.PI * 2);
    ctx.fill();
  }
}
