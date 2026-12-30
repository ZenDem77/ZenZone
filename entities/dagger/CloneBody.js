import { DAGGER_ATTACK } from '../../data/dagger/combat.js';
import { DAGGER_CLONE } from '../../data/dagger/effects.js';
import { DAGGER_BODY } from '../../data/dagger/figure.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { DaggerFigure } from './DaggerFigure.js';
import { DaggerMotion } from './DaggerMotion.js';
import { FlameTongue } from './FlameTongue.js';

const CUTS = ['left', 'right'];

export class CloneBody {
  constructor(clone, clock) {
    this.clone = clone;
    this.motion = new DaggerMotion();
    this.since = clock;
    this.strikes = 0;
    this.shown = 0;
    this.live(clock);
    const random = new SeededRandom(DAGGER_CLONE.flames.seed);
    this.flames = Array.from({ length: DAGGER_CLONE.flames.count }, (_, index) => ({ along: random.range(-1, 1), size: random.range(0.6, 1.1), phase: index * 1.7, rate: random.range(4, 6.5) }));
  }

  static get lead() {
    return DAGGER_ATTACK.cuts.find(({ id }) => id === CUTS[0]).hits[0];
  }

  swing(clock) {
    this.motion.play(CUTS[this.strikes % CUTS.length], clock, this.clone.angle);
    this.strikes++;
  }

  rush(clock, angle) {
    this.motion.play('flash', clock, angle);
  }

  look(clock) {
    const { clone, motion } = this;
    const { figure } = clone.player.body;
    const pose = motion.shown(clock);
    return figure.headFrame(figure.frame(clone, pose, motion.facing), pose, motion.facing);
  }

  eye(clock) {
    const { x, y, angle } = this.look(clock);
    const at = DaggerFigure.turn(DAGGER_BODY.eye, angle);
    return { x: x + at.x, y: y + at.y };
  }

  get cut() {
    return CUTS[(this.strikes + 1) % CUTS.length];
  }

  live(clock) {
    const { velocity, angle } = this.clone;
    const speed = Math.hypot(velocity.x, velocity.y);
    const way = speed > 1 ? { x: velocity.x / speed, y: velocity.y / speed } : { x: 0, y: 0 };
    this.motion.advance(clock, { aim: angle, move: { ...way, speed }, calm: false, held: null });
    this.shown = Math.min(1, (clock - this.since) / DAGGER_CLONE.rise);
  }

  render(ctx, clock) {
    const { clone, motion, shown } = this;
    const { figure } = clone.player.body;
    const { opacity, color, rim } = DAGGER_CLONE;
    const strength = opacity * shown * clone.player.hushed;
    const body = { x: clone.x, y: clone.y, radius: clone.radius * (0.7 + 0.3 * shown) };
    ctx.save();
    this.renderFlames(ctx, body, strength);
    figure.renderShade(ctx, body, motion.shown(clock), motion.facing, { opacity: strength, color, rim, eye: null });
    ctx.restore();
  }

  renderFlames(ctx, { x, y, radius }, strength) {
    const { wide, long, colors } = DAGGER_CLONE.flames;
    const { hairClock } = this.clone.player.body.figure;
    const alpha = ctx.globalAlpha * strength;
    colors.forEach((color, layer) => {
      ctx.fillStyle = color;
      ctx.globalAlpha = alpha;
      const share = layer === 0 ? 1 : 0.55;
      for (const { along, size, phase, rate } of this.flames) {
        ctx.beginPath();
        FlameTongue.trace(ctx, { x: x + along * radius, y: y - radius * 0.35 * (1 - along * along), direction: -Math.PI / 2 + along * 0.5, length: long * size * share, width: wide * size * share, phase, rate }, hairClock);
        ctx.fill();
      }
    });
  }
}
