import { ARENA_PANEL, MOONGLASS_VIEW } from '../../data/arena.js';
import { ARENA_TEXT } from '../../data/arenaText.js';
import { CONFIG } from '../../data/config.js';
import { DUNGEON_TIERS } from '../../data/enemies.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { BossPicture } from '../../render/BossPicture.js';
import { MoonglassRenderer } from '../../render/MoonglassRenderer.js';
import { ArenaReward } from '../../systems/ArenaReward.js';
import { WholeNumber } from '../../systems/WholeNumber.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { TextFit } from '../TextFit.js';
import { RewardLine } from './RewardLine.js';
import { StarRow } from './StarRow.js';

const TAU = Math.PI * 2;
const REWARD_WORDS = { open: 'rewardOpen', waiting: 'rewardWaits', given: 'rewardGiven' };

export class BossCard {
  static name({ kind }) {
    return DUNGEON_TIERS[kind].name;
  }

  static render(ctx, entry, { x, y, run, simple, time }) {
    const record = run.arena.record(entry.id);
    BossCard.renderPortrait(ctx, entry, x + ARENA_PANEL.portrait.x, y + ARENA_PANEL.portrait.y, run, time);
    const { portrait, reward, text, star, record: marks } = ARENA_PANEL;
    const prize = ArenaReward.state(entry, run.arena);
    if (prize) RewardLine.render(ctx, entry, REWARD_WORDS[prize], { x: x + portrait.x, y: y + reward.cardY, width: reward.width, simple });
    const left = x + text.x;
    const say = (words, values) => TutorialText.pick(words, simple, values);
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = CONFIG.theme.text;
    TextFit.fillLine(ctx, BossCard.name(entry), left, y + text.nameY, text.width, text.name, { bold: true });
    ctx.fillStyle = CONFIG.theme.textMuted;
    TextFit.fillLine(ctx, say(ARENA_TEXT.level, { level: entry.level }), left, y + text.levelY, text.width, text.level);
    ctx.fillStyle = CONFIG.theme.text;
    const { lines, lineHeight } = TextFit.fitBlock(ctx, say(entry.hint), text.width, text.hintHeight, text.hint, { minSize: text.minSize });
    ctx.textBaseline = 'top';
    lines.forEach((line, index) => ctx.fillText(line, left, y + text.hintY + index * lineHeight));
    ctx.textBaseline = 'middle';
    StarRow.render(ctx, entry, record, { x: left, y: y + star.y, width: text.width, gap: star.gap, simple });
    ctx.fillStyle = CONFIG.theme.textMuted;
    const rows = [record.time === null ? say(ARENA_TEXT.noRecord) : say(ARENA_TEXT.bestTime, { time: StarRow.time(record.time) }), ...(record.stun > 0 ? [say(ARENA_TEXT.bestStun, { damage: WholeNumber.text(record.stun) })] : [])];
    rows.forEach((row, index) => TextFit.fillLine(ctx, row, left, y + marks.y + index * marks.gap, text.width, marks.size));
    ctx.restore();
  }

  static renderPortrait(ctx, entry, x, y, run, time) {
    const { radius, boss } = ARENA_PANEL.portrait;
    const { colors, moon } = MOONGLASS_VIEW;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fillStyle = entry.floor.deep;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.save();
    ctx.translate(x, y - 14);
    ctx.scale(1.15, 1.15);
    ctx.translate(-moon.x, -moon.y);
    ctx.globalAlpha = 0.75;
    MoonglassRenderer.stillMoon(ctx, entry.floor.mist, entry.floor.glow);
    ctx.restore();
    GlowDisc.render(ctx, x, y, radius, entry.color, 0.4);
    BossPicture.draw(ctx, entry, run, x, y + Math.sin(time * 1.4) * 4, boss);
    ctx.restore();
    ctx.strokeStyle = colors.ink;
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.strokeStyle = colors.rim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, radius - 4, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }
}
