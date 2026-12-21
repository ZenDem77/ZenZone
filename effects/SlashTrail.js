export class SlashTrail {
  static render(ctx, center, inner, outer, tail, head, settings, { colors, opacity, fade }) {
    if (Math.abs(head - tail) < 1e-4 || outer <= inner) return;
    const { segments, bands, strands, drift, strandFade, bodyFade, envelope, lead: leadSettings } = settings;
    const lead = 1 - Math.min(1, fade / leadSettings.release);
    const shapeAt = (t, part) => SlashTrail.profile(t, part, lead, leadSettings.rise);
    const span = outer - inner;
    const angleAt = (t) => tail + (head - tail) * t;
    const point = (t, radius) => ({ x: center.x + Math.cos(angleAt(t)) * radius, y: center.y + Math.sin(angleAt(t)) * radius });
    const body = 1 - fade;
    ctx.save();
    if (body > 0) {
      ctx.globalAlpha = opacity * body ** bodyFade;
      bands.forEach((band) => {
        const depth = (t) => span * band.share * body * shapeAt(t, band);
        SlashTrail.fillRibbon(ctx, segments, point, band.start, band.end, () => outer, (t) => outer - depth(t), colors[band.tone]);
      });
    }
    strands.forEach((strand) => {
      const from = strand.from + (strand.to - strand.from) * fade * strand.eat;
      if (from >= strand.to) return;
      const shift = drift * (strand.driftScale ?? 1) * fade;
      const radius = (t) => outer - span * strand.depth * shapeAt(t, envelope) + shift;
      const width = strand.width * span * (1 - fade * strand.thin);
      const half = (t) => (width / 2) * Math.sin(Math.PI * Math.min(1, Math.max(0, (t - from) / (strand.to - from)))) ** 0.6;
      ctx.globalAlpha = opacity * strand.opacity * (1 - fade) ** strandFade;
      SlashTrail.fillRibbon(ctx, segments, point, from, strand.to, (t) => radius(t) + half(t), (t) => radius(t) - half(t), colors[strand.tone]);
    });
    ctx.restore();
  }

  static profile(t, { start, end, shape }, lead, rise) {
    const clamp = (value) => Math.min(1, Math.max(0, value));
    const crescent = Math.sin(Math.PI * clamp((t - start) / (end - start)) ** shape);
    if (lead <= 0) return crescent;
    const leading = Math.sin((Math.PI / 2) * clamp((t - start) / ((1 - start) * rise)));
    return crescent + (leading - crescent) * lead;
  }

  static fillRibbon(ctx, segments, point, from, to, outer, inner, color) {
    const steps = Math.max(2, Math.round(segments * (to - from)));
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const t = from + (to - from) * (i / steps);
      const p = point(t, outer(t));
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    for (let i = steps; i >= 0; i--) {
      const t = from + (to - from) * (i / steps);
      const p = point(t, inner(t));
      ctx.lineTo(p.x, p.y);
    }
    ctx.closePath();
    ctx.fill();
  }
}
