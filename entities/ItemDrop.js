import { CONFIG } from '../data/config.js';
import { rarityColor } from '../data/items.js';
import { GlowDisc } from '../effects/GlowDisc.js';
import { ItemIcon } from '../ui/ItemIcon.js';

export class ItemDrop {
  constructor(item, x, y, count = 1) {
    const { popSpread } = this.settings;
    const angle = Math.random() * Math.PI * 2;
    const distance = popSpread.min + Math.random() * (popSpread.max - popSpread.min);
    this.item = item;
    this.count = count;
    this.x = x;
    this.y = y;
    this.from = { x, y };
    this.to = { x: x + Math.cos(angle) * distance, y: y + Math.sin(angle) * distance };
    this.radius = this.settings.size[item.kind];
    this.age = 0;
    this.height = 0;
    this.speed = 0;
    this.magnetized = false;
    this.collected = false;
    this.landed = false;
    this.refused = false;
  }

  get settings() {
    return CONFIG.itemDrops;
  }

  get popping() {
    return this.age < this.settings.popDuration;
  }

  get alive() {
    return !this.collected && (this.item.permanent === true || this.age < this.settings.lifetime);
  }

  get mergeable() {
    return this.alive && !this.magnetized && this.age >= this.settings.mergeDelay;
  }

  update(dt, map) {
    this.age += dt;
    if (this.popping) {
      const t = this.age / this.settings.popDuration;
      const eased = 1 - (1 - t) ** 3;
      this.x = this.from.x + (this.to.x - this.from.x) * eased;
      this.y = this.from.y + (this.to.y - this.from.y) * eased;
      this.height = this.hop(t);
      return;
    }
    this.height = 0;
    if (this.landed) return;
    this.landed = true;
    this.x = this.to.x;
    this.y = this.to.y;
    map.resolveCircle(this);
  }

  hop(t) {
    const { popHeight, bounceSplit, bounceHeight } = this.settings;
    const arc = (u) => 4 * u * (1 - u);
    if (t < bounceSplit) return popHeight * arc(t / bounceSplit);
    return popHeight * bounceHeight * arc((t - bounceSplit) / (1 - bounceSplit));
  }

  pullToward(target, dt) {
    const { magnetAcceleration, magnetMaxSpeed } = this.settings;
    this.speed = Math.min(this.speed + magnetAcceleration * dt, magnetMaxSpeed);
    const dx = target.x - this.x;
    const dy = target.y - this.y;
    const distance = Math.hypot(dx, dy);
    const step = Math.min(distance, this.speed * dt);
    if (distance > 0) {
      this.x += (dx / distance) * step;
      this.y += (dy / distance) * step;
    }
  }

  absorb(other) {
    this.count += other.count;
    this.age = Math.min(this.age, other.age);
    other.collected = true;
  }

  visible() {
    if (this.item.permanent) return true;
    const { lifetime, blinkTime, blinkRate } = this.settings;
    const remaining = lifetime - this.age;
    if (remaining > blinkTime) return true;
    return Math.floor(remaining * blinkRate * 2) % 2 === 0;
  }

  render(ctx) {
    if (!this.visible()) return;
    const settings = this.settings;
    const bob = this.landed && !this.magnetized ? Math.sin(this.age * settings.bob.rate * Math.PI * 2) * settings.bob.height : 0;
    const y = this.y - this.height - bob;
    if (this.item.permanent) this.renderGlow(ctx, y);
    ctx.save();
    ctx.globalAlpha = settings.shadowOpacity;
    ctx.fillStyle = settings.outline;
    ctx.beginPath();
    ctx.ellipse(this.x, this.y + this.radius * 0.6, this.radius * 0.9, this.radius * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ItemIcon.draw(ctx, this.item, this.x, y, this.radius);
    if (this.count > 1) this.renderCount(ctx, y);
    ctx.restore();
  }

  renderGlow(ctx, y) {
    const { radius, opacity, pulse, swing } = this.settings.permanentGlow;
    const wave = 1 - swing + swing * Math.sin(this.age * pulse * Math.PI * 2);
    GlowDisc.render(ctx, this.x, y, radius * wave, rarityColor(this.item), opacity);
  }

  renderCount(ctx, y) {
    const { countLabel, outline } = this.settings;
    ctx.font = `bold ${countLabel.size}px ${CONFIG.theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = countLabel.outlineWidth;
    ctx.strokeStyle = outline;
    ctx.fillStyle = CONFIG.theme.text;
    const label = `x${this.count}`;
    ctx.strokeText(label, this.x, y - this.radius - countLabel.offset);
    ctx.fillText(label, this.x, y - this.radius - countLabel.offset);
  }
}
