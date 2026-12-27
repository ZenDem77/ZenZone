export class SkillAim {
  constructor(settings) {
    this.settings = settings;
    this.reset();
  }

  reset() {
    this.skill = null;
    this.key = null;
    this.startedAt = 0;
    this.interruptions = 0;
    this.byHand = false;
    this.cast = null;
  }

  get active() {
    return this.skill !== null;
  }

  get handAiming() {
    return this.byHand && (this.active || Boolean(this.cast?.pending));
  }

  begin(skill, key, clock, input) {
    Object.assign(this, { skill, key, startedAt: clock, interruptions: input.interruptions, byHand: false, cast: null });
  }

  update(input, clock, world) {
    if (!this.active) return null;
    if (input.interruptions !== this.interruptions) {
      this.reset();
      return null;
    }
    if (input.isDown(this.key)) {
      if (!this.byHand && clock - this.startedAt >= this.settings.holdTime) {
        this.byHand = true;
        world.sound('skillAim');
      }
      return null;
    }
    this.cast = this.skill;
    this.skill = null;
    return this.cast;
  }

  render(ctx, player) {
    if (!this.active || !this.byHand) return;
    const { fill, line, opacity } = this.settings.preview;
    const shape = this.skill.aimShape();
    ctx.save();
    ctx.fillStyle = player.accent;
    ctx.strokeStyle = player.accent;
    ctx.lineWidth = line;
    ctx.beginPath();
    if (shape.length) {
      ctx.translate(player.x, player.y);
      ctx.rotate(player.aimAngle);
      ctx.rect(0, -shape.width / 2, shape.length, shape.width);
    } else {
      ctx.arc(shape.x, shape.y, shape.radius, 0, Math.PI * 2);
    }
    ctx.globalAlpha *= fill;
    ctx.fill();
    ctx.globalAlpha *= opacity / fill;
    ctx.stroke();
    ctx.restore();
  }
}
