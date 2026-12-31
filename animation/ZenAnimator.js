import { Easing } from '../cinematics/Easing.js';
import { STYLE_ART } from '../data/zenStyle.js';
import { WindupAnimator } from './WindupAnimator.js';

const { body: BODY } = STYLE_ART;

export class ZenAnimator extends WindupAnimator {
  constructor() {
    super();
    this.style = null;
  }

  track(enemy, map) {
    super.track(enemy, map);
    if (this.windup) this.style = this.windup.style;
  }

  swing(late) {
    const { early, through, hold, recover } = BODY;
    if (late <= through) return -1 + 2 * Easing.inOut(Easing.clamp01((late + early) / (early + through)));
    return 1 - Easing.inOut(Easing.clamp01((late - through - hold) / recover));
  }

  sideways() {
    return ['slash', 'step'].includes(this.style) ? BODY.side : 0;
  }

  bodyPose(windup, time) {
    const pose = super.bodyPose(windup, time);
    const late = time - windup.hitAt;
    if (windup.style === 'step') {
      const size = 1 - 0.9 * Easing.in(Easing.clamp01((late + BODY.swallow) / BODY.swallow));
      return { ...pose, along: pose.along * size, across: pose.across * size };
    }
    const swing = this.swing(late);
    const lean = Math.max(0, -swing);
    return { ...pose, pull: pose.pull * BODY.lean * lean - BODY.forward * Math.max(0, swing), wobble: pose.wobble * lean + this.sideways() * swing * pose.grow, wind: pose.wind * lean };
  }

  releasePose(elapsed) {
    const swing = this.swing(elapsed);
    if (elapsed >= BODY.through + BODY.hold + BODY.recover) return null;
    const ahead = Math.max(0, swing);
    return { ...this.restPose(), pull: -BODY.forward * ahead, wobble: this.sideways() * swing, along: 1 + BODY.stretch * ahead, across: 1 - BODY.stretch * 0.5 * ahead };
  }
}
