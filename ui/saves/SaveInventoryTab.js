import { CONFIG } from '../../data/config.js';
import { SAVE_BOOK_VIEW } from '../../data/menuScreens.js';
import { InventoryTab } from '../character/InventoryTab.js';
import { ItemIcon } from '../ItemIcon.js';

export class SaveInventoryTab extends InventoryTab {
  renderDetail(ctx, { x, y, width, height }, entry, { player, state }) {
    const { icon, scale, textX, titleY, line, padding } = SAVE_BOOK_VIEW.item;
    const { words } = this;
    const { title, ink, note, text } = InventoryTab.describe(entry, state.game.tutorialProgress.simpleMode, player.difficulty);
    ItemIcon.draw(ctx, entry.item, x + icon, y + height / 2, CONFIG.itemDrops.size[entry.item.kind] * scale);
    this.text(ctx, title, x + textX, y + titleY, { size: words.heading, bold: true, color: ink });
    this.text(ctx, note, x + textX, y + titleY + line, { size: words.small, color: words.muted });
    this.paragraph(ctx, text, x + textX, y + titleY + line * 2, width - textX - padding, line);
  }
}
