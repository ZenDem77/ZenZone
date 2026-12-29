import { JOURNAL_VIEW } from '../../data/journalView.js';
import { StoryText } from '../../quests/StoryText.js';
import { StoryFlower } from '../../render/StoryFlower.js';
import { StoryProgress } from '../../systems/StoryProgress.js';
import { JournalStage } from './JournalStage.js';

export class StoryStage {
  static render(ctx, place, run, simple, time, chapter = null) {
    const { radius, glow, turn, y } = JOURNAL_VIEW.quests.flower;
    const step = StoryProgress.step(run);
    const over = step.id === 'told';
    const shown = chapter ? { id: chapter, chapter: StoryProgress.chapters.indexOf(chapter) } : step;
    StoryFlower.render(ctx, place.x, y, radius, { petals: StoryProgress.petals(run), lighting: step.quest || over ? StoryFlower.PULSE : null, ready: over || Boolean(step.quest?.done), glow, time, turn: Math.sin(time * 0.5) * turn });
    JournalStage.caption(ctx, place, { title: StoryText.title(shown, simple), note: StoryText.label(shown, simple), lines: [StoryText.line(shown, simple)] });
  }
}
