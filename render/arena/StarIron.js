import { OLD_STAR } from '../../data/yori/oldStar.js';
import { BladeArt } from '../bosses/BladeArt.js';
import { SeededRandom } from '../SeededRandom.js';

const TAU = Math.PI * 2;
const polar = (angle, reach) => [Math.cos(angle) * reach, Math.sin(angle) * reach];

export class StarIron {
  static paint(ctx, half = OLD_STAR.half) {
    const random = new SeededRandom(OLD_STAR.seed);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    StarIron.sand(ctx, new SeededRandom(OLD_STAR.seed + 1), half);
    OLD_STAR.blades.forEach((blade) => StarIron.blade(ctx, random, blade));
    StarIron.standing(ctx);
    StarIron.hub(ctx, random);
  }

  static ground(ctx, half) {
    const { horizon } = OLD_STAR;
    ctx.beginPath();
    ctx.moveTo(-half, half);
    for (let x = -half; x <= half; x += 40) ctx.lineTo(x, horizon + Math.sin(x * 0.006) * 9 + Math.sin(x * 0.017 + 2) * 5);
    ctx.lineTo(half, half);
    ctx.closePath();
  }

  static sand(ctx, random, half) {
    const share = (half / OLD_STAR.half) ** 2;
    const { horizon, colors, dunes, grains } = OLD_STAR;
    const far = ctx.createLinearGradient(0, horizon - 15, 0, horizon + 420);
    far.addColorStop(0, colors.crest);
    far.addColorStop(0.16, colors.sandLight);
    far.addColorStop(1, colors.sand);
    ctx.save();
    StarIron.ground(ctx, half);
    ctx.fillStyle = far;
    ctx.fill();
    ctx.clip();
    for (let index = 0; index < dunes.count * share; index++) {
      const y = horizon + 20 + (half - horizon) * ((index + random.next()) / (dunes.count * share));
      const near = Math.min(1, 0.35 + (y - horizon) / 900);
      StarIron.dune(ctx, random.range(-half, half), y, random.range(...dunes.wide) * near, random.range(...dunes.tall) * near);
    }
    for (let index = 0; index < grains * share; index++) {
      ctx.globalAlpha = random.range(0.1, 0.4);
      ctx.fillStyle = index % 3 ? colors.sandDark : colors.crest;
      ctx.fillRect(random.range(-half, half), random.range(horizon, half), random.range(2, 5), 2);
    }
    ctx.restore();
  }

  static dune(ctx, x, y, wide, tall) {
    const { colors } = OLD_STAR;
    const crest = (drop) => {
      ctx.beginPath();
      ctx.moveTo(x - wide, y + drop);
      ctx.bezierCurveTo(x - wide * 0.4, y - tall + drop, x + wide * 0.1, y - tall * 1.5 + drop, x + wide, y + drop);
    };
    crest(0);
    ctx.quadraticCurveTo(x + wide * 0.1, y + tall * 1.8, x - wide, y);
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = colors.sandDark;
    ctx.fill();
    crest(-2);
    ctx.globalAlpha = 0.42;
    ctx.strokeStyle = colors.crest;
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  static blade(ctx, random, { angle, size, broken = 0 }) {
    const { colors, blade: { from, line, drop } } = OLD_STAR;
    const place = () => {
      ctx.translate(...polar(angle, from));
      ctx.rotate(angle);
      ctx.scale(size, size);
    };
    const outline = () => {
      if (broken) StarIron.stump(ctx, broken);
      else BladeArt.trace(ctx);
    };
    ctx.save();
    ctx.translate(0, drop);
    place();
    outline();
    ctx.fillStyle = colors.side;
    ctx.strokeStyle = colors.ink;
    ctx.lineWidth = line;
    ctx.stroke();
    ctx.fill();
    ctx.restore();
    ctx.save();
    place();
    outline();
    ctx.strokeStyle = colors.ink;
    ctx.lineWidth = line;
    ctx.stroke();
    const face = ctx.createLinearGradient(0, -0.16, 0.1, 0.42);
    face.addColorStop(0, colors.ironDark);
    face.addColorStop(0.62, colors.iron);
    face.addColorStop(1, colors.ironLight);
    ctx.fillStyle = face;
    ctx.fill();
    ctx.clip();
    StarIron.bladeMarks(ctx, random, broken ? 0 : OLD_STAR.blade.drifts);
    ctx.restore();
  }

  static stump(ctx, at) {
    ctx.beginPath();
    ctx.moveTo(-0.12, 0.1);
    ctx.quadraticCurveTo(0.06, 0.25, at, 0.31);
    [[at + 0.05, 0.25], [at - 0.01, 0.2], [at + 0.07, 0.13], [at + 0.02, 0.07], [at + 0.05, 0]].forEach((point) => ctx.lineTo(...point));
    ctx.quadraticCurveTo(0.1, -0.03, -0.02, -0.16);
    ctx.closePath();
  }

  static bladeMarks(ctx, random, drifts) {
    const { colors, blade: { scars } } = OLD_STAR;
    const curve = (shift, color, width, opacity) => {
      ctx.beginPath();
      ctx.moveTo(-0.12, 0.1 - shift);
      ctx.quadraticCurveTo(0.28, 0.46 - shift, 0.66, 0.3 - shift);
      ctx.quadraticCurveTo(0.92, 0.18 - shift * 0.6, 1, -0.16);
      ctx.globalAlpha = opacity;
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    };
    curve(0, colors.worn, 0.05, 0.55);
    curve(0.034, colors.ink, 0.006, 0.7);
    curve(0.15, colors.ink, 0.014, 0.6);
    curve(0.158, colors.worn, 0.003, 0.4);
    for (let index = 0; index < scars; index++) {
      const [x, y, long] = [random.range(0, 0.9), random.range(0, 0.3), random.range(0.02, 0.09)];
      ctx.globalAlpha = random.range(0.15, 0.4);
      ctx.strokeStyle = index % 2 ? colors.worn : colors.ink;
      ctx.lineWidth = 0.003;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + long, y + random.range(-0.03, 0.03));
      ctx.stroke();
    }
    for (let index = 0; index < drifts; index++) {
      const share = (index + random.next()) / drifts;
      const wide = random.range(0.07, 0.16);
      const y = -0.02 + Math.sin(share * 2.6) * 0.06;
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = colors.sandLight;
      ctx.beginPath();
      ctx.ellipse(0.16 + share * 0.8, y, wide, random.range(0.018, 0.05), random.range(-0.2, 0.2), 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  static standing(ctx) {
    const { colors, standing: { x, y, size, lean } } = OLD_STAR;
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = colors.ink;
    ctx.beginPath();
    ctx.ellipse(x + size * 0.1, y + 8, size * 0.42, size * 0.07, 0.1, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - size, y - size * 1.4, size * 2, size * 1.4);
    ctx.clip();
    ctx.translate(x, y);
    ctx.rotate(-Math.PI / 2 + lean);
    ctx.scale(size, size);
    BladeArt.trace(ctx);
    ctx.strokeStyle = colors.ink;
    ctx.lineWidth = 0.05;
    ctx.stroke();
    ctx.fillStyle = colors.iron;
    ctx.fill();
    ctx.clip();
    [[colors.ironLight, 0.2, 0.7], [colors.worn, 0.045, 0.8]].forEach(([color, width, opacity]) => {
      ctx.globalAlpha = opacity;
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(-0.12, 0.1);
      ctx.quadraticCurveTo(0.28, 0.46, 0.66, 0.3);
      ctx.quadraticCurveTo(0.92, 0.18, 1, -0.16);
      ctx.stroke();
    });
    ctx.restore();
    StarIron.dune(ctx, x + size * 0.03, y + 6, size * 0.36, 15);
    ctx.restore();
  }

  static disc(ctx, radius) {
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
  }

  static hub(ctx, random) {
    const { hub, thick, colors } = OLD_STAR;
    ctx.save();
    ctx.translate(0, thick);
    StarIron.disc(ctx, hub);
    ctx.fillStyle = colors.side;
    ctx.strokeStyle = colors.ink;
    ctx.lineWidth = 12;
    ctx.stroke();
    ctx.fill();
    ctx.restore();
    StarIron.disc(ctx, hub);
    ctx.strokeStyle = colors.ink;
    ctx.lineWidth = 12;
    ctx.stroke();
    const face = ctx.createRadialGradient(-80, -170, 60, 0, 0, hub);
    face.addColorStop(0, colors.ironLight);
    face.addColorStop(0.5, colors.iron);
    face.addColorStop(1, colors.ironDark);
    ctx.fillStyle = face;
    ctx.fill();
    ctx.save();
    ctx.clip();
    StarIron.plates(ctx, random);
    StarIron.rust(ctx, random);
    StarIron.emblem(ctx);
    StarIron.rings(ctx);
    StarIron.rivets(ctx);
    StarIron.scratches(ctx, random);
    StarIron.cuts(ctx);
    StarIron.disc(ctx, hub);
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = colors.worn;
    ctx.lineWidth = 14;
    ctx.stroke();
    ctx.restore();
  }

  static plates(ctx, random) {
    const { colors, plates: { inner, outer, count } } = OLD_STAR;
    for (let index = 0; index < count; index++) {
      const [from, to] = [(index / count) * TAU, ((index + 1) / count) * TAU];
      ctx.globalAlpha = random.range(0.03, 0.2);
      ctx.fillStyle = index % 2 ? colors.ironDark : colors.ironLight;
      ctx.beginPath();
      ctx.arc(0, 0, outer, from, to);
      ctx.arc(0, 0, inner, to, from, true);
      ctx.fill();
      StarIron.line(ctx, polar(from, inner), polar(from, outer), 4);
    }
    ctx.globalAlpha = 1;
  }

  static line(ctx, from, to, width) {
    const { colors } = OLD_STAR;
    [[colors.ink, width, 0, 0.75], [colors.worn, width * 0.35, width * 0.7, 0.3]].forEach(([color, wide, shift, opacity]) => {
      ctx.globalAlpha = opacity;
      ctx.strokeStyle = color;
      ctx.lineWidth = wide;
      ctx.beginPath();
      ctx.moveTo(from[0], from[1] + shift);
      ctx.lineTo(to[0], to[1] + shift);
      ctx.stroke();
    });
  }

  static rust(ctx, random) {
    const { colors, rust: { count, size, opacity }, solid } = OLD_STAR;
    for (let index = 0; index < count; index++) {
      const [x, y] = polar(random.range(0, TAU), Math.sqrt(random.next()) * solid);
      const wide = random.range(...size);
      ctx.globalAlpha = random.range(...opacity);
      ctx.fillStyle = index % 3 ? colors.rust : colors.ink;
      for (let lump = 0; lump < 4; lump++) {
        ctx.beginPath();
        ctx.ellipse(x + random.range(-0.6, 0.6) * wide, y + random.range(-0.4, 0.4) * wide, wide * random.range(0.35, 0.75), wide * random.range(0.2, 0.45), random.range(0, TAU), 0, TAU);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  static emblem(ctx) {
    const { colors, blades, emblem: { size, opacity } } = OLD_STAR;
    blades.forEach(({ angle }) => {
      ctx.save();
      ctx.rotate(angle);
      ctx.scale(size, size);
      BladeArt.trace(ctx);
      ctx.globalAlpha = opacity;
      ctx.fillStyle = colors.inlay;
      ctx.strokeStyle = colors.ink;
      ctx.lineWidth = 0.04;
      ctx.stroke();
      ctx.fill();
      ctx.globalAlpha = 0.3;
      ctx.strokeStyle = colors.worn;
      ctx.lineWidth = 0.01;
      ctx.stroke();
      ctx.restore();
    });
    StarIron.disc(ctx, size * 0.3);
    ctx.globalAlpha = 1;
    ctx.fillStyle = colors.ironDark;
    ctx.fill();
    ctx.strokeStyle = colors.ink;
    ctx.lineWidth = 8;
    ctx.stroke();
  }

  static rings(ctx) {
    const { colors, rings } = OLD_STAR;
    rings.forEach(([reach, width]) => {
      [[colors.ink, reach, width, 0.8], [colors.worn, reach + width * 0.75, Math.max(1.5, width * 0.25), 0.35]].forEach(([color, radius, line, opacity]) => {
        StarIron.disc(ctx, radius);
        ctx.globalAlpha = opacity;
        ctx.strokeStyle = color;
        ctx.lineWidth = line;
        ctx.stroke();
      });
    });
    ctx.globalAlpha = 1;
  }

  static rivets(ctx) {
    const { colors, rivets } = OLD_STAR;
    rivets.forEach(({ reach, count, size }) => {
      for (let index = 0; index < count; index++) {
        const [x, y] = polar(((index + 0.5) / count) * TAU, reach);
        [[colors.ink, size + 2, 0], [colors.ironLight, size, 0], [colors.worn, size * 0.4, -size * 0.35]].forEach(([color, radius, shift]) => {
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(x + shift, y + shift, radius, 0, TAU);
          ctx.fill();
        });
      }
    });
  }

  static scratches(ctx, random) {
    const { colors, scratches: { count, long, opacity }, solid } = OLD_STAR;
    for (let index = 0; index < count; index++) {
      const [x, y] = polar(random.range(0, TAU), Math.sqrt(random.next()) * solid);
      const angle = Math.atan2(y, x) + Math.PI / 2 + random.range(-0.5, 0.5);
      const [dx, dy] = polar(angle, random.range(...long));
      ctx.globalAlpha = random.range(...opacity);
      ctx.strokeStyle = index % 3 ? colors.worn : colors.ink;
      ctx.lineWidth = random.range(1, 2.6);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + dx * 0.5 + dy * 0.06, y + dy * 0.5 - dx * 0.06, x + dx, y + dy);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  static cuts(ctx) {
    const { colors, cuts } = OLD_STAR;
    cuts.forEach(([x, y, angle, long]) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      [[colors.worn, 7, 3, 0.35], [colors.ink, 6, 0, 0.9]].forEach(([color, wide, shift, opacity]) => {
        ctx.globalAlpha = opacity;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(-long / 2, shift);
        ctx.quadraticCurveTo(0, shift - wide, long / 2, shift);
        ctx.quadraticCurveTo(0, shift + wide, -long / 2, shift);
        ctx.fill();
      });
      ctx.restore();
    });
  }
}
