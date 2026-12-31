import { TOUCH } from '../data/touch.js';
import { TouchControls } from '../systems/TouchControls.js';
import { SkillCluster } from './SkillCluster.js';
import { GlyphRenderer } from './GlyphRenderer.js';

const TAU = Math.PI * 2;

export class TouchHud {
  constructor(touch) {
    this.touch = touch;
    this.time = 0;
  }

  update(realDt) {
    this.time += realDt;
  }

  render(ctx, { mode, buttons, lit = [], still = false, opacity = 1 }) {
    if (!['play', 'walk'].includes(mode) || opacity <= 0) return;
    ctx.save();
    ctx.globalAlpha *= opacity;
    this.renderGlow(ctx, lit);
    this.renderStick(ctx, still);
    const action = buttons.find(({ slot }) => slot === 'action');
    if (action) this.renderAction(ctx, action);
    for (const touch of this.touch.touches.values()) if (touch.role === 'button' && touch.drags) this.renderDrag(ctx, touch);
    ctx.restore();
  }

  circle(ctx, x, y, radius) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
  }

  renderGlow(ctx, keys) {
    const { grow, line, color, opacity, rate } = TOUCH.glow;
    const wave = (this.time * rate) % 1;
    const slots = new Set(keys.map((key) => TOUCH.slots[key]).filter(Boolean));
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = line;
    ctx.globalAlpha *= opacity * (1 - wave);
    for (const slot of slots) {
      const { x, y, radius } = slot === 'stick' ? { ...TouchControls.rest, radius: TOUCH.stick.radius } : SkillCluster.place(slot);
      this.circle(ctx, x, y, radius + grow * wave);
      ctx.stroke();
    }
    ctx.restore();
  }

  renderStick(ctx, still) {
    const { radius, knob, line, fill, fillOpacity, restOpacity, opacity, off } = TOUCH.stick;
    const color = still ? off.color : TOUCH.stick.color;
    const touch = this.touch.stickTouch;
    const base = touch?.origin ?? TouchControls.rest;
    const pull = touch ? TouchControls.pull(touch, TOUCH.stick) : { x: 0, y: 0 };
    ctx.save();
    ctx.lineWidth = line;
    ctx.strokeStyle = color;
    ctx.fillStyle = fill;
    ctx.globalAlpha *= fillOpacity * (still ? off.opacity : 1);
    this.circle(ctx, base.x, base.y, radius);
    ctx.fill();
    ctx.globalAlpha *= (touch ? opacity : restOpacity) / fillOpacity;
    ctx.stroke();
    ctx.fillStyle = color;
    this.circle(ctx, base.x + pull.x * radius, base.y + pull.y * radius, knob);
    ctx.fill();
    ctx.restore();
  }

  renderDrag(ctx, touch) {
    const { radius, knob, line, opacity } = TOUCH.drag;
    const { color } = TOUCH.stick;
    const pull = TouchControls.pull(touch, TOUCH.drag);
    if (!touch.far) return;
    ctx.save();
    ctx.globalAlpha *= opacity;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = line;
    this.circle(ctx, touch.origin.x, touch.origin.y, radius);
    ctx.stroke();
    this.circle(ctx, touch.origin.x + pull.x * radius, touch.origin.y + pull.y * radius, knob);
    ctx.fill();
    ctx.restore();
  }

  renderAction(ctx, { x, y, radius }) {
    const { scale, line, fill, fillOpacity, color, pulse, glyph } = TOUCH.action;
    const wave = (this.time * pulse.rate) % 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.lineWidth = line;
    ctx.strokeStyle = color;
    ctx.fillStyle = fill;
    ctx.save();
    ctx.globalAlpha *= fillOpacity;
    this.circle(ctx, 0, 0, radius);
    ctx.fill();
    ctx.restore();
    this.circle(ctx, 0, 0, radius);
    ctx.stroke();
    GlyphRenderer.draw(ctx, glyph, radius * scale, { color, lineWidth: line });
    ctx.globalAlpha *= pulse.opacity * (1 - wave);
    this.circle(ctx, 0, 0, radius + pulse.grow * wave);
    ctx.stroke();
    ctx.restore();
  }
}
