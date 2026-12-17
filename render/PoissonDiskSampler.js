export class PoissonDiskSampler {
  constructor(bounds, isOpen, settings) {
    this.bounds = bounds;
    this.isOpen = isOpen;
    this.settings = settings;
  }

  sampleCount(random, target, minSpacing) {
    const { fitRounds, fitTolerance, fitOvershoot } = this.settings;
    let low = minSpacing;
    let best = this.sample(random.fork(0), low);
    if (best.length <= target) return best;
    let high = low * Math.sqrt(best.length / target) * fitOvershoot;
    for (let round = 1; round <= fitRounds && best.length > target * (1 + fitTolerance); round++) {
      const spacing = (low + high) / 2;
      const points = this.sample(random.fork(round), spacing);
      if (points.length >= target) {
        low = spacing;
        best = points;
      } else {
        high = spacing;
      }
    }
    return this.trim(random.fork(fitRounds + 1), best, target);
  }

  trim(random, points, target) {
    if (points.length <= target) return points;
    const shuffled = [...points];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(random.next() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled.slice(0, target);
  }

  sample(random, spacing) {
    const { candidates, seedTries } = this.settings;
    const { left, top, right, bottom } = this.bounds;
    const cell = spacing / Math.SQRT2;
    const columns = Math.ceil((right - left) / cell);
    const rows = Math.ceil((bottom - top) / cell);
    const grid = new Array(columns * rows).fill(null);
    const points = [];
    const active = [];
    const slot = (point) => Math.floor((point.y - top) / cell) * columns + Math.floor((point.x - left) / cell);
    const fits = (point) => {
      if (point.x < left || point.x >= right || point.y < top || point.y >= bottom || !this.isOpen(point)) return false;
      const column = Math.floor((point.x - left) / cell);
      const row = Math.floor((point.y - top) / cell);
      for (let r = Math.max(0, row - 2); r <= Math.min(rows - 1, row + 2); r++) {
        for (let c = Math.max(0, column - 2); c <= Math.min(columns - 1, column + 2); c++) {
          const other = grid[r * columns + c];
          if (other && Math.hypot(other.x - point.x, other.y - point.y) < spacing) return false;
        }
      }
      return true;
    };
    const add = (point) => {
      grid[slot(point)] = point;
      points.push(point);
      active.push(point);
    };
    for (let attempt = 0; attempt < seedTries; attempt++) {
      const seed = { x: random.range(left, right), y: random.range(top, bottom) };
      if (fits(seed)) add(seed);
      while (active.length > 0) {
        const index = Math.floor(random.next() * active.length);
        const origin = active[index];
        let placed = false;
        for (let k = 0; k < candidates; k++) {
          const angle = random.next() * Math.PI * 2;
          const distance = spacing * (1 + random.next());
          const point = { x: origin.x + Math.cos(angle) * distance, y: origin.y + Math.sin(angle) * distance };
          if (fits(point)) {
            add(point);
            placed = true;
            break;
          }
        }
        if (!placed) active.splice(index, 1);
      }
    }
    return points;
  }
}
