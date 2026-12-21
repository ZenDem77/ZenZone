export class DustPuff {
  constructor(x, y, angle, settings, scale = 1) {
    const random = (min, max) => min + Math.random() * (max - min);
    const backArc = (settings.backArc * Math.PI) / 180;
    this.settings = settings;
    this.x = x;
    this.y = y;
    this.size = settings.size * scale;
    this.age = 0;
    this.vx = Math.cos(angle) * settings.drift.speed;
    this.vy = Math.sin(angle) * settings.drift.speed;
    this.lobes = Array.from({ length: settings.lobes }, (_, index) => ({
      angle: angle + ((index + 0.5) / settings.lobes - 0.5) * backArc + random(-0.3, 0.3),
      reach: random(0.75, 1.15),
      size: random(0.8, 1.2),
      spin: random(0, Math.PI * 2),
      turn: Math.random() < 0.5 ? -1 : 1,
      tone: random(-0.4, 0.4),
      rank: Math.random(),
    }));
    this.specks = Array.from({ length: settings.specks }, () => ({
      angle: angle + random(-backArc, backArc) / 2,
      reach: random(0.5, 1.2),
      size: random(0.7, 1.3),
      rank: Math.random(),
    }));
  }

  get duration() {
    return this.settings.frames.length * this.settings.frameDuration;
  }

  get alive() {
    return this.age < this.duration;
  }

  update(dt) {
    this.age += dt;
    const drag = Math.max(0, 1 - dt * this.settings.drift.drag);
    this.vx *= drag;
    this.vy *= drag;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
  }

  tone(value) {
    const { tones } = this.settings;
    return tones[Math.max(0, Math.min(tones.length - 1, Math.round(value)))];
  }

  render(ctx) {
    const { frames, frameDuration } = this.settings;
    const frame = frames[Math.min(frames.length - 1, Math.floor(this.age / frameDuration))];
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (frame.specks) this.renderSpecks(ctx, frame.specks);
    if (frame.ball) this.renderBall(ctx, 0, 0, frame.ball * this.size, this.tone(0));
    if (frame.lobes) this.renderLobes(ctx, frame.lobes);
    ctx.restore();
  }

  renderBall(ctx, x, y, radius, tone) {
    const { shade, outlineWidth } = this.settings;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = tone.shade;
    ctx.fill();
    ctx.strokeStyle = tone.outline;
    ctx.lineWidth = outlineWidth;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x - radius * shade.offset, y - radius * shade.offset, radius * shade.size, 0, Math.PI * 2);
    ctx.fillStyle = tone.fill;
    ctx.fill();
  }

  renderLobes(ctx, lobes) {
    this.lobes.filter((lobe) => lobe.rank < lobes.keep).forEach((lobe) => {
      const distance = lobes.spread * lobe.reach * this.size;
      const x = Math.cos(lobe.angle) * distance;
      const y = Math.sin(lobe.angle) * distance;
      const radius = lobes.size * lobe.size * this.size;
      const tone = this.tone(lobes.tone + lobe.tone);
      if (!lobes.curl) {
        this.renderBall(ctx, x, y, radius, tone);
        return;
      }
      const start = lobe.spin;
      const end = start + lobes.curl * lobe.turn;
      ctx.beginPath();
      ctx.arc(x, y, radius, Math.min(start, end), Math.max(start, end));
      ctx.strokeStyle = tone.outline;
      ctx.lineWidth = lobes.thickness * this.size + this.settings.outlineWidth * 2;
      ctx.stroke();
      ctx.strokeStyle = tone.fill;
      ctx.lineWidth = lobes.thickness * this.size;
      ctx.stroke();
    });
  }

  renderSpecks(ctx, specks) {
    ctx.fillStyle = this.settings.speck;
    this.specks.filter((speck) => speck.rank < specks.keep).forEach((speck) => {
      const distance = specks.spread * speck.reach * this.size;
      ctx.beginPath();
      ctx.arc(Math.cos(speck.angle) * distance, Math.sin(speck.angle) * distance, specks.size * speck.size * this.size, 0, Math.PI * 2);
      ctx.fill();
    });
  }
}
