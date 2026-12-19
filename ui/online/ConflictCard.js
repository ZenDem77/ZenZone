import { CONFIG } from '../../data/config.js';
import { SaveSlotCard } from '../SaveSlotCard.js';
import { OnlineText } from '../../systems/online/OnlineText.js';

export class ConflictCard {
  constructor(x, y, width, height) {
    this.card = new SaveSlotCard(0, x, y, width, height);
    this.summary = null;
  }

  set(title, summary, slot) {
    this.card.slot = slot;
    this.card.title = title;
    this.card.data = summary;
    this.summary = summary;
  }

  render(ctx, mouse, simple) {
    const settings = CONFIG.online.ui.conflict;
    const { card } = this;
    card.render(ctx, mouse, { selectable: false, showDelete: false });
    if (!this.summary) {
      ctx.fillStyle = CONFIG.theme.textMuted;
      ctx.font = `${settings.lastSavedSize}px ${CONFIG.theme.font}`;
      ctx.textAlign = 'center';
      ctx.fillText(OnlineText.pick('deletedSave', simple), card.x + card.width / 2, card.y + card.height / 2 + settings.lastSavedSize * 2);
      return;
    }
    const time = this.summary.updatedAt > 0 ? new Date(this.summary.updatedAt).toLocaleString() : null;
    ctx.fillStyle = CONFIG.theme.textMuted;
    ctx.font = `${settings.lastSavedSize}px ${CONFIG.theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(time ? OnlineText.pick('lastSaved', simple, { time }) : OnlineText.pick('lastSavedUnknown', simple), card.x + card.width / 2, card.y + settings.lastSavedOffset);
  }
}
