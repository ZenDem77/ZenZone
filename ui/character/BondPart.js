import { BOND } from '../../data/companion.js';
import { COMPANION_TEXT } from '../../data/companionText.js';
import { CONFIG } from '../../data/config.js';
import { JOURNAL_TEXT } from '../../data/journalText.js';
import { JOURNAL_VIEW } from '../../data/journalView.js';
import { BondFacts } from './BondFacts.js';
import { JournalPart } from './JournalPart.js';
import { SnowStage } from './SnowStage.js';

export class BondPart extends JournalPart {
  get id() {
    return 'bond';
  }

  get name() {
    return JOURNAL_TEXT.parts.bond;
  }

  get look() {
    return JOURNAL_VIEW.companion.bond;
  }

  render(ctx, rect, { state }) {
    const { run, tutorialProgress: { simpleMode: simple } } = state.game;
    const { nameY, bar, noteY, help, raises } = this.look;
    const { page } = this;
    const { words } = page;
    const { bond, share, note } = BondFacts.bond(run, simple);
    const { title, ...ways } = COMPANION_TEXT.raises;
    page.text(ctx, bond, rect.x, rect.y + nameY, { size: words.heading, bold: true, color: words.accent });
    page.bar(ctx, { x: rect.x, y: rect.y + bar.y, width: rect.width, height: bar.height }, share);
    page.text(ctx, note, rect.x, rect.y + noteY, { size: words.small, color: words.muted });
    this.list(ctx, rect, help, page.pick(COMPANION_TEXT.helpTitle, state), BondFacts.help(run, simple));
    this.list(ctx, rect, raises, page.pick(title, state), Object.entries(ways).map(([kind, entry]) => page.pick(entry, state, { points: BOND.points[kind], bossName: CONFIG.boss.name })));
  }

  list(ctx, rect, { titleY, y, row }, title, lines) {
    const { dot, indent } = this.look;
    const { page } = this;
    const { words } = page;
    page.text(ctx, title, rect.x, rect.y + titleY, { size: words.heading, bold: true });
    lines.forEach((line, index) => {
      const middle = rect.y + y + index * row;
      ctx.fillStyle = words.accent;
      ctx.beginPath();
      ctx.arc(rect.x + dot * 2, middle - dot * 2, dot, 0, Math.PI * 2);
      ctx.fill();
      page.text(ctx, line, rect.x + indent, middle, { size: words.small });
    });
  }

  renderStage(ctx, place, context, time) {
    SnowStage.render(ctx, place, context, time);
  }
}
