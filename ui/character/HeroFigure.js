import { CHARACTER_VIEW } from '../../data/characterScreen.js';
import { StatSystem } from '../../systems/StatSystem.js';
import { TouchTargets } from '../../systems/TouchTargets.js';
import { CharacterFigure } from './CharacterFigure.js';

export class HeroFigure extends CharacterFigure {
  constructor() {
    super();
    this.x = null;
    this.room = CHARACTER_VIEW.figure.room;
  }

  get look() {
    return CHARACTER_VIEW.figure;
  }

  get restAngle() {
    return this.look.restAngle[this.puppet.classDef.id] ?? 0;
  }

  get share() {
    return Math.max(this.look.least, Math.min(1, this.room / this.look.room));
  }

  get scale() {
    const { scale, plain, looks, long } = this.look;
    const { classDef: { id }, look } = this.puppet;
    return (look ? long[id] ?? looks : plain[id] ?? long[id] ?? scale) * this.share;
  }

  get center() {
    return { x: this.x, y: this.look.y };
  }

  stand({ x, room }) {
    this.x = x;
    this.room = room;
  }

  walk({ x, room }, realDt) {
    const share = 1 - Math.exp(-CHARACTER_VIEW.ease * realDt);
    this.x += (x - this.x) * share;
    this.room += (room - this.room) * share;
  }

  update(realDt, input, context, area) {
    this.advance(realDt, input, context, this.center, TouchTargets.holding(area, input.mouse));
  }

  render(ctx, { player }) {
    if (this.puppet?.classDef !== player.classDef) this.reset(player);
    this.renderGround(ctx);
    this.renderBody(ctx, this.center);
    this.renderName(ctx, player);
  }

  renderGround(ctx) {
    const { light, ground } = this.look;
    const { x, y } = this.center;
    const radius = light.radius * this.share;
    const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
    glow.addColorStop(0, light.inner);
    glow.addColorStop(1, light.outer);
    ctx.save();
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha *= ground.opacity;
    ctx.fillStyle = ground.color;
    ctx.strokeStyle = ground.rim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y + this.bodyRadius() * ground.drop, (ground.width / 2) * this.share, (ground.height / 2) * this.share, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  renderName(ctx, player) {
    const { name, health } = this.look;
    const { x } = this;
    const width = health.width * this.share;
    const left = x - width / 2;
    const pill = (wide) => {
      ctx.beginPath();
      ctx.roundRect(left, health.y, wide, health.height, health.height / 2);
    };
    ctx.save();
    if (this.lookId !== (player.path.at(-1) ?? null)) this.label(ctx, this.shownName(player), x, name.y, { size: name.size, bold: true, color: name.color, halo: { color: name.outline, width: name.line } });
    ctx.fillStyle = health.back;
    pill(width);
    ctx.fill();
    const share = Math.max(0, Math.min(1, player.hp / player.maxHp));
    if (share > 0) {
      ctx.fillStyle = health.fill;
      pill(Math.max(health.height, width * share));
      ctx.fill();
    }
    ctx.strokeStyle = health.edge;
    ctx.lineWidth = 1.5;
    pill(width);
    ctx.stroke();
    ctx.restore();
    this.label(ctx, StatSystem.hpText(player), x, health.y + health.height + health.gap, { size: health.size, color: health.color, halo: { color: name.outline, width: name.line } });
  }
}
