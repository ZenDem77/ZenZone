import { KEEPSAKES, KEEPSAKE_VIEW } from '../data/keepsakes.js';

const TAU = Math.PI * 2;

export class KeepsakeRenderer {
  static icon(ctx, id, x, y, radius, found = true) {
    const { missing, outline } = KEEPSAKE_VIEW;
    const { main, dark, light } = KEEPSAKES[id].colors;
    const colors = found ? { main, dark, light, edge: outline } : { main: missing.fill, dark: missing.fill, light: missing.fill, edge: missing.fill };
    ctx.save();
    if (!found) ctx.globalAlpha *= missing.opacity;
    ctx.translate(x, y);
    ctx.scale(radius, radius);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.lineWidth = 0.13;
    ctx.strokeStyle = colors.edge;
    KeepsakeRenderer.shapes[id](ctx, colors);
    ctx.restore();
  }

  static blob(ctx, fill, trace) {
    ctx.beginPath();
    trace();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.stroke();
  }

  static poly(ctx, fill, points) {
    KeepsakeRenderer.blob(ctx, fill, () => {
      points.forEach(([x, y]) => ctx.lineTo(x, y));
      ctx.closePath();
    });
  }

  static shapes = {
    matt: (ctx, { main, dark, light }) => {
      KeepsakeRenderer.blob(ctx, main, () => {
        ctx.moveTo(-0.62, -0.15);
        ctx.quadraticCurveTo(-0.62, 0.72, 0, 1);
        ctx.quadraticCurveTo(0.62, 0.72, 0.62, -0.15);
        ctx.closePath();
      });
      KeepsakeRenderer.blob(ctx, dark, () => {
        ctx.moveTo(-0.8, -0.12);
        ctx.quadraticCurveTo(-0.72, -0.78, 0, -0.8);
        ctx.quadraticCurveTo(0.72, -0.78, 0.8, -0.12);
        ctx.closePath();
      });
      ctx.beginPath();
      ctx.moveTo(0, -0.8);
      ctx.lineTo(0.14, -1.05);
      ctx.stroke();
      ctx.fillStyle = light;
      ctx.beginPath();
      ctx.ellipse(-0.26, 0.28, 0.11, 0.28, 0.2, 0, TAU);
      ctx.fill();
    },
    qyrie: (ctx, { main, dark, light }) => {
      KeepsakeRenderer.blob(ctx, main, () => {
        ctx.arc(0, 0, 0.92, -Math.PI / 2, Math.PI / 2);
        ctx.quadraticCurveTo(0.42, 0, 0, -0.92);
        ctx.closePath();
      });
      KeepsakeRenderer.blob(ctx, dark, () => ctx.arc(-0.12, 0, 0.2, 0, TAU));
      ctx.fillStyle = light;
      ctx.beginPath();
      ctx.arc(0.6, -0.26, 0.11, 0, TAU);
      ctx.fill();
    },
    terence: (ctx, { main, dark, light }) => {
      ctx.save();
      ctx.lineWidth = 0.17;
      ctx.beginPath();
      ctx.moveTo(-0.95, 0.75);
      ctx.lineTo(0.95, -0.75);
      ctx.stroke();
      ctx.restore();
      KeepsakeRenderer.poly(ctx, main, Array.from({ length: 12 }, (_, index) => {
        const angle = (index / 12) * TAU - Math.PI / 2;
        const size = index % 2 ? 0.36 : 0.86;
        return [Math.cos(angle) * size, Math.sin(angle) * size];
      }));
      KeepsakeRenderer.blob(ctx, light, () => ctx.arc(0, 0, 0.2, 0, TAU));
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.arc(0, 0, 0.07, 0, TAU);
      ctx.fill();
    },
    frank: (ctx, { main, dark, light }) => {
      [-0.42, -0.14, 0.14, 0.42].forEach((lean, index) => {
        KeepsakeRenderer.poly(ctx, index % 2 ? light : main, [[lean * 0.5 - 0.11, 1], [lean * 0.5 + 0.11, 1], [lean * 1.9 + 0.1, -0.85 - (index % 2) * 0.16], [lean * 1.9 - 0.12, -0.8 - (index % 2) * 0.16]]);
      });
      KeepsakeRenderer.poly(ctx, dark, [[-0.42, 0.18], [0.42, 0.18], [0.36, 0.46], [-0.36, 0.46]]);
    },
    zen: (ctx, { main, dark, light }) => {
      KeepsakeRenderer.poly(ctx, main, [[-0.95, -0.5], [0.95, -0.62], [0.88, 0.62], [-0.88, 0.7]]);
      KeepsakeRenderer.poly(ctx, light, [[0.42, -0.58], [0.95, -0.62], [0.91, 0.02]]);
      ctx.strokeStyle = dark;
      ctx.lineWidth = 0.13;
      ctx.beginPath();
      ctx.arc(-0.1, -0.02, 0.44, 0.35, Math.PI - 0.35);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-0.34, -0.14, 0.05, 0, TAU);
      ctx.moveTo(0.19, -0.14);
      ctx.arc(0.14, -0.14, 0.05, 0, TAU);
      ctx.stroke();
    },
  };

  static wear(ctx, id, radius) {
    const { main, dark, light } = KEEPSAKES[id].colors;
    ctx.save();
    ctx.scale(radius, radius);
    ctx.lineJoin = 'round';
    ctx.lineWidth = 0.12;
    ctx.strokeStyle = KEEPSAKE_VIEW.outline;
    KeepsakeRenderer.worn[id](ctx, { main, dark, light });
    ctx.restore();
  }

  static worn = {
    matt: (ctx, { dark, light }) => {
      KeepsakeRenderer.blob(ctx, dark, () => {
        ctx.moveTo(-0.72, -0.62);
        ctx.quadraticCurveTo(-0.6, -1.3, 0, -1.34);
        ctx.quadraticCurveTo(0.6, -1.3, 0.72, -0.62);
        ctx.quadraticCurveTo(0, -0.9, -0.72, -0.62);
      });
      ctx.beginPath();
      ctx.moveTo(0, -1.34);
      ctx.lineTo(0.16, -1.62);
      ctx.stroke();
      ctx.fillStyle = light;
      ctx.beginPath();
      ctx.arc(-0.26, -1.02, 0.09, 0, TAU);
      ctx.fill();
    },
    qyrie: (ctx, { main }) => {
      ctx.translate(0.66, -0.66);
      ctx.rotate(0.5);
      KeepsakeRenderer.blob(ctx, main, () => {
        ctx.arc(0, 0, 0.38, -Math.PI / 2, Math.PI / 2);
        ctx.quadraticCurveTo(0.12, 0, 0, -0.38);
        ctx.closePath();
      });
    },
    terence: (ctx, { main, dark }) => {
      KeepsakeRenderer.blob(ctx, main, () => {
        ctx.moveTo(-0.82, 0.5);
        ctx.quadraticCurveTo(0, 1.02, 0.82, 0.5);
        ctx.lineTo(0.74, 0.82);
        ctx.quadraticCurveTo(0, 1.32, -0.74, 0.82);
        ctx.closePath();
      });
      KeepsakeRenderer.poly(ctx, dark, [[0.3, 0.92], [0.62, 0.84], [0.76, 1.5], [0.42, 1.56]]);
    },
    frank: (ctx, { main, dark, light }) => {
      KeepsakeRenderer.blob(ctx, main, () => ctx.ellipse(0, -0.74, 1.14, 0.26, 0, 0, TAU));
      KeepsakeRenderer.blob(ctx, light, () => {
        ctx.moveTo(-0.52, -0.8);
        ctx.quadraticCurveTo(-0.48, -1.42, 0, -1.42);
        ctx.quadraticCurveTo(0.48, -1.42, 0.52, -0.8);
        ctx.closePath();
      });
      ctx.fillStyle = dark;
      ctx.fillRect(-0.52, -0.98, 1.04, 0.16);
    },
    zen: (ctx, { main, dark, light }) => {
      ctx.translate(-0.62, -0.72);
      for (let petal = 0; petal < 5; petal++) {
        ctx.save();
        ctx.rotate((petal / 5) * TAU);
        KeepsakeRenderer.poly(ctx, petal % 2 ? light : main, [[0, 0], [-0.2, -0.36], [0, -0.52], [0.2, -0.36]]);
        ctx.restore();
      }
      KeepsakeRenderer.blob(ctx, dark, () => ctx.arc(0, 0, 0.1, 0, TAU));
    },
  };
}
