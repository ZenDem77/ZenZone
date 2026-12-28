import { SOLID_ULTIMATE } from '../../../data/ultimates/solid.js';
import { Camera } from '../../../world/Camera.js';

const { unit, picture, foes } = SOLID_ULTIMATE;

export class BattleGround {
  constructor(state, ultimate) {
    this.state = state;
    this.origin = ultimate.origin;
    this.middle = { x: (ultimate.origin.x + ultimate.center.x) / 2, y: (ultimate.origin.y + ultimate.center.y) / 2 };
    this.grassy = Boolean(state.map.landscape);
    this.foes = ultimate.actors ?? this.gather(ultimate);
  }

  static canvas(width, height) {
    return Object.assign(document.createElement('canvas'), { width, height });
  }

  place({ x, y }, high = 0) {
    return [(x - this.origin.x) / unit, high, (y - this.origin.y) / unit];
  }

  get patch() {
    const { width, height } = picture;
    const [x, , z] = this.place({ x: this.middle.x - width / 2, y: this.middle.y - height / 2 });
    return [x, z, width / unit, height / unit];
  }

  gather({ center, targets }) {
    const { most, reach } = foes;
    const away = (enemy) => Math.hypot(enemy.x - center.x, enemy.y - center.y) - (targets.includes(enemy) ? reach * unit : 0);
    return this.state.nearEnemies().filter((enemy) => enemy.alive && !enemy.isBody && away(enemy) < reach * unit).sort((a, b) => away(a) - away(b)).slice(0, most);
  }

  paintGround() {
    const { state, middle } = this;
    const { width, height } = picture;
    const canvas = BattleGround.canvas(width, height);
    const ctx = canvas.getContext('2d');
    const camera = new Camera(width, height);
    camera.frame(middle.x, middle.y, 1);
    camera.apply(ctx);
    state.map.render(ctx, camera, []);
    state.renderArea(ctx, state.game.clock);
    return canvas;
  }

  paintFoes() {
    const { cell, columns, most, margin } = foes;
    const canvas = BattleGround.canvas(cell * columns, cell * Math.ceil(most / columns));
    const ctx = canvas.getContext('2d');
    const { clock } = this.state.game;
    this.foes.forEach((enemy, index) => {
      const scale = cell / 2 / (enemy.radius * margin);
      ctx.save();
      ctx.beginPath();
      ctx.rect((index % columns) * cell + 1, Math.floor(index / columns) * cell + 1, cell - 2, cell - 2);
      ctx.clip();
      ctx.translate(((index % columns) + 0.5) * cell, (Math.floor(index / columns) + 0.5) * cell);
      ctx.scale(scale, scale);
      ctx.translate(-enemy.x, -enemy.y);
      enemy.paintBody(ctx, null, enemy, clock);
      enemy.renderFace(ctx, clock, enemy);
      ctx.restore();
    });
    return canvas;
  }

  cell(index) {
    const { columns, most } = foes;
    const rows = Math.ceil(most / columns);
    return [(index % columns) / columns, Math.floor(index / columns) / rows, 1 / columns, 1 / rows];
  }

  blocks(paths) {
    const { most, reach, tall } = SOLID_ULTIMATE.blocks;
    const [middleX, , middleZ] = this.place(this.middle);
    const hides = ({ left, right, back, front }) => paths.some(({ at, look }) => Array.from({ length: 12 }, (_, step) => step / 12).some((share) => {
      const [x, y, z] = at.map((value, axis) => value + (look[axis] - value) * share);
      const room = 1.6 - share;
      return y < tall + 0.7 && x > left - room && x < right + room && z > back - room && z < front + room;
    }));
    return this.state.map.obstacles
      .filter(({ kind }) => !kind)
      .map(({ x, y, width, height }) => {
        const [left, , back] = this.place({ x, y });
        const [right, , front] = this.place({ x: x + width, y: y + height });
        return { left, right, back, front, away: Math.hypot((left + right) / 2 - middleX, (back + front) / 2 - middleZ) };
      })
      .filter((block) => block.away < reach && !hides(block))
      .sort((a, b) => a.away - b.away)
      .slice(0, most);
  }
}
