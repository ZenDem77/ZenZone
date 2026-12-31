import { Easing } from '../../cinematics/Easing.js';
import { DUNGEON_BOSSES } from '../../data/dungeonBosses.js';
import { ALL_FOUR, ALL_FOUR_ART } from '../../data/zenAllFour.js';
import { SKY } from '../../data/zenSky.js';
import { FriendArt } from './FriendArt.js';
import { ShardBurst } from './ShardBurst.js';

const TAU = Math.PI * 2;
const { calls: CALLS } = ALL_FOUR;
const { night: NIGHT, light: LIGHT, exit: EXIT, burst: BURST, line: LINE } = ALL_FOUR_ART;

export class AllFourArt {
  static colorOf(index) {
    return DUNGEON_BOSSES[CALLS[index].id].colors.glow;
  }

  static fade(value, on, step) {
    return Easing.clamp01(value + (on ? step : -step) / NIGHT.fade);
  }

  static night(ctx, { width, height }, share) {
    if (share <= 0) return;
    ctx.save();
    ctx.globalAlpha *= NIGHT.opacity * share;
    ctx.fillStyle = NIGHT.color;
    ctx.fillRect(-SKY.margin, -SKY.margin, width + SKY.margin * 2, height + SKY.margin * 2);
    ctx.restore();
  }

  static lightAt(boss, index, joined, open = 1) {
    const angle = boss.time * LIGHT.spin * (1 + joined * 3) + (index / CALLS.length) * TAU;
    const reach = LIGHT.radius * open * (1 - Easing.in(joined));
    return { x: boss.x + Math.cos(angle) * reach, y: boss.y + Math.sin(angle) * reach, turn: -angle * 0.5 };
  }

  static lights(ctx, { boss, stage, stageTime, step }) {
    const joined = stage === 'join' ? Easing.clamp01(stageTime / ALL_FOUR.join) : 0;
    CALLS.forEach((call, index) => {
      const open = stage === 'gather' ? Easing.outBack(Easing.clamp01((stageTime - index * 0.17) / LIGHT.rise), 1.4) : 1;
      if (open <= 0) return;
      const away = stage === 'attack' && index === step;
      const spent = stage === 'attack' && index < step;
      const size = away || spent ? LIGHT.gone : LIGHT.size;
      FriendArt.light(ctx, AllFourArt.lightAt(boss, index, joined, open), Math.max(0.1, size * open), AllFourArt.colorOf(index), away || spent ? 0.35 : LIGHT.glow);
    });
  }

  static swirl(ctx, boss) {
    const { exit } = boss.skills.step;
    const progress = boss.expression.intensity();
    CALLS.forEach((call, index) => {
      const angle = boss.time * EXIT.spin + (index / CALLS.length) * TAU;
      const reach = EXIT.radius * (1.5 - 0.9 * Easing.in(progress));
      FriendArt.light(ctx, { x: exit.x + Math.cos(angle) * reach, y: exit.y + Math.sin(angle) * reach, turn: -angle }, EXIT.size * Easing.clamp01(progress * 5) + 0.1, AllFourArt.colorOf(index), 0.8);
    });
  }

  static burst(ctx, { x, y }, age) {
    const share = age / BURST.time;
    if (share >= 1) return;
    CALLS.forEach((call, index) => ShardBurst.render(ctx, x, y, share, { count: BURST.count, reach: BURST.reach * (0.7 + index * 0.12), size: BURST.size, colors: [AllFourArt.colorOf(index)], seed: 90 + index }));
    ctx.save();
    ctx.globalAlpha *= 1 - share;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = BURST.ring.width * (1 - share) + 1;
    ctx.beginPath();
    ctx.arc(x, y, BURST.ring.reach * Easing.out(share), 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  static line(ctx, boss, speech) {
    const above = boss.y - boss.radius - LINE.offset;
    speech.render(ctx, boss.x, above > LINE.top ? above : boss.y + boss.radius + LINE.offset, LINE.size);
  }
}
