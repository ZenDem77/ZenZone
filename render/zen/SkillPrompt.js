import { ZEN_COLORS } from '../../data/zenSkills.js';
import { KeyCap } from '../../tutorial/KeyCap.js';
import { ClearSpot } from '../../ui/ClearSpot.js';
import { SkillCluster } from '../../ui/SkillCluster.js';

export class SkillPrompt {
  static render(ctx, boss, { x, y }, button) {
    const { lift, size } = ZEN_COLORS.prompt;
    const away = (spot) => Math.hypot(spot.x - boss.x, spot.y - boss.y);
    const spots = [{ x, y: y - lift }, { x, y: y + lift }, { x: x - lift * 1.3, y }, { x: x + lift * 1.3, y }];
    const spot = ClearSpot.pick(spots.sort((one, other) => away(other) - away(one)), size);
    KeyCap.render(ctx, spot.x, spot.y, SkillCluster.keyName(button), { pending: true, time: boss.time * 2, flashing: false });
  }
}
