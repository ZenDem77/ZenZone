import { CONFIG } from '../data/config.js';

export class GameMap {
  constructor({ width, height, gridSize, obstacles }) {
    this.width = width;
    this.height = height;
    this.gridSize = gridSize;
    this.obstacles = obstacles;
  }

  get center() {
    return { x: this.width / 2, y: this.height / 2 };
  }

  resolveCircle(entity) {
    for (const obstacle of this.obstacles) this.pushOutOfRect(entity, obstacle);
    entity.x = Math.min(Math.max(entity.x, entity.radius), this.width - entity.radius);
    entity.y = Math.min(Math.max(entity.y, entity.radius), this.height - entity.radius);
  }

  blocksCircle(circle) {
    const outside = circle.x < 0 || circle.y < 0 || circle.x > this.width || circle.y > this.height;
    return outside || this.obstacles.some((rect) => {
      const closestX = Math.min(Math.max(circle.x, rect.x), rect.x + rect.width);
      const closestY = Math.min(Math.max(circle.y, rect.y), rect.y + rect.height);
      return Math.hypot(circle.x - closestX, circle.y - closestY) < circle.radius;
    });
  }

  blocksEntity(circle) {
    const { x, y, radius } = circle;
    const outside = x < radius || y < radius || x > this.width - radius || y > this.height - radius;
    return outside || this.blocksCircle(circle);
  }

  pushOutOfRect(entity, rect) {
    const closestX = Math.min(Math.max(entity.x, rect.x), rect.x + rect.width);
    const closestY = Math.min(Math.max(entity.y, rect.y), rect.y + rect.height);
    const dx = entity.x - closestX;
    const dy = entity.y - closestY;
    const distance = Math.hypot(dx, dy);
    if (distance >= entity.radius) return;

    if (distance > 0) {
      const push = entity.radius - distance;
      entity.x += (dx / distance) * push;
      entity.y += (dy / distance) * push;
      return;
    }

    const exits = [
      { axis: 'x', value: rect.x - entity.radius, cost: entity.x - rect.x },
      { axis: 'x', value: rect.x + rect.width + entity.radius, cost: rect.x + rect.width - entity.x },
      { axis: 'y', value: rect.y - entity.radius, cost: entity.y - rect.y },
      { axis: 'y', value: rect.y + rect.height + entity.radius, cost: rect.y + rect.height - entity.y },
    ];
    const nearest = exits.reduce((best, exit) => (exit.cost < best.cost ? exit : best));
    entity[nearest.axis] = nearest.value;
  }

  render(ctx, camera) {
    const { theme } = CONFIG;
    const view = camera.visibleBounds();

    ctx.fillStyle = theme.outOfBounds;
    ctx.fillRect(view.left, view.top, view.right - view.left, view.bottom - view.top);
    ctx.fillStyle = theme.mapFloor;
    ctx.fillRect(0, 0, this.width, this.height);

    this.renderGrid(ctx, view);

    ctx.fillStyle = theme.obstacle;
    ctx.strokeStyle = theme.outline;
    ctx.lineWidth = 4;
    for (const obstacle of this.obstacles) {
      ctx.fillRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
      ctx.strokeRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
    }

    ctx.strokeRect(0, 0, this.width, this.height);
  }

  renderGrid(ctx, view) {
    const startX = Math.max(0, Math.floor(view.left / this.gridSize) * this.gridSize);
    const endX = Math.min(this.width, view.right);
    const startY = Math.max(0, Math.floor(view.top / this.gridSize) * this.gridSize);
    const endY = Math.min(this.height, view.bottom);

    ctx.strokeStyle = CONFIG.theme.gridLine;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = startX; x <= endX; x += this.gridSize) {
      ctx.moveTo(x, Math.max(0, view.top));
      ctx.lineTo(x, endY);
    }
    for (let y = startY; y <= endY; y += this.gridSize) {
      ctx.moveTo(Math.max(0, view.left), y);
      ctx.lineTo(endX, y);
    }
    ctx.stroke();
  }
}
