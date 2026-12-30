import { DAGGER_SIGN } from '../../data/dagger/signs.js';
import { HudSpots } from '../../ui/HudSpots.js';
import { ComboSign } from '../reaper/ComboSign.js';

export class RowSign extends ComboSign {
  get look() {
    return DAGGER_SIGN;
  }

  reset() {
    super.reset();
    this.anchor = null;
    this.away = null;
  }

  static anchorOf(player) {
    return (player.domain && player.lock.target) || player;
  }

  get half() {
    const { half, wide } = this.look.place;
    return this.inside ? wide : half;
  }

  spots(anchor, player) {
    const { offsets, tall, under, gap, further, numbers } = this.look.place;
    if (anchor === player) return offsets.map((y) => ({ x: 0, y }));
    const { radius } = anchor;
    const [up, down, aside] = [-(radius + numbers.rise + tall + gap), radius + under + tall + gap, Math.max(radius + gap, numbers.half) + this.half];
    const near = [{ x: 0, y: up }, { x: 0, y: down }, { x: aside, y: 0 }, { x: -aside, y: 0 }];
    const corners = [[1, -1], [-1, -1], [1, 1], [-1, 1]].map(([x, y]) => ({ x: x * (this.half * 0.7 + radius), y: y < 0 ? up : down + further }));
    return [...near, ...corners, { x: 0, y: down + further }];
  }

  room({ x, y }, enemies) {
    const { tall, over, under, ring } = this.look.place;
    return enemies.filter((enemy) => {
      if (!enemy.alive) return false;
      const reach = enemy.radius + (enemy.state === 'windup' ? ring : 0);
      return Math.abs(enemy.x - x) < this.half + reach && y + tall > enemy.y - Math.max(reach, enemy.radius + over) && y - tall < enemy.y + Math.max(reach, enemy.radius + under);
    }).length;
  }

  outside({ x, y }, view) {
    if (!view) return 0;
    const { tall, inset } = this.look.place;
    const over = [view.left + inset.x - (x - this.half), x + this.half - (view.right - inset.x), view.top + inset.top - (y - tall), y + tall - (view.bottom - inset.bottom)];
    return over.reduce((sum, value) => sum + Math.max(0, value), 0);
  }

  inNumbers({ x, y }, target) {
    if (!target) return 0;
    const { tall, numbers } = this.look.place;
    return Math.abs(target.x - x) < this.half + numbers.half && y + tall > target.y - target.radius - numbers.rise && y - tall < target.y ? 1 : 0;
  }

  buttons({ x, y }, hud) {
    const { tall } = this.look.place;
    return hud.filter((spot) => Math.abs(spot.x - x) < this.half + spot.radius && Math.abs(spot.y - y) < tall + spot.radius).length;
  }

  update(realDt, player, enemies, view = null) {
    this.inside = player.domain !== null;
    super.update(realDt, player, enemies);
    const anchor = RowSign.anchorOf(player);
    const hud = view ? HudSpots.inWorld(view) : [];
    const cost = (spot) => {
      const at = { x: anchor.x + spot.x, y: anchor.y + spot.y };
      const covers = anchor !== player && this.room(at, [anchor]) > 0 ? 100 : 0;
      const self = anchor !== player && this.room(at, [player]) > 0 ? 3 : 0;
      return this.outside(at, view) * 10 + covers + self + this.buttons(at, hud) * 20 + this.inNumbers(at, player.lock.target) * 4 + this.room(at, enemies);
    };
    const spots = this.spots(anchor, player);
    const goal = spots.reduce((best, spot) => (cost(spot) < cost(best) ? spot : best));
    if (!this.away || this.quiet) this.away = { ...goal };
    else if (anchor !== this.anchor) this.away = { x: this.away.x + this.anchor.x - anchor.x, y: this.away.y + this.anchor.y - anchor.y };
    this.anchor = anchor;
    const share = 1 - Math.exp(-this.look.place.follow * realDt);
    this.away.x += (goal.x - this.away.x) * share;
    this.away.y += (goal.y - this.away.y) * share;
    this.offset = this.away.y;
  }

  get quiet() {
    return this.marks.length === 0 && !this.word;
  }

  isClear() {
    return true;
  }

  spot(player) {
    const { x, y } = this.anchor ?? RowSign.anchorOf(player);
    return { x: x + (this.away?.x ?? 0), y: y + (this.away?.y ?? this.offset) };
  }

  render(ctx, player) {
    if (this.quiet) return;
    const { x, y } = this.spot(player);
    ctx.save();
    ctx.translate(x, y);
    if (this.marks.length > 0) this.renderMarks(ctx);
    if (this.word) this.renderWord(ctx, this.word);
    ctx.restore();
  }

  mark(ctx, kind, size) {
    const { colors } = this.look;
    ctx.lineJoin = 'round';
    for (const [color, width] of [[colors.dark, 4], [colors.bone, 0]]) {
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      if (kind === 'L') {
        for (const [x, y] of [[0.75, -1.05], [0.28, 0.12], [-0.75, 1.05], [-0.28, -0.12]]) ctx.lineTo(size * x, size * y);
        ctx.closePath();
      } else {
        ctx.ellipse(0, 0, size * 0.62, size, 0, 0, Math.PI * 2);
        ctx.ellipse(0, 0, size * 0.22, size * 0.52, 0, 0, Math.PI * 2, true);
      }
      if (width > 0) ctx.stroke();
      ctx.fill();
    }
  }

  slash(ctx, size, width, share) {
    const { name, colors } = this.look;
    const reach = width * name.cut + 18;
    const tip = -reach + reach * 2 * share;
    const at = (x) => size * (0.42 - (0.62 * (x + reach)) / (reach * 2));
    ctx.beginPath();
    ctx.moveTo(-reach, at(-reach));
    ctx.quadraticCurveTo((tip - reach) / 2, at((tip - reach) / 2) - size * 0.2, tip, at(tip));
    ctx.quadraticCurveTo((tip - reach) / 2, at((tip - reach) / 2) + size * 0.2, -reach, at(-reach));
    ctx.closePath();
    ctx.fillStyle = colors.light;
    ctx.strokeStyle = colors.edge;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fill();
  }
}
