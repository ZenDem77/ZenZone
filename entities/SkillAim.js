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
      const byHand = input.hand ? input.hand.dragging : this.byHand || clock - this.startedAt >= this.settings.holdTime;
      if (byHand && !this.byHand) world.sound('skillAim');
      this.byHand = byHand;
      return null;
    }
    this.cast = this.skill;
    this.skill = null;
    return this.cast;
  }

  render(ctx, player, world) {
    if (!this.active || !this.byHand) return;
    const { fill, line, opacity } = this.settings.preview;
    const shape = this.skill.aimShape(world);
    ctx.save();
    ctx.fillStyle = player.accent;
    ctx.strokeStyle = player.accent;
    ctx.lineWidth = line;
    ctx.beginPath();
    if (shape.length) {
      ctx.translate(shape.x ?? player.x, shape.y ?? player.y);
      ctx.rotate(player.aimAngle + (shape.across ? Math.PI / 2 : 0));
      ctx.rect(shape.across ? -shape.length / 2 : 0, -shape.width / 2, shape.length, shape.width);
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
