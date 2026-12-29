import { COMPANION } from '../../data/companion.js';
import { JOURNAL_VIEW } from '../../data/journalView.js';
import { KEEPSAKES } from '../../data/keepsakes.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { CompanionRenderer } from '../../render/CompanionRenderer.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { BondFacts } from './BondFacts.js';
import { JournalStage } from './JournalStage.js';

export class SnowStage {
  static render(ctx, place, { state }, time, face = 'open') {
    const { run, tutorialProgress: { simpleMode } } = state.game;
    const { scale, soul, wash, back, sway, glow } = JOURNAL_VIEW.companion.snow;
    const { y } = JournalStage.look;
    const { title, bond } = BondFacts.bond(run, simpleMode);
    const { worn, soulbound } = run.companion;
    ctx.save();
    ctx.fillStyle = back;
    ctx.beginPath();
    ctx.arc(place.x, y, wash, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    GlowDisc.render(ctx, place.x, y, wash * 1.6, COMPANION.colors.glow, glow);
    CompanionRenderer.render(ctx, { x: place.x, y: y + JournalStage.sway(time, sway), time, scale: soulbound ? soul : scale, face, form: CompanionRenderer.form(run) });
    JournalStage.caption(ctx, place, { title, note: bond, lines: worn ? [TutorialText.pick(KEEPSAKES[worn].wear, simpleMode)] : [] });
  }
}
