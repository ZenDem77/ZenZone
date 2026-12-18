import { CONFIG } from '../data/config.js';
import { rarityColor } from '../data/items.js';

export class InventoryDebugView {
  static render(ctx, inventory) {
    if (!inventory) return;
    const { x, y, size, lineHeight } = CONFIG.inventoryDebugView;
    const entries = inventory.entries();
    ctx.save();
    ctx.font = `bold ${size}px ${CONFIG.theme.font}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.lineWidth = 3;
    ctx.strokeStyle = CONFIG.itemDrops.outline;
    const lines = [{ text: 'Inventory', color: CONFIG.theme.text }];
    if (entries.length === 0) lines.push({ text: '(empty)', color: CONFIG.theme.text });
    entries.forEach(({ item, count }) => lines.push({ text: `${item.name} (D${item.difficulty}, ${item.exp} exp) x${count}`, color: rarityColor(item) }));
    const total = entries.reduce((sum, { item, count }) => sum + item.exp * count, 0);
    lines.push({ text: `Total ${total} exp`, color: CONFIG.theme.text });
    lines.forEach((line, index) => {
      ctx.fillStyle = line.color;
      ctx.strokeText(line.text, x, y + index * lineHeight);
      ctx.fillText(line.text, x, y + index * lineHeight);
    });
    ctx.restore();
  }
}
