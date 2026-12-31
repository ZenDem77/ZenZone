import { CONFIG } from '../data/config.js';
import { RectIndex } from '../world/RectIndex.js';

export class PathfindingSystem {
  constructor(map) {
    this.map = map;
    this.settings = CONFIG.pathfinding;
    this.cell = this.settings.cellSize;
    this.cols = Math.ceil(map.width / this.cell);
    this.rows = Math.ceil(map.height / this.cell);
    this.grids = new Map();
    this.edged = null;
    this.edges = null;
  }

  refresh() {
    this.grids.clear();
  }

  clearance(radius) {
    const { padding, radiusBucket } = this.settings;
    return Math.ceil((radius + padding) / radiusBucket) * radiusBucket;
  }

  grid(radius) {
    const clearance = this.clearance(radius);
    if (this.grids.has(clearance)) return this.grids.get(clearance);
    const blocked = new Uint8Array(this.cols * this.rows);
    const solid = new RectIndex(this.map.obstacles, this.cell, clearance);
    const { width, height } = this.map;
    for (let row = 0; row < this.rows; row++) {
      for (let col = 0; col < this.cols; col++) {
        const { x, y } = this.cellCenter(col, row);
        const outside = x < clearance || y < clearance || x > width - clearance || y > height - clearance;
        const hit = outside || solid.near({ x, y }).some((rect) => {
          const dx = x - Math.min(Math.max(x, rect.x), rect.x + rect.width);
          const dy = y - Math.min(Math.max(y, rect.y), rect.y + rect.height);
          return Math.hypot(dx, dy) < clearance;
        });
        blocked[row * this.cols + col] = hit ? 1 : 0;
      }
    }
    const grid = { blocked, clearance };
    this.grids.set(clearance, grid);
    return grid;
  }

  cellCenter(col, row) {
    return { x: (col + 0.5) * this.cell, y: (row + 0.5) * this.cell };
  }

  cellOf(point) {
    const col = Math.min(this.cols - 1, Math.max(0, Math.floor(point.x / this.cell)));
    const row = Math.min(this.rows - 1, Math.max(0, Math.floor(point.y / this.cell)));
    return row * this.cols + col;
  }

  clearPath(from, to, radius) {
    const { obstacles } = this.map;
    const edges = this.edgesOf(obstacles);
    const left = Math.min(from.x, to.x) - radius;
    const right = Math.max(from.x, to.x) + radius;
    const top = Math.min(from.y, to.y) - radius;
    const bottom = Math.max(from.y, to.y) + radius;
    for (let index = 0, at = 0; index < obstacles.length; index++, at += 4) {
      if (edges[at] > right || edges[at + 1] > bottom || edges[at + 2] < left || edges[at + 3] < top) continue;
      if (this.segmentHitsRect(from, to, obstacles[index], radius)) return false;
    }
    return true;
  }

  edgesOf(obstacles) {
    if (this.edged === obstacles && this.edges.length === obstacles.length * 4) return this.edges;
    this.edged = obstacles;
    this.edges = Float64Array.from(obstacles.flatMap(({ x, y, width, height }) => [x, y, x + width, y + height]));
    return this.edges;
  }

  segmentHitsRect(from, to, rect, pad) {
    const left = rect.x - pad;
    const right = rect.x + rect.width + pad;
    const top = rect.y - pad;
    const bottom = rect.y + rect.height + pad;
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    let enter = 0;
    let exit = 1;
    for (const [start, delta, min, max] of [[from.x, dx, left, right], [from.y, dy, top, bottom]]) {
      if (Math.abs(delta) < CONFIG.loop.timeEpsilon) {
        if (start < min || start > max) return false;
        continue;
      }
      const a = (min - start) / delta;
      const b = (max - start) / delta;
      enter = Math.max(enter, Math.min(a, b));
      exit = Math.min(exit, Math.max(a, b));
      if (enter > exit) return false;
    }
    return true;
  }

  nearestOpen(index, blocked) {
    if (!blocked[index]) return index;
    const col = index % this.cols;
    const row = Math.floor(index / this.cols);
    for (let ring = 1; ring <= this.settings.searchRadius; ring++) {
      let best = -1;
      let bestDistance = Infinity;
      for (let r = row - ring; r <= row + ring; r++) {
        for (let c = col - ring; c <= col + ring; c++) {
          if (r < 0 || c < 0 || r >= this.rows || c >= this.cols) continue;
          if (Math.max(Math.abs(r - row), Math.abs(c - col)) !== ring) continue;
          const candidate = r * this.cols + c;
          const distance = (r - row) ** 2 + (c - col) ** 2;
          if (!blocked[candidate] && distance < bestDistance) {
            best = candidate;
            bestDistance = distance;
          }
        }
      }
      if (best >= 0) return best;
    }
    return -1;
  }

  findPath(from, to, radius) {
    const { blocked, clearance } = this.grid(radius);
    const start = this.nearestOpen(this.cellOf(from), blocked);
    const goal = this.nearestOpen(this.cellOf(to), blocked);
    if (start < 0 || goal < 0) return null;
    const cells = this.search(start, goal, blocked);
    if (!cells) return null;
    const points = cells.map((index) => this.cellCenter(index % this.cols, Math.floor(index / this.cols)));
    if (!this.map.blocksEntity({ x: to.x, y: to.y, radius })) points.push({ x: to.x, y: to.y });
    return this.smooth(from, points, clearance);
  }

  search(start, goal, blocked) {
    const total = this.cols * this.rows;
    const cost = new Float64Array(total).fill(Infinity);
    const parent = new Int32Array(total).fill(-1);
    const closed = new Uint8Array(total);
    const goalCol = goal % this.cols;
    const goalRow = Math.floor(goal / this.cols);
    const heuristic = (index) => {
      const dx = Math.abs((index % this.cols) - goalCol);
      const dy = Math.abs(Math.floor(index / this.cols) - goalRow);
      return Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy);
    };
    const heap = [];
    cost[start] = 0;
    this.heapPush(heap, { index: start, score: heuristic(start) });
    let expanded = 0;
    while (heap.length > 0 && expanded < this.settings.maxExpanded) {
      const { index } = this.heapPop(heap);
      if (closed[index]) continue;
      if (index === goal) return this.trace(parent, goal);
      closed[index] = 1;
      expanded++;
      const col = index % this.cols;
      const row = Math.floor(index / this.cols);
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const c = col + dx;
          const r = row + dy;
          if (c < 0 || r < 0 || c >= this.cols || r >= this.rows) continue;
          const next = r * this.cols + c;
          if (blocked[next] || closed[next]) continue;
          if (dx !== 0 && dy !== 0 && (blocked[row * this.cols + c] || blocked[r * this.cols + col])) continue;
          const step = dx !== 0 && dy !== 0 ? Math.SQRT2 : 1;
          const nextCost = cost[index] + step;
          if (nextCost >= cost[next]) continue;
          cost[next] = nextCost;
          parent[next] = index;
          this.heapPush(heap, { index: next, score: nextCost + heuristic(next) });
        }
      }
    }
    return null;
  }

  trace(parent, goal) {
    const cells = [];
    for (let index = goal; index !== -1; index = parent[index]) cells.unshift(index);
    return cells.slice(1);
  }

  smooth(from, points, clearance) {
    const result = [];
    let anchor = from;
    let index = 0;
    while (index < points.length) {
      let furthest = index;
      for (let candidate = points.length - 1; candidate > index; candidate--) {
        if (this.clearPath(anchor, points[candidate], clearance)) {
          furthest = candidate;
          break;
        }
      }
      result.push(points[furthest]);
      anchor = points[furthest];
      index = furthest + 1;
    }
    return result;
  }

  heapPush(heap, node) {
    heap.push(node);
    let i = heap.length - 1;
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (heap[up].score <= heap[i].score) break;
      [heap[up], heap[i]] = [heap[i], heap[up]];
      i = up;
    }
  }

  heapPop(heap) {
    const top = heap[0];
    const last = heap.pop();
    if (heap.length > 0) {
      heap[0] = last;
      let i = 0;
      while (true) {
        const left = i * 2 + 1;
        const right = left + 1;
        let smallest = i;
        if (left < heap.length && heap[left].score < heap[smallest].score) smallest = left;
        if (right < heap.length && heap[right].score < heap[smallest].score) smallest = right;
        if (smallest === i) break;
        [heap[smallest], heap[i]] = [heap[i], heap[smallest]];
        i = smallest;
      }
    }
    return top;
  }
}
