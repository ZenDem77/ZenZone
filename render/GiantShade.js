const TAU = Math.PI * 2;

export class GiantShade {
  static draw(ctx, tall, { color, edge, eye, gaze = 0, opacity = 1, fade = null }) {
    ctx.save();
    ctx.scale(tall, tall);
    ctx.globalAlpha *= opacity;
    const melt = (tint) => {
      if (!fade) return tint;
      const shade = ctx.createLinearGradient(0, fade.from, 0, fade.to);
      shade.addColorStop(0, tint);
      shade.addColorStop(1, `${tint}00`);
      return shade;
    };
    ctx.fillStyle = melt(color);
    ctx.beginPath();
    ctx.moveTo(-0.3, 0.05);
    ctx.bezierCurveTo(-0.3, -0.3, -0.34, -0.62, -0.1, -0.72);
    ctx.bezierCurveTo(-0.14, -0.98, 0.14, -0.98, 0.1, -0.72);
    ctx.bezierCurveTo(0.34, -0.62, 0.3, -0.3, 0.3, 0.05);
    ctx.fill();
    ctx.save();
    ctx.globalAlpha *= 0.5;
    ctx.strokeStyle = melt(edge);
    ctx.lineWidth = 1.6 / tall;
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = eye;
    ctx.globalAlpha *= gaze;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(side * 0.04, -0.82, 0.014, 0.022, 0, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }
}
