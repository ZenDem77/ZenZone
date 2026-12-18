import { CONFIG } from '../../data/config.js';

export class LevelUpAnimation {
  constructor(rows, center) {
    this.time = 0;
    this.rows = rows;
    this.center = center;
    this.ticked = new Set();
    const { sparks, ring } = this.settings;
    this.flecks = Array.from({ length: sparks.count }, (_, index) => {
      const angle = (index / sparks.count) * Math.PI * 2 + Math.random() * 0.3;
      const speed = sparks.speedMin + Math.random() * (sparks.speedMax - sparks.speedMin);
      return {
        x: center.x,
        y: center.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: sparks.size * (0.5 + Math.random() * 0.7),
        stretch: 1 + Math.random() * 0.8,
        angle,
        color: sparks.colors[index % sparks.colors.length],
      };
    });
    this.ringShape = Array.from({ length: ring.points }, () => 1 + (Math.random() * 2 - 1) * ring.wobble);
    this.droplets = Array.from({ length: ring.droplets }, () => ({ angle: Math.random() * Math.PI * 2, distance: 1.05 + Math.random() * 0.25, size: 1.5 + Math.random() * 3 }));
  }

  get settings() {
    return CONFIG.characterScreen.levelUp;
  }

  get bannerEnd() {
    const { banner } = this.settings;
    return banner.stampDuration + banner.shake.duration + banner.hold + banner.fade;
  }

  get duration() {
    const { ring, rows } = this.settings;
    const rowsEnd = (this.rows.length - 1) * rows.stagger + rows.duration;
    return Math.max(this.bannerEnd, ring.duration, rowsEnd, rows.gainHold + rows.gainFade);
  }

  get done() {
    return this.time >= this.duration;
  }

  update(realDt, onRowStart) {
    this.time += realDt;
    const { sparks, rows } = this.settings;
    const drag = Math.exp(-sparks.drag * realDt);
    for (const fleck of this.flecks) {
      fleck.vx *= drag;
      fleck.vy *= drag;
      fleck.x += fleck.vx * realDt;
      fleck.y += fleck.vy * realDt;
    }
    this.rows.forEach((row, index) => {
      if (this.ticked.has(index) || this.time < index * rows.stagger) return;
      this.ticked.add(index);
      if (row.to !== row.from) onRowStart();
    });
  }

  levelScale() {
    const { pop } = this.settings;
    const t = this.time / pop.duration;
    if (t >= 1) return 1;
    if (t < 0.5) return 1 + (pop.scale - 1) * (1 - (1 - t / 0.5) ** 3);
    const u = (t - 0.5) / 0.5 - 1;
    const eased = 1 + (pop.overshoot + 1) * u ** 3 + pop.overshoot * u ** 2;
    return pop.scale - (pop.scale - 1) * eased;
  }

  rowValue(index) {
    const row = this.rows[index];
    const { rows } = this.settings;
    const t = Math.min(1, Math.max(0, (this.time - index * rows.stagger) / rows.duration));
    return row.from + (row.to - row.from) * (1 - (1 - t) ** 3);
  }

  rowStarted(index) {
    return this.time >= index * this.settings.rows.stagger;
  }

  bannerState() {
    const { banner } = this.settings;
    const { time } = this;
    if (time >= this.bannerEnd) return null;
    const stampEnd = banner.stampDuration;
    const shakeEnd = stampEnd + banner.shake.duration;
    const holdEnd = shakeEnd + banner.hold;
    let scale = 1;
    let offsetX = 0;
    if (time < stampEnd) {
      const t = time / stampEnd;
      scale = banner.fromScale - (banner.fromScale - 1) * t * t;
    } else if (time < shakeEnd) {
      const t = (time - stampEnd) / banner.shake.duration;
      offsetX = banner.shake.amplitude * (1 - t) * Math.sin(Math.PI * 2 * banner.shake.frequency * (time - stampEnd));
    }
    const opacity = time < stampEnd ? Math.min(1, time / (stampEnd * 0.4)) : time < holdEnd ? 1 : 1 - (time - holdEnd) / banner.fade;
    return { scale, offsetX, opacity };
  }

  labelOpacity() {
    const { rows } = this.settings;
    if (this.time < rows.gainHold) return 1;
    return Math.max(0, 1 - (this.time - rows.gainHold) / rows.gainFade);
  }

  renderRing(ctx) {
    const { ring } = this.settings;
    const t = Math.min(1, this.time / ring.duration);
    if (t >= 1) return;
    const radius = ring.from + (ring.to - ring.from) * (1 - (1 - t) ** 2);
    const { x, y } = this.center;
    ctx.save();
    ctx.globalAlpha *= ring.opacity * (1 - t);
    ctx.fillStyle = ring.color;
    ctx.beginPath();
    this.traceLoop(ctx, radius, ring.width / 2);
    this.traceLoop(ctx, radius, -ring.width / 2);
    ctx.fill('evenodd');
    for (const droplet of this.droplets) {
      ctx.beginPath();
      ctx.arc(x + Math.cos(droplet.angle) * radius * droplet.distance, y + Math.sin(droplet.angle) * radius * droplet.distance, droplet.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  traceLoop(ctx, radius, offset) {
    const { x, y } = this.center;
    this.ringShape.forEach((wobble, index) => {
      const angle = (index / this.ringShape.length) * Math.PI * 2;
      const distance = Math.max(0, radius * wobble + offset * wobble);
      if (index === 0) ctx.moveTo(x + Math.cos(angle) * distance, y + Math.sin(angle) * distance);
      else ctx.lineTo(x + Math.cos(angle) * distance, y + Math.sin(angle) * distance);
    });
    ctx.closePath();
  }

  renderSparks(ctx) {
    const { sparks } = this.settings;
    const t = this.time / sparks.life;
    if (t >= 1) return;
    ctx.save();
    ctx.globalAlpha *= 1 - t;
    for (const fleck of this.flecks) {
      ctx.fillStyle = fleck.color;
      ctx.beginPath();
      ctx.ellipse(fleck.x, fleck.y, fleck.size * fleck.stretch, fleck.size * 0.6, fleck.angle, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  renderBanner(ctx, x, y) {
    const state = this.bannerState();
    if (!state) return;
    const { banner } = this.settings;
    ctx.save();
    ctx.globalAlpha *= state.opacity;
    ctx.translate(x + state.offsetX, y);
    ctx.rotate(banner.rotation);
    ctx.scale(state.scale, state.scale);
    ctx.font = `bold ${banner.size}px ${CONFIG.characterScreen.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const width = ctx.measureText(banner.text).width + banner.padding * 2;
    const height = banner.size + banner.padding;
    ctx.strokeStyle = banner.color;
    ctx.lineWidth = banner.borderWidth;
    ctx.beginPath();
    ctx.roundRect(-width / 2, -height / 2, width, height, 6);
    ctx.stroke();
    ctx.fillStyle = banner.color;
    ctx.fillText(banner.text, 0, 2);
    ctx.restore();
  }
}
