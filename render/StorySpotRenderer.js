import { STORY_SPOT } from '../data/friends.js';
import { STORY_SPOTS } from '../data/storyText.js';
import { GlowDisc } from '../effects/GlowDisc.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { OutlinedText } from '../ui/OutlinedText.js';
import { CampRenderer } from './CampRenderer.js';
import { FriendRenderer } from './FriendRenderer.js';

export class StorySpotRenderer {
  static render(ctx, { id, x, y, waiting, lit = false }, time) {
    if (waiting && !lit) {
      GlowDisc.render(ctx, x, y, STORY_SPOT.glow * (1 + Math.sin(time * 1.6) * 0.06), FriendRenderer.light(id), 0.55);
      FriendRenderer.orb(ctx, id, x + Math.cos(time * 0.8) * 26, y - 34 + Math.sin(time * 1.7) * 6, { radius: 4.5, calm: 1, time });
    }
    CampRenderer.fire(ctx, { x, y }, time, lit);
  }

  static label(ctx, { id, x, y, prompt }, simple) {
    const { drop, label, hint } = STORY_SPOT;
    const pick = (entry) => TutorialText.pick(entry, simple, TutorialText.values());
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    OutlinedText.render(ctx, pick(STORY_SPOTS.fires[id] ?? STORY_SPOTS.night), x, y - drop, label);
    OutlinedText.render(ctx, pick(prompt), x, y - drop + label + 6, hint);
    ctx.restore();
  }
}
