import { ARENA_TEXT } from '../../data/arenaText.js';
import { DUNGEON_TIERS } from '../../data/enemies.js';
import { BOSS_SCREEN, MOON_COLORS } from '../../data/moonglassScreen.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { BossPicture } from '../../render/BossPicture.js';
import { MoonDisc } from '../../render/arena/MoonDisc.js';
import { StillWater } from '../../render/arena/StillWater.js';
import { MoonRank } from '../../systems/MoonRank.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { TextFit } from '../TextFit.js';

export class BossStage {
  static nameOf({ kind }) {
    return DUNGEON_TIERS[kind].name;
  }

  static renderScene(ctx, entry, run, x, time) {
    const { moon, boss } = BOSS_SCREEN;
    const look = MoonRank.look(entry ? MoonRank.of(entry, run.arena.record(entry.id).time) : 0);
    MoonDisc.render(ctx, x, moon.y, moon.radius, look, time);
    if (!entry) return;
    if (look.lit < 1) GlowDisc.render(ctx, x, boss.y - 22, boss.glow, entry.color, 0.22);
    BossPicture.draw(ctx, entry, run, x, boss.y + Math.sin(time * boss.rate) * boss.bob, boss.size);
  }

  static renderWords(ctx, entry, x, age, simple) {
    const { name, level, hint, horizon, ripple } = BOSS_SCREEN;
    StillWater.ripple(ctx, x, horizon + ripple.y, age, ripple.reach);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = MOON_COLORS.text;
    TextFit.fillLine(ctx, BossStage.nameOf(entry), x, name.y, name.width, name.size, { bold: true });
    ctx.fillStyle = MOON_COLORS.soft;
    TextFit.fillLine(ctx, TutorialText.pick(ARENA_TEXT.level, simple, { level: entry.level }), x, level.y, name.width, level.size);
    ctx.fillStyle = MOON_COLORS.muted;
    ctx.textBaseline = 'top';
    TextFit.fillBlock(ctx, TutorialText.pick(entry.hint, simple), x, hint.y, hint.width, hint.height, hint.size, { minSize: 20 });
    ctx.restore();
  }
}
