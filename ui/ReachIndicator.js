import { CONFIG } from '../data/config.js';

export class ReachIndicator {
  constructor() {
    this.settings = CONFIG.classAttacks.ranged.reachIndicator;
    this.arrow = CONFIG.classAttacks.ranged.arrow;
    this.visibility = 0;
  }

  reset() {
    this.visibility = 0;
  }

  applies(player) {
    return Boolean(player?.bow) && player.classDef.id === 'ranged';
  }

  update(dt, player, clock) {
    if (!this.applies(player)) {
      this.visibility = 0;
      return;
    }
    const hidden = !player.alive || player.isStaggered(clock);
    const step = dt / this.settings.fadeDuration;
    this.visibility = Math.min(1, Math.max(0, this.visibility + (hidden ? -step : step)));
  }

  path(player, world) {
    const { probeStep } = this.settings;
    const angle = player.aimAngle;
    const direction = { x: Math.cos(angle), y: Math.sin(angle) };
    const spawn = player.bow.arrowSpawn(player.x, player.y, angle);
    const spawnDistance = Math.hypot(spawn.x - player.x, spawn.y - player.y);
    const pointAt = (distance) => ({ x: player.x + direction.x * distance, y: player.y + direction.y * distance });
    const fullEnd = spawnDistance + this.arrow.arrowMaxRange;
    let end = spawnDistance;
    for (let distance = spawnDistance; distance <= fullEnd; distance = Math.min(fullEnd, distance + probeStep)) {
      if (world.map.blocksCircle({ ...pointAt(distance), radius: this.arrow.radius })) break;
      end = distance;
      if (distance === fullEnd) break;
    }
    return { direction, pointAt, spawnDistance, start: player.bow.settings.radius, end };
  }

  crossesEnemy(path, world) {
    if (!this.settings.reachIndicatorEnemyHighlight) return false;
    const from = path.pointAt(path.spawnDistance);
    const length = path.end - path.spawnDistance;
    return world.enemies.some((enemy) => {
      if (!enemy.alive) return false;
      const along = Math.min(Math.max((enemy.x - from.x) * path.direction.x + (enemy.y - from.y) * path.direction.y, 0), length);
      const closest = { x: from.x + path.direction.x * along, y: from.y + path.direction.y * along };
      return Math.hypot(enemy.x - closest.x, enemy.y - closest.y) < enemy.radius + this.arrow.radius;
    });
  }

  drawState(bow, clock) {
    const { restOpacity, drawnOpacity, marker } = this.settings;
    const between = (from, to, amount) => from + (to - from) * amount;
    const state = { opacity: restOpacity, bracket: marker.bracketOpen, flash: false };
    if (bow.cycleStart === null) return state;
    if (bow.drawing) {
      const pull = Math.min(1, Math.max(0, (clock - bow.cycleStart) / (bow.drawEnd - bow.cycleStart)));
      return { opacity: between(restOpacity, drawnOpacity, pull), bracket: between(marker.bracketOpen, marker.bracketClosed, pull), flash: false };
    }
    if (clock >= bow.drawEnd && clock < bow.releaseEnd) {
      const progress = (clock - bow.drawEnd) / (bow.releaseEnd - bow.drawEnd);
      return {
        opacity: between(drawnOpacity, restOpacity, progress),
        bracket: between(marker.bracketClosed, marker.bracketOpen, progress),
        flash: clock < bow.drawEnd + marker.flashDuration,
      };
    }
    return state;
  }

  render(ctx, player, world, clock) {
    if (!this.applies(player) || this.visibility <= 0) return;
    const path = this.path(player, world);
    const color = this.crossesEnemy(path, world) ? this.settings.enemyColor : this.settings.color;
    const state = this.drawState(player.bow, clock);
    ctx.save();
    ctx.strokeStyle = color;
    if (this.settings.showReachCircle) this.renderCircle(ctx, player, path);
    this.renderLine(ctx, path, state.opacity);
    const markerOpacity = state.flash ? this.settings.marker.flashOpacity : state.opacity;
    this.renderMarker(ctx, path.pointAt(path.end), path.direction, state.bracket, markerOpacity);
    ctx.restore();
  }

  renderCircle(ctx, player, path) {
    const { circle } = this.settings;
    ctx.globalAlpha = circle.opacity * this.visibility;
    ctx.lineWidth = circle.lineWidth;
    ctx.beginPath();
    ctx.arc(player.x, player.y, path.spawnDistance + this.arrow.arrowMaxRange, 0, Math.PI * 2);
    ctx.stroke();
  }

  lineOpacity(distance, path, baseOpacity) {
    const { restOpacity, endOpacity } = this.settings;
    const fadeStart = path.spawnDistance + this.arrow.cruiseDistance;
    const fadeEnd = path.spawnDistance + this.arrow.arrowMaxRange;
    if (distance <= fadeStart) return baseOpacity;
    const progress = Math.min(1, (distance - fadeStart) / (fadeEnd - fadeStart));
    return baseOpacity * (1 + (endOpacity / restOpacity - 1) * progress);
  }

  renderLine(ctx, path, baseOpacity) {
    const { lineWidth, dashLength, gapLength } = this.settings;
    ctx.lineWidth = lineWidth;
    for (let from = path.start; from < path.end; from += dashLength + gapLength) {
      const to = Math.min(path.end, from + dashLength);
      const a = path.pointAt(from);
      const b = path.pointAt(to);
      ctx.globalAlpha = this.lineOpacity((from + to) / 2, path, baseOpacity) * this.visibility;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }

  renderMarker(ctx, point, direction, bracketSpan, opacity) {
    const { size, lineWidth, bracketArm } = this.settings.marker;
    const half = size / 2;
    const reach = bracketSpan / 2;
    ctx.globalAlpha = opacity * this.visibility;
    ctx.lineWidth = lineWidth;
    ctx.save();
    ctx.translate(point.x, point.y);
    ctx.rotate(Math.atan2(direction.y, direction.x));
    ctx.beginPath();
    ctx.moveTo(half, 0);
    ctx.lineTo(0, half);
    ctx.lineTo(-half, 0);
    ctx.lineTo(0, -half);
    ctx.closePath();
    ctx.stroke();
    for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      ctx.beginPath();
      ctx.moveTo(sx * reach, sy * (reach - bracketArm));
      ctx.lineTo(sx * reach, sy * reach);
      ctx.lineTo(sx * (reach - bracketArm), sy * reach);
      ctx.stroke();
    }
    ctx.restore();
  }
}
