import { ELEMENT_SIGNS } from '../data/mage/elements.js';
import { ShapePainter } from './ShapePainter.js';

const TAU = Math.PI * 2;
const OF_KIND = { mark: 'arcane', burn: 'fire', soak: 'water' };

export class ElementSigns {
  static render(ctx, enemies, clock, elements) {
    enemies.forEach((enemy) => {
      const { element } = enemy;
      if (!enemy.alive || !element) return;
      ctx.save();
      ctx.translate(enemy.x, enemy.y);
      if (element.kind === 'ice') ElementSigns.renderIce(ctx, enemy, elements.water.ice.colors);
      else {
        const settings = elements[OF_KIND[element.kind]];
        ctx.globalAlpha = Math.min(1, element.left / ELEMENT_SIGNS.fade);
        if (element.kind === 'burn') ElementSigns.renderFlames(ctx, enemy, settings.colors, clock);
        if (element.kind === 'soak') ElementSigns.renderDrips(ctx, enemy, settings.colors, clock);
        ElementSigns.renderStacks(ctx, enemy, settings, clock);
      }
      ctx.restore();
    });
  }

  static renderStacks(ctx, enemy, { sign }, clock) {
    const { ring, pop } = ELEMENT_SIGNS;
    const { element, radius } = enemy;
    if (enemy.isFlashing?.()) ctx.globalAlpha *= ring.dimmed;
    for (let index = 0; index < element.stacks; index++) {
      const newest = index === element.stacks - 1;
      const grown = newest && element.age < pop.duration ? pop.scale - (pop.scale - 1) * (element.age / pop.duration) : 1;
      const angle = (index - 1) * ring.spread + Math.sin(clock * ring.rate + index) * ring.sway;
      const far = radius + ring.gap;
      ctx.save();
      ctx.translate(Math.cos(angle) * far, Math.sin(angle) * far);
      ShapePainter.draw(ctx, [sign], ring.size * grown);
      ctx.restore();
    }
  }

  static renderFlames(ctx, { element, radius, x }, colors, clock) {
    const { count, height, width, rate, opacity } = ELEMENT_SIGNS.flames;
    const tall = height * (0.6 + 0.25 * element.stacks);
    ctx.save();
    ctx.globalAlpha *= opacity;
    for (const [color, size] of [[colors.deep, 1], [colors.mid, 0.7]]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      for (let index = 0; index < count; index++) {
        const angle = Math.PI * (0.1 + 0.8 * (index / (count - 1)));
        const px = Math.cos(angle) * radius * 0.9;
        const py = Math.sin(angle) * radius * 0.72;
        const beat = 0.75 + 0.25 * Math.sin(clock * rate + index * 2.3 + x);
        const half = width * size;
        ctx.moveTo(px - half, py);
        ctx.quadraticCurveTo(px - half, py - tall * 0.5 * size, px + Math.sin(clock * 5 + index) * 4, py - tall * beat * size);
        ctx.quadraticCurveTo(px + half, py - tall * 0.4 * size, px + half, py);
        ctx.quadraticCurveTo(px, py + half * 0.8, px - half, py);
      }
      ctx.fill();
    }
    ctx.restore();
  }

  static renderDrips(ctx, { element, radius }, colors, clock) {
    const { count, rate, length, width, opacity } = ELEMENT_SIGNS.drips;
    ctx.save();
    ctx.fillStyle = colors.mid;
    ctx.globalAlpha *= 0.14 * element.stacks;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    ctx.fill();
    ctx.globalAlpha *= opacity / (0.14 * element.stacks);
    for (let index = 0; index < count; index++) {
      const share = (clock * rate + index / count) % 1;
      const px = ((index + 0.5) / count - 0.5) * radius * 1.5;
      const py = radius * (0.2 + share * 0.95);
      const size = width * Math.sin(share * Math.PI);
      ctx.beginPath();
      ctx.moveTo(px, py - length * Math.sin(share * Math.PI));
      ctx.quadraticCurveTo(px + size * 1.6, py, px, py + size);
      ctx.quadraticCurveTo(px - size * 1.6, py, px, py - length * Math.sin(share * Math.PI));
      ctx.fill();
    }
    ctx.restore();
  }

  static corners({ radius }, { corners, grow, rough }) {
    return Array.from({ length: corners }, (_, index) => {
      const angle = (index / corners) * TAU + 0.2;
      const far = radius * (grow + Math.sin(index * 5.7) * rough);
      return [Math.cos(angle) * far, Math.sin(angle) * far];
    });
  }

  static renderIce(ctx, enemy, colors) {
    const { shell } = ELEMENT_SIGNS;
    const { element } = enemy;
    const open = Math.min(1, element.age / shell.open);
    const points = ElementSigns.corners(enemy, shell);
    ctx.scale(1.25 - 0.25 * open, 1.25 - 0.25 * open);
    ctx.lineJoin = 'round';
    ctx.beginPath();
    points.forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.closePath();
    ctx.globalAlpha = shell.fill * open;
    ctx.fillStyle = colors.mid;
    ctx.fill();
    ctx.globalAlpha = 0.95 * open;
    ctx.strokeStyle = colors.deep;
    ctx.lineWidth = shell.line + 2;
    ctx.stroke();
    ctx.strokeStyle = colors.core;
    ctx.lineWidth = shell.line - 1;
    ctx.stroke();
    ctx.globalAlpha = 0.6 * open;
    ctx.fillStyle = colors.core;
    ctx.beginPath();
    for (let index = 0; index < shell.facets; index++) {
      const [ax, ay] = points[(index * 2 + 4) % points.length];
      const [bx, by] = points[(index * 2 + 5) % points.length];
      ctx.moveTo(ax * 0.94, ay * 0.94);
      ctx.lineTo(bx * 0.94, by * 0.94);
      ctx.lineTo((ax + bx) * 0.3, (ay + by) * 0.3);
      ctx.closePath();
    }
    ctx.fill();
    const breaking = 1 - Math.min(1, element.left / shell.warn);
    if (breaking <= 0) return;
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = colors.dark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    points.filter((_, index) => index % 3 === 0).forEach(([x, y]) => {
      ctx.moveTo(x, y);
      ctx.lineTo(x * (1 - 0.35 * breaking) + 4, y * (1 - 0.35 * breaking) - 3);
      ctx.lineTo(x * (1 - 0.75 * breaking), y * (1 - 0.75 * breaking));
    });
    ctx.stroke();
  }
}
