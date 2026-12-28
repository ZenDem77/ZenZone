import { KIYO_BODY } from '../../data/kiyo/body.js';
import { KIYO } from '../../data/kiyo/fight.js';

const { motion } = KIYO_BODY;

export class KiyoMotion {
  constructor(kiyo) {
    Object.assign(this, { kiyo, angle: kiyo.angle, rise: motion.deep, gape: 0, squint: 0.4, stretch: 0, pull: 0, swell: 0, sway: 0, trail: [] });
  }

  get wanted() {
    const { kiyo } = this;
    const { state, moveId, windupShare: share } = kiyo;
    const calm = { rise: motion.calm, gape: 0, squint: 0.35, stretch: 0, pull: 0, swell: 0, sway: 1, quick: false };
    if (kiyo.collapsed) return { ...calm, rise: motion.limp, gape: motion.slack, squint: 0.85, sway: 0 };
    if (kiyo.retreat) return { ...calm, rise: kiyo.retreat.rise, squint: 1, gape: 0, sway: kiyo.retreat.sliding ? 0 : 0.4 };
    if (kiyo.slipping) return { ...calm, rise: kiyo.lair.ashore(kiyo) > motion.wet ? motion.limp : motion.deep, squint: 1, sway: 0 };
    if (kiyo.backing) return { ...calm, rise: kiyo.lair.ashore(kiyo) > motion.wet ? motion.limp : motion.calm, squint: 1, sway: 0 };
    if (kiyo.script?.name === 'dive') return { ...calm, rise: motion.deep, sway: 0 };
    if (kiyo.bursting) return { ...calm, rise: motion.high, gape: 0.5, squint: 1, sway: 0, quick: true };
    if (state !== 'windup') return kiyo.grip ? { ...calm, rise: motion.calm + 0.4, squint: 1, sway: 0.4 } : calm;
    if (kiyo.lunging) return { ...calm, rise: moveId === 'burst' ? motion.low + (motion.high - motion.low) * Math.sin(Math.PI * kiyo.lungeShare) : motion.low, gape: 1, squint: 1, stretch: 1, sway: 0, quick: true };
    if (moveId === 'burst') return { ...calm, rise: motion.deep + (motion.lurk - motion.deep) * share, sway: 0 };
    if (kiyo.attackStyle === 'lunge') return { ...calm, rise: motion.calm + (motion.high - motion.calm) * kiyo.pull, gape: motion.hiss * kiyo.pull, squint: 0.4 + 0.6 * share, pull: kiyo.pull * motion.back, sway: share > motion.still ? 0 : 0.6 };
    if (moveId === 'erupt') return { ...calm, rise: motion.deep + (motion.near - motion.deep) * share, sway: 0 };
    if (moveId === 'snap') return { ...calm, rise: motion.calm + 0.5, pull: motion.snapBack * Math.sin(Math.PI * Math.min(1, share * 1.12)), gape: share > 0.72 ? 1 : motion.hiss, squint: 1, sway: 0, quick: share > 0.72 };
    if (moveId === 'surge' && kiyo.surgeKind === 'breath') return { ...calm, rise: motion.high, swell: share, squint: 0.9, gape: share > 0.9 ? 1 : 0, sway: 1 - share };
    if (moveId === 'surge') return { ...calm, rise: motion.watch, squint: 1, sway: 0.5 };
    return { ...calm, squint: 0.7, sway: 0.5 };
  }

  update(dt) {
    const { kiyo } = this;
    const { wanted } = this;
    const near = (value, goal, rate) => value + (goal - value) * (1 - Math.exp(-rate * dt));
    const turn = Math.atan2(Math.sin(kiyo.angle - this.angle), Math.cos(kiyo.angle - this.angle));
    this.angle += turn * (1 - Math.exp(-(wanted.quick ? motion.fast : motion.turn) * dt));
    this.rise = near(this.rise, wanted.rise, wanted.quick ? motion.fast : motion.rise);
    this.gape = near(this.gape, wanted.gape, wanted.gape > this.gape ? motion.gape : motion.close);
    this.squint = near(this.squint, wanted.squint, motion.squint);
    this.stretch = near(this.stretch, wanted.stretch, motion.stretch);
    this.pull = near(this.pull, wanted.pull, wanted.quick ? motion.fast * 1.6 : motion.pull);
    this.swell = near(this.swell, wanted.swell, motion.squint);
    this.sway = near(this.sway, wanted.sway, motion.squint);
    this.leave(dt);
  }

  leave(dt) {
    const { life, from } = motion.trail;
    this.trail.forEach((mark) => { mark.age += dt; });
    this.trail = this.trail.filter(({ age }) => age < life);
    if (this.kiyo.speed > from && this.rise > 0) this.trail.unshift({ ...this.skull, age: 0 });
  }

  get skull() {
    const { kiyo, angle, pull, sway } = this;
    const { width, rate } = motion.sway;
    const aside = Math.sin(kiyo.time * rate) * width * sway + (kiyo.moveId === 'falseStrike' && kiyo.state === 'windup' ? Math.sin(kiyo.time * KIYO.tell.speed) * KIYO.tell.sway * kiyo.pull : 0);
    const bob = Math.sin(kiyo.time * motion.bob.rate) * motion.bob.height * sway;
    return {
      x: kiyo.x - Math.cos(angle) * pull - Math.sin(angle) * aside,
      y: kiyo.y - Math.sin(angle) * pull + Math.cos(angle) * aside,
      angle,
      radius: KIYO.headSize,
      rise: this.rise + bob,
    };
  }

  get tongue() {
    const { kiyo } = this;
    const { every, share, flick } = motion.tongue;
    const at = (kiyo.time % every) / every;
    if (kiyo.state === 'windup' || kiyo.collapsed || at > share) return 0;
    return Math.sin((at / share) * Math.PI) * (0.8 + 0.2 * Math.sin(kiyo.time * flick));
  }
}
