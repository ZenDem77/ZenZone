import { CONFIG } from '../data/config.js';

export class WindupAnimator {
  constructor() {
    this.map = null;
    this.windup = null;
    this.after = null;
  }

  get settings() {
    return CONFIG.windupAnimation;
  }

  clear() {
    this.windup = null;
    this.after = null;
  }

  track(enemy, map) {
    this.map = map;
    if (enemy.state === 'windup') {
      const windup = this.describe(enemy);
      if (windup && enemy.rush?.moving) {
        this.windup = null;
        this.after = { kind: 'release', at: enemy.time };
        return;
      }
      this.windup = windup;
      if (windup) this.after = null;
      return;
    }
    if (!this.windup) return;
    const windup = this.windup;
    this.windup = null;
    if (enemy.time >= windup.hitAt - CONFIG.loop.timeEpsilon) {
      this.after = { kind: 'release', at: windup.hitAt };
      return;
    }
    this.after = { kind: 'restore', at: enemy.time, from: this.bodyPose(windup, enemy.time) };
  }

  describe(enemy) {
    const tierValues = this.settings.tiers[enemy.tierId];
    if (!tierValues) return null;
    const telegraphed = enemy.attackType !== 'normal';
    if (telegraphed && !this.settings.windupAnimationOnTelegraphedAttacks) return null;
    const duration = enemy.hitAt - enemy.windupStartedAt;
    return {
      start: enemy.windupStartedAt,
      hitAt: enemy.hitAt,
      span: telegraphed ? duration - CONFIG.combat.flashDuration : duration,
      telegraphed,
      style: enemy.attackStyle,
      tier: tierValues,
      type: enemy.attackType,
    };
  }

  current(enemy) {
    const { time } = enemy;
    const windup = this.windup;
    if (windup && enemy.state === 'windup') return { ...this.bodyPose(windup, time), windup };
    if (!this.after) return null;
    if (this.after.kind === 'release') return this.releasePose(time - this.after.at);
    return this.restore(this.after.from, time - this.after.at);
  }

  bodyPose(windup, time) {
    const { anticipationShare, bounce, outline, wobbleFrequency, preview } = this.settings;
    const elapsed = Math.max(0, Math.min(windup.span, time - windup.start));
    const progress = elapsed / windup.span;
    const anticipation = Math.min(1, progress / anticipationShare);
    const back = this.easeOutBack(anticipation);
    const coil = Math.max(0, (progress - anticipationShare) / (1 - anticipationShare));
    const coiling = progress > anticipationShare;
    const wave = coiling ? bounce.amplitude * Math.sin(coil * bounce.cycles * Math.PI * 2) * (1 - coil) : 0;
    const coilTime = Math.max(0, time - windup.start) - anticipationShare * windup.span;
    return {
      pull: windup.tier.pullBack * back,
      wobble: coiling ? windup.tier.wobble * Math.sin(coilTime * wobbleFrequency * Math.PI * 2) : 0,
      along: 1 + (windup.tier.squashAlong - 1) * back + wave,
      across: 1 + (windup.tier.squashAcross - 1) * back - wave,
      wind: windup.style === 'slash' ? -((preview.slash.windDegrees * Math.PI) / 180) * back : 0,
      outline: outline.from + (outline.to - outline.from) * progress,
      outlineColor: this.outlineColor(windup),
      telegraphOutline: windup.telegraphed && this.settings.telegraphOutlineColorEnabled,
      grow: 1 - (1 - anticipation) ** 3,
      orb: back * (1 + wave),
    };
  }

  outlineColor(windup) {
    const { outline, telegraphOutlineColorEnabled } = this.settings;
    return windup.telegraphed && telegraphOutlineColorEnabled ? outline.telegraph[windup.type] : outline.color;
  }

  releasePose(elapsed) {
    const { stretch, hold, recover } = this.settings.release;
    if (elapsed >= hold + recover) return null;
    const along = elapsed < hold ? stretch : stretch + (1 - stretch) * ((elapsed - hold) / recover);
    return { ...this.restPose(), along };
  }

  restore(from, elapsed) {
    const amount = elapsed / this.settings.restoreDuration;
    if (amount >= 1) return null;
    const rest = this.restPose();
    const mix = (key) => from[key] + (rest[key] - from[key]) * amount;
    const outline = from.outline ? { outline: from.outline, outlineColor: from.outlineColor, telegraphOutline: from.telegraphOutline, outlineFade: 1 - amount } : {};
    return { ...rest, ...outline, pull: mix('pull'), wobble: mix('wobble'), along: mix('along'), across: mix('across'), wind: mix('wind') };
  }

  restPose() {
    return { pull: 0, wobble: 0, along: 1, across: 1, wind: 0, outline: null };
  }

  easeOutBack(t) {
    const c1 = this.settings.overshoot;
    const c3 = c1 + 1;
    return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2;
  }

  place(enemy, pose) {
    const dirX = Math.cos(enemy.angle);
    const dirY = Math.sin(enemy.angle);
    const offsetX = -dirX * pose.pull - dirY * pose.wobble;
    const offsetY = -dirY * pose.pull + dirX * pose.wobble;
    const length = Math.hypot(offsetX, offsetY);
    if (length === 0 || !this.map) return { x: enemy.x + offsetX, y: enemy.y + offsetY };
    const step = this.settings.probeStep;
    let reached = 0;
    while (reached < length) {
      const next = Math.min(length, reached + step);
      const point = { x: enemy.x + (offsetX / length) * next, y: enemy.y + (offsetY / length) * next, radius: enemy.radius };
      if (this.map.blocksEntity(point)) break;
      reached = next;
    }
    return { x: enemy.x + (offsetX / length) * reached, y: enemy.y + (offsetY / length) * reached };
  }

  vertices(enemy, pose, center) {
    const angle = enemy.angle;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const along = pose?.along ?? 1;
    const across = pose?.across ?? 1;
    const wind = pose?.wind ?? 0;
    const points = [];
    for (let i = 0; i < enemy.tier.sides; i++) {
      const vertexAngle = angle + wind + (i * Math.PI * 2) / enemy.tier.sides;
      const localX = Math.cos(vertexAngle) * enemy.radius;
      const localY = Math.sin(vertexAngle) * enemy.radius;
      const u = (localX * cos + localY * sin) * along;
      const v = (-localX * sin + localY * cos) * across;
      points.push({ x: center.x + u * cos - v * sin, y: center.y + u * sin + v * cos });
    }
    return points;
  }
}
