import { CONFIG } from '../data/config.js';
import { BLOOD } from '../data/reaper/blood.js';

const { bar: BAR, marks: MARKS } = BLOOD;

export class SpilledBar {
  constructor() {
    this.time = 0;
    this.shown = 0;
  }

  update(realDt, player) {
    const share = player?.blood?.share ?? 0;
    this.time += realDt;
    this.shown += (share - this.shown) * (1 - Math.exp(-BAR.follow * realDt));
    if (share === 0 && this.shown < 0.001) this.shown = 0;
  }

  render(ctx, bar, player, left = bar.centerX - bar.width / 2) {
    if (!player.blood) return;
    const box = { x: left, y: bar.y, width: bar.width, height: bar.height };
    SpilledBar.section(ctx, box, player.hp / player.maxHp, this.shown, player.blood.full ? 1 - BAR.full * (0.5 + 0.5 * Math.sin(this.time * BAR.rate)) : 1);
  }

  static section(ctx, { x, y, width, height }, hp, share, glow = 1) {
    if (share <= 0) return;
    const most = MARKS.at(-1).share;
    const from = Math.max(0, Math.min(hp, 1 - share));
    const at = (value) => x + width * Math.min(1, value);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, height / 2);
    ctx.clip();
    ctx.fillStyle = BAR.color;
    ctx.fillRect(at(from), y, at(from + share) - at(from), height);
    ctx.fillStyle = BAR.edge;
    ctx.globalAlpha *= glow;
    ctx.fillRect(at(from), y, 2, height);
    ctx.fillRect(at(from + share) - 2, y, 2, height);
    for (const mark of MARKS) {
      if (mark.share >= most || share < mark.share - 0.0005) continue;
      ctx.fillStyle = BAR.mark;
      ctx.fillRect(at(from + mark.share) - 1.5, y, 3, height);
    }
    ctx.restore();
  }

  static renderPage(ctx, box, player, colors) {
    const hp = player.hp / player.maxHp;
    ctx.save();
    ctx.fillStyle = CONFIG.theme.healthBarBack;
    ctx.beginPath();
    ctx.roundRect(box.x - 2, box.y - 2, box.width + 4, box.height + 4, box.height / 2 + 2);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(box.x, box.y, box.width, box.height, box.height / 2);
    ctx.clip();
    ctx.fillStyle = CONFIG.theme.healthBar;
    ctx.fillRect(box.x, box.y, box.width * hp, box.height);
    ctx.restore();
    SpilledBar.section(ctx, box, hp, player.blood.share);
    ctx.save();
    ctx.strokeStyle = colors.line;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(box.x - 2, box.y - 2, box.width + 4, box.height + 4, box.height / 2 + 2);
    ctx.stroke();
    ctx.restore();
  }
}
