import { MemoriesTab } from '../character/MemoriesTab.js';

export class SaveMemoriesTab extends MemoriesTab {
  chooseRow(id) {
    this.chosen = null;
    if (id) this.open(id);
  }

  onOpen(context) {
    super.onOpen(context);
    this.chosen = null;
  }

  renderRow(ctx, row, id, state) {
    super.renderRow(ctx, row, id, state);
    if (id) this.renderPlay(ctx, row.x + row.width - this.page.play.right, row.y + row.height / 2, this.page.play.size);
  }

  renderPlay(ctx, x, y, size) {
    ctx.fillStyle = this.words.accent;
    ctx.beginPath();
    ctx.moveTo(x - size * 0.6, y - size);
    ctx.lineTo(x + size, y);
    ctx.lineTo(x - size * 0.6, y + size);
    ctx.closePath();
    ctx.fill();
  }
}
