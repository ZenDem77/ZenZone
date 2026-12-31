import { DAGGER_WIRE_ART } from '../../data/dagger/wire.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { Comfort } from '../../systems/Comfort.js';

const { trail: TRAIL, calm: CALM } = DAGGER_WIRE_ART;
const { gap: GAP, leap: LEAP, life: LIFE, keep: KEEP, loose: LOOSE, fork: FORK, ghost: GHOST, layers: LAYERS } = TRAIL;

export class WireTrail {
  constructor(player) {
    this.player = player;
    this.random = new SeededRandom(4177);
    this.clear();
  }

  clear() {
    this.strands = TRAIL.strands.map((strand) => ({ ...strand, kinks: [], last: null }));
    this.ghosts = [];
    this.far = 0;
    this.heading = null;
    this.moving = false;
  }

  get length() {
    const [{ kinks }] = this.strands;
    return kinks.slice(1).reduce((sum, { x, y }, index) => sum + Math.hypot(x - kinks[index].x, y - kinks[index].y), 0);
  }

  update(realDt, clock, active) {
    for (const strand of this.strands) {
      strand.kinks.forEach((kink) => { kink.age += realDt; });
      strand.kinks = strand.kinks.filter(({ age }) => age < LIFE);
    }
    this.ghosts.forEach((ghost) => { ghost.age += realDt; });
    this.ghosts = this.ghosts.filter(({ age }) => age < GHOST.life);
    this.moving = false;
    if (active) return this.follow(clock);
    this.strands.forEach((strand) => { strand.last = null; });
    this.heading = null;
    return false;
  }

  follow(clock) {
    const joints = this.player.body.joints(clock);
    const before = this.strands[0].last;
    const moved = before ? Math.hypot(joints.body.x - before.x, joints.body.y - before.y) : 0;
    if (moved > LEAP) this.clear();
    this.moving = moved > 0;
    let turned = false;
    this.strands.forEach((strand, index) => {
      const added = this.extend(strand, joints[strand.from]);
      if (index === 0 && added !== null) turned = this.noteTurn(added);
    });
    this.dropGhost(joints.body, clock);
    return turned;
  }

  extend(strand, { x, y }) {
    strand.last ??= { x, y };
    const { last } = strand;
    if (Math.hypot(x - last.x, y - last.y) < GAP) return null;
    const angle = Math.atan2(y - last.y, x - last.x);
    const { random } = this;
    strand.last = { x, y };
    const fork = random.next() < strand.forks ? { side: random.next() < 0.5 ? 1 : -1, long: random.range(...FORK.long), turn: random.range(...FORK.turn) } : null;
    strand.kinks.push({ x, y, angle, away: random.range(-1, 1), gone: random.next(), fork, age: 0 });
    return angle;
  }

  noteTurn(angle) {
    const { heading } = this;
    this.heading = angle;
    return heading !== null && Math.cos(angle - heading) < Math.cos(TRAIL.turn);
  }

  dropGhost({ x, y }, clock) {
    const { body, radius } = this.player;
    const [{ last: at }] = this.strands;
    this.ghostAt ??= { ...at };
    if (Math.hypot(x - this.ghostAt.x, y - this.ghostAt.y) < GHOST.gap) return;
    this.ghosts.push({ at: { ...this.ghostAt, radius }, pose: body.shown(clock), facing: body.facing, age: 0 });
    this.ghostAt = { x, y };
  }

  static points(strand) {
    return strand.kinks.map(({ x, y, angle, away, gone, fork, age }) => {
      const share = age / LIFE;
      const aside = away * strand.jitter * (LOOSE[0] + (LOOSE[1] - LOOSE[0]) * share);
      return { x: x - Math.sin(angle) * aside, y: y + Math.cos(angle) * aside, angle, fork, half: ((1 - share) ** 0.8 * strand.wide) / 2, cut: gone < (share - KEEP) / (1 - KEEP) };
    });
  }

  static runs(points) {
    const runs = [[]];
    for (const point of points) {
      runs.at(-1).push(point);
      if (point.cut) runs.push([]);
    }
    return runs.filter((run) => run.length > 1);
  }

  static ribbon(ctx, run, wide) {
    const last = run.length - 1;
    const sides = run.map(({ x, y, half }, index) => {
      const [before, after] = [run[Math.max(0, index - 1)], run[Math.min(last, index + 1)]];
      const angle = Math.atan2(after.y - before.y, after.x - before.x);
      const thick = half * wide * (index === 0 ? 0.15 : 1);
      return [x - Math.sin(angle) * thick, y + Math.cos(angle) * thick, x + Math.sin(angle) * thick, y - Math.cos(angle) * thick];
    });
    sides.forEach(([x, y], index) => (index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    for (let index = last; index >= 0; index--) ctx.lineTo(sides[index][2], sides[index][3]);
    ctx.closePath();
  }

  static branch(ctx, { x, y, angle, half, fork }, wide) {
    const thick = Math.max(0.5, half * wide * FORK.wide * 2);
    const way = angle + Math.PI - fork.side * fork.turn;
    const bend = way + fork.side * 0.7;
    const middle = { x: x + Math.cos(bend) * fork.long * 0.5, y: y + Math.sin(bend) * fork.long * 0.5 };
    const tip = { x: x + Math.cos(way) * fork.long, y: y + Math.sin(way) * fork.long };
    ctx.moveTo(x - Math.sin(bend) * thick, y + Math.cos(bend) * thick);
    ctx.lineTo(middle.x - Math.sin(way) * thick * 0.6, middle.y + Math.cos(way) * thick * 0.6);
    ctx.lineTo(tip.x, tip.y);
    ctx.lineTo(middle.x + Math.sin(way) * thick * 0.6, middle.y - Math.cos(way) * thick * 0.6);
    ctx.lineTo(x + Math.sin(bend) * thick, y - Math.cos(bend) * thick);
    ctx.closePath();
  }

  render(ctx, clock) {
    const { body, hushed = 1 } = this.player;
    const strength = hushed * (Comfort.reduceFlashes ? CALM : 1);
    for (const { at, pose, facing, age } of this.ghosts) {
      body.figure.renderShade(ctx, at, pose, facing, { share: 1, eye: null, color: GHOST.color, opacity: GHOST.opacity * strength * (1 - age / GHOST.life) });
    }
    if (this.strands.every(({ kinks }) => kinks.length < 2)) return;
    const joints = this.moving ? body.joints(clock) : null;
    const strands = this.strands.map((strand) => {
      const points = WireTrail.points(strand);
      if (joints) points.push({ ...joints[strand.from], half: strand.wide / 2 });
      return { runs: WireTrail.runs(points), forks: points.filter(({ fork }) => fork) };
    });
    ctx.save();
    ctx.lineJoin = 'miter';
    const alpha = ctx.globalAlpha * strength;
    for (const [color, wide, opacity] of LAYERS) {
      ctx.globalAlpha = alpha * opacity;
      ctx.fillStyle = color;
      ctx.beginPath();
      for (const { runs, forks } of strands) {
        runs.forEach((run) => WireTrail.ribbon(ctx, run, wide));
        forks.forEach((point) => WireTrail.branch(ctx, point, wide));
      }
      ctx.fill();
    }
    ctx.restore();
  }
}
