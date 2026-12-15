import { CONFIG } from '../data/config.js';

export class SkillIndicator {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.width = 120;
  }

  render(ctx, player, clock) {
    const { theme } = CONFIG;
    const progress = player.skillCooldownProgress(clock);

    ctx.fillStyle = theme.text;
    ctx.font = `bold 16px ${theme.font}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`Space: ${player.classDef.spaceSkill.name}`, this.x, this.y);

    const barY = this.y + 14;
    ctx.fillStyle = theme.dashEmpty;
    ctx.fillRect(this.x, barY, this.width, 5);
    ctx.fillStyle = player.isSkillActive(clock) ? theme.telegraph.gold : player.isWhiffing(clock) ? theme.whiff : theme.skillReady;
    ctx.fillRect(this.x, barY, this.width * Math.min(1, progress), 5);
  }
}
