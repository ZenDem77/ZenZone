const TAU = Math.PI * 2;

export class KatanaBlade {
  static bend(settings, share, edge) {
    return -edge * settings.curve * share * share;
  }

  static spine(settings, edge, length, from = 0, to = 1, steps = 12) {
    return Array.from({ length: steps + 1 }, (_, index) => {
      const share = from + (to - from) * (index / steps);
      return { x: share * length, y: KatanaBlade.bend(settings, share, edge), share };
    });
  }

  static width(settings, share) {
    const { width, point } = settings;
    const body = width[0] + (width[1] - width[0]) * share;
    return share < point ? body : body * Math.sqrt(Math.max(0, 1 - ((share - point) / (1 - point)) ** 1.6));
  }

  static traceBlade(ctx, settings, edge, length, grow = 0) {
    const line = KatanaBlade.spine(settings, edge, length);
    const side = edge >= 0 ? 1 : -1;
    ctx.beginPath();
    line.forEach(({ x, y, share }, index) => {
      const back = y - side * (KatanaBlade.width(settings, share) * 0.42 + grow);
      if (index === 0) ctx.moveTo(x - grow, back);
      else ctx.lineTo(x + (index === line.length - 1 ? grow : 0), back);
    });
    line.toReversed().forEach(({ x, y, share }) => ctx.lineTo(x, y + side * (KatanaBlade.width(settings, share) * 0.58 + grow)));
    ctx.closePath();
  }

  static render(ctx, settings, { edge = 1, rise = 0, shown = 1, glint = null, light = 0 } = {}) {
    const { length, colors } = settings;
    const reach = length * (1 - rise * 0.62);
    const side = edge >= 0 ? 1 : -1;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (shown > 0.02) {
      ctx.save();
      if (shown < 1) {
        ctx.beginPath();
        ctx.rect(-4, -30, reach * shown + 4, 60);
        ctx.clip();
      }
      if (light > 0) KatanaBlade.renderLight(ctx, settings, edge, reach, light);
      KatanaBlade.traceBlade(ctx, settings, edge, reach, settings.outline);
      ctx.fillStyle = colors.outline;
      ctx.fill();
      KatanaBlade.traceBlade(ctx, settings, edge, reach);
      ctx.fillStyle = colors.steel;
      ctx.fill();
      KatanaBlade.renderTemper(ctx, settings, side, edge, reach);
      if (glint !== null) KatanaBlade.renderGlint(ctx, settings, edge, reach, glint);
      ctx.restore();
    }
    KatanaBlade.renderHandle(ctx, settings);
    ctx.restore();
  }

  static renderTemper(ctx, settings, side, edge, length) {
    const { colors } = settings;
    const line = KatanaBlade.spine(settings, edge, length, 0.03, 0.97, 18);
    ctx.beginPath();
    line.forEach(({ x, y, share }, index) => {
      const wave = 0.06 + 0.1 * Math.sin(share * 34) * (1 - share * 0.5);
      const at = y + side * KatanaBlade.width(settings, share) * wave;
      if (index === 0) ctx.moveTo(x, at);
      else ctx.lineTo(x, at);
    });
    line.toReversed().forEach(({ x, y, share }) => ctx.lineTo(x, y + side * KatanaBlade.width(settings, share) * 0.56));
    ctx.closePath();
    ctx.fillStyle = colors.edge;
    ctx.fill();
    ctx.beginPath();
    line.forEach(({ x, y, share }, index) => {
      const at = y - side * KatanaBlade.width(settings, share) * 0.26;
      if (index === 0) ctx.moveTo(x, at);
      else ctx.lineTo(x, at);
    });
    ctx.strokeStyle = colors.spine;
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }

  static renderLight(ctx, settings, edge, length, light) {
    const line = KatanaBlade.spine(settings, edge, length);
    ctx.save();
    ctx.strokeStyle = settings.colors.glow;
    for (const [width, opacity] of [[18, 0.12], [11, 0.2], [6.5, 0.34]]) {
      ctx.globalAlpha = opacity * light;
      ctx.lineWidth = width * Math.max(1, light);
      ctx.beginPath();
      line.forEach(({ x, y }, index) => (index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.stroke();
    }
    ctx.restore();
  }

  static renderGlint(ctx, settings, edge, length, share) {
    if (share <= 0 || share >= 1) return;
    const strength = Math.sin(Math.PI * share);
    const { x, y } = KatanaBlade.spine(settings, edge, length, share, share, 1)[0];
    const size = 5 + 13 * strength;
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha *= strength;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    for (let ray = 0; ray < 4; ray++) {
      const angle = (ray / 4) * TAU;
      const reach = ray % 2 === 0 ? size * 1.5 : size;
      ctx.lineTo(Math.cos(angle) * reach, Math.sin(angle) * reach);
      ctx.lineTo(Math.cos(angle + TAU / 8) * 1.5, Math.sin(angle + TAU / 8) * 1.5);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  static renderHandle(ctx, settings) {
    const { handle, guard, colors, outline } = settings;
    const half = handle.width / 2;
    ctx.fillStyle = colors.outline;
    ctx.beginPath();
    ctx.roundRect(-handle.length - outline - 1, -half - outline, handle.length + outline + 1, handle.width + outline * 2, 3);
    ctx.fill();
    ctx.fillStyle = colors.handle;
    ctx.beginPath();
    ctx.roundRect(-handle.length, -half, handle.length, handle.width, 2);
    ctx.fill();
    ctx.fillStyle = colors.wrap;
    const step = handle.length / handle.wraps;
    for (let index = 0; index < handle.wraps; index++) {
      const x = -handle.length + step * (index + 0.5);
      ctx.beginPath();
      ctx.moveTo(x - step * 0.3, 0);
      ctx.lineTo(x, -half * 0.72);
      ctx.lineTo(x + step * 0.3, 0);
      ctx.lineTo(x, half * 0.72);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = colors.metal;
    ctx.beginPath();
    ctx.roundRect(-handle.length - 1.5, -half - 0.4, 3.4, handle.width + 0.8, 1.6);
    ctx.fill();
    ctx.fillStyle = colors.outline;
    ctx.beginPath();
    ctx.roundRect(-guard.width / 2 - outline * 0.8, -guard.length / 2 - outline * 0.8, guard.width + outline * 1.6, guard.length + outline * 1.6, 3.4);
    ctx.fill();
    ctx.fillStyle = colors.metal;
    ctx.beginPath();
    ctx.roundRect(-guard.width / 2, -guard.length / 2, guard.width, guard.length, 2.2);
    ctx.fill();
    ctx.fillStyle = colors.guard;
    ctx.beginPath();
    ctx.roundRect(-guard.width / 2 + 0.9, -guard.length / 2 + 1.6, guard.width - 1.8, guard.length - 3.2, 1.4);
    ctx.fill();
  }

  static renderSheath(ctx, settings, { edge = 1 } = {}) {
    const { sheath, colors, outline } = settings;
    const line = KatanaBlade.spine({ ...settings, curve: settings.curve }, edge, sheath.length);
    const trace = (grow) => {
      ctx.beginPath();
      line.forEach(({ x, y, share }, index) => {
        const half = (sheath.width * (1 - share * 0.16)) / 2 + grow;
        if (index === 0) ctx.moveTo(x - grow, y - half);
        else ctx.lineTo(x, y - half);
      });
      const { x, y } = line.at(-1);
      const half = (sheath.width * 0.84) / 2 + grow;
      ctx.quadraticCurveTo(x + half * 1.5, y - half * 0.6, x + half * 1.5, y);
      ctx.quadraticCurveTo(x + half * 1.5, y + half * 0.6, x, y + half);
      line.toReversed().forEach((point) => ctx.lineTo(point.x - (point.share === 0 ? grow : 0), point.y + (sheath.width * (1 - point.share * 0.16)) / 2 + grow));
      ctx.closePath();
    };
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    trace(outline);
    ctx.fillStyle = colors.outline;
    ctx.fill();
    trace(0);
    ctx.fillStyle = colors.sheath;
    ctx.fill();
    ctx.strokeStyle = colors.sheathLight;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    line.slice(1, -1).forEach(({ x, y }, index) => (index === 0 ? ctx.moveTo(x, y - sheath.width * 0.2) : ctx.lineTo(x, y - sheath.width * 0.2)));
    ctx.stroke();
    sheath.bands.forEach(({ at, size, color }) => {
      const { x, y } = KatanaBlade.spine(settings, edge, sheath.length, at, at, 1)[0];
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(x - size / 2, y - sheath.width / 2, size, sheath.width, 1);
      ctx.fill();
    });
    ctx.restore();
  }
}
