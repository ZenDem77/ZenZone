import { KIYO_BODY } from '../../data/kiyo/body.js';
import { KiyoCurve } from '../../entities/kiyo/KiyoCurve.js';
import { Smoothness } from '../../systems/Smoothness.js';

const TAU = Math.PI * 2;
const { skin, colors } = KIYO_BODY;

export class KiyoSkin {
  static runs(stations) {
    return KiyoCurve.risen(KiyoCurve.of(stations));
  }

  static wrap(ctx, runs, { flash = false } = {}) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const run of [...runs].reverse()) {
      for (let end = run.length - 1; end > 0; end -= skin.chunk) KiyoSkin.piece(ctx, run.slice(Math.max(0, end - skin.chunk), end + 1), { flash, tip: false, shaded: false });
    }
    ctx.restore();
  }

  static draw(ctx, stations, { flash = false, time = 0 } = {}) {
    const runs = KiyoSkin.runs(stations);
    if (!runs.length) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const run of runs.reverse()) {
      KiyoSkin.foam(ctx, run, time);
      for (let end = run.length - 1; end > 0; end -= skin.chunk) KiyoSkin.piece(ctx, run.slice(Math.max(0, end - skin.chunk), end + 1), { flash, tip: end === run.length - 1 });
    }
    ctx.restore();
  }

  static faded(ctx, opacity, draw) {
    const before = ctx.globalAlpha;
    ctx.globalAlpha = before * opacity;
    draw();
    ctx.globalAlpha = before;
  }

  static piece(ctx, run, { flash, tip, shaded = true }) {
    if (shaded) KiyoSkin.shade(ctx, run);
    ctx.fillStyle = flash ? colors.hit : colors.base;
    ctx.beginPath();
    KiyoCurve.ribbon(ctx, run, ({ half }) => half, ({ half }) => -half);
    ctx.fill();
    if (tip && run.at(-1).z > 0) KiyoSkin.cap(ctx, run.at(-1));
    if (flash) return;
    skin.bands.forEach(({ color, width, lean }) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      KiyoCurve.ribbon(ctx, run, ({ half, lit }) => half * (lit * lean + width), ({ half, lit }) => half * (lit * lean - width));
      ctx.fill();
    });
    KiyoSkin.blotches(ctx, run);
    if (Smoothness.look.glitter) KiyoSkin.scales(ctx, run, 'half', skin.scales.opacity);
    KiyoSkin.lights(ctx, run);
  }

  static cap(ctx, { x, y, half }) {
    ctx.beginPath();
    ctx.arc(x, y, half, 0, TAU);
    ctx.fill();
  }

  static shade(ctx, run) {
    const { x: dx, y: dy, opacity } = skin.shade;
    if (!run.some(({ z }) => z > 0.05)) return;
    const lifted = run.map((point) => ({ ...point, x: point.x + dx * point.radius * Math.max(0, point.z + 0.25), y: point.y + dy * point.radius * Math.max(0, point.z + 0.25) }));
    ctx.fillStyle = colors.shadow;
    KiyoSkin.faded(ctx, opacity, () => {
      ctx.beginPath();
      KiyoCurve.ribbon(ctx, lifted, ({ half }) => half, ({ half }) => -half);
      ctx.fill();
    });
  }

  static foam(ctx, run, time) {
    const { gap, line, opacity, wobble, outer, outerOpacity } = skin.foam;
    const edge = (way, out) => (point) => way * (point.half + out + wobble * Math.sin(point.along * 0.09 + time * 4));
    const ends = [run[0], run.at(-1)].map(({ z }) => z < -0.6);
    ctx.strokeStyle = colors.foam;
    for (const wet of KiyoCurve.runs(run, ({ dry, z }) => !dry && z < 1)) {
      const stroke = (away, width, share) => KiyoSkin.faded(ctx, share, () => {
        ctx.lineWidth = width;
        ctx.beginPath();
        KiyoCurve.side(ctx, wet, edge(1, away));
        const back = [...wet].reverse();
        KiyoCurve.side(ctx, back, edge(-1, away), !(ends[1] && back[0] === run.at(-1)));
        if (ends[0] && wet[0] === run[0] && back[0] === run.at(-1) && ends[1]) ctx.closePath();
        ctx.stroke();
      });
      stroke(gap, line, opacity);
      if (Smoothness.look.glitter) stroke(outer + 5 * Math.sin(time * 2.2), line * 0.8, outerOpacity);
    }
  }

  static marks(run, every) {
    const from = Math.ceil(run[0].along / every) * every;
    const result = [];
    for (let along = from; along < run.at(-1).along; along += every) result.push(along);
    return result;
  }

  static blotches(ctx, run) {
    const { every, long, width, opacity } = skin.blotch;
    ctx.fillStyle = colors.blotch;
    KiyoSkin.faded(ctx, opacity, () => {
      ctx.beginPath();
      KiyoSkin.marks(run, every).forEach((along) => {
        const { x, y, nx, ny, fx, fy, half, lit } = KiyoCurve.at(run, along);
        const [cx, cy] = [x + nx * half * lit * 0.24, y + ny * half * lit * 0.24];
        const across = half * width;
        ctx.moveTo(cx + nx * across, cy + ny * across);
        ctx.quadraticCurveTo(cx + fx * long * 0.7, cy + fy * long * 0.7, cx - nx * across, cy - ny * across);
        ctx.quadraticCurveTo(cx - fx * long * 0.7, cy - fy * long * 0.7, cx + nx * across, cy + ny * across);
      });
      ctx.fill();
    });
  }

  static scales(ctx, run, width, opacity) {
    const { gap, lean, across, reach, line } = skin.scales;
    const first = run[0].along;
    const last = run.at(-1).along;
    ctx.strokeStyle = colors.scale;
    ctx.lineWidth = line;
    KiyoSkin.faded(ctx, opacity, () => {
      ctx.beginPath();
      for (let along = Math.ceil((first - lean) / gap) * gap; along < last + lean; along += gap) {
        for (const way of [-1, 1]) {
          let drawing = false;
          for (let step = 0; step <= across; step++) {
            const turn = (step / across) * 2 - 1;
            const at = along + way * lean * turn;
            if (at < first || at > last) {
              drawing = false;
              continue;
            }
            const point = KiyoCurve.at(run, at);
            const out = Math.sin(turn * reach) * point[width];
            const x = point.x + point.nx * out;
            const y = point.y + point.ny * out;
            if (drawing) ctx.lineTo(x, y);
            else ctx.moveTo(x, y);
            drawing = true;
          }
        }
      }
      ctx.stroke();
    });
  }

  static lights(ctx, run) {
    const { gleam, rim } = skin;
    const side = run[Math.floor(run.length / 2)].lit >= 0 ? 1 : -1;
    ctx.strokeStyle = colors.rim;
    ctx.lineWidth = rim.line;
    KiyoSkin.faded(ctx, rim.opacity, () => {
      ctx.beginPath();
      KiyoCurve.side(ctx, run, ({ half }) => side * half * rim.at);
      ctx.stroke();
    });
    ctx.fillStyle = colors.gleam;
    KiyoSkin.faded(ctx, gleam.opacity, () => {
      ctx.beginPath();
      KiyoSkin.marks(run, gleam.every).forEach((along) => {
        const turn = Math.abs(Math.sin(along * 12.9898));
        const long = gleam.long[0] + (gleam.long[1] - gleam.long[0]) * turn;
        const [from, middle, to] = [along, along + long / 2, along + long].map((at) => KiyoCurve.at(run, at));
        const spot = ({ x, y, nx, ny, half, lit }, out) => [x + nx * (lit * half * (gleam.lean + 0.12 * turn) + out), y + ny * (lit * half * (gleam.lean + 0.12 * turn) + out)];
        ctx.moveTo(...spot(from, 0));
        ctx.quadraticCurveTo(...spot(middle, gleam.wide * (0.5 + turn)), ...spot(to, 0));
        ctx.quadraticCurveTo(...spot(middle, -gleam.wide * 0.3), ...spot(from, 0));
      });
      ctx.fill();
    });
  }

  static under(ctx, stations, strength = 1) {
    if (strength <= 0) return;
    const { from, to, layers, opacity, wide, narrower, round, gleam } = KIYO_BODY.under;
    const curve = KiyoCurve.of(stations, 2);
    ctx.save();
    ctx.globalAlpha *= strength;
    ctx.fillStyle = colors.shadow;
    for (let layer = 0; layer < layers; layer++) {
      const depth = from + ((to - from) * layer) / (layers - 1);
      const width = wide - layer * narrower;
      const reach = ({ radius, z }) => Math.max(0, radius) * width * Math.sqrt(Math.min(1, (z - depth) / round));
      KiyoSkin.faded(ctx, opacity, () => {
        ctx.beginPath();
        KiyoCurve.runs(curve, ({ z }) => z > depth).forEach((run) => KiyoCurve.ribbon(ctx, run, reach, (point) => -reach(point)));
        ctx.fill();
      });
    }
    KiyoSkin.sunk(ctx, curve);
    ctx.restore();
  }

  static sunk(ctx, curve) {
    const { gleam, scales } = KIYO_BODY.under;
    if (!Smoothness.look.glitter) return;
    const near = ({ z }) => Math.max(0, Math.min(1, (z - gleam.from) / (gleam.to - gleam.from)));
    ctx.lineCap = 'round';
    for (const run of KiyoCurve.runs(curve, ({ z }) => z > gleam.from && z < 0.9)) {
      for (let end = run.length - 1; end > 0; end -= gleam.chunk) {
        const part = run.slice(Math.max(0, end - gleam.chunk), end + 1);
        const seen = near(part[Math.floor(part.length / 2)]);
        KiyoSkin.scales(ctx, part, 'radius', scales * seen);
        ctx.strokeStyle = colors.deepGleam;
        ctx.lineWidth = gleam.line;
        KiyoSkin.faded(ctx, gleam.opacity * seen, () => {
          ctx.beginPath();
          KiyoCurve.side(ctx, part, ({ radius, lit }) => lit * radius * 0.66);
          ctx.stroke();
        });
      }
    }
  }
}
