const TAU = Math.PI * 2;

export class StandIn {
  constructor({ x, y }, { radius, sides, color }) {
    Object.assign(this, { x, y, radius, sides, color, alive: false, comesApart: true });
  }

  paintBody(ctx) {
    const { x, y, radius, sides, color } = this;
    ctx.beginPath();
    for (let side = 0; side < sides; side++) {
      const angle = (side / sides) * TAU;
      ctx.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  renderFace() {}
}
