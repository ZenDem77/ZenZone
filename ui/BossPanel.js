import { CONFIG } from '../data/config.js';
import { BOSS_PANEL, BOSS_PHASE } from '../data/dungeonBosses.js';
import { YoriArt } from '../render/bosses/YoriArt.js';
import { OutlinedText } from './OutlinedText.js';
import { ProgressBar } from './ProgressBar.js';

export class BossPanel {
  constructor() {
    const { y, width, height } = CONFIG.bossRoom.bossHpBar;
    this.bar = new ProgressBar(CONFIG.canvas.width / 2, y, width, height, CONFIG.theme.bossBar);
  }

  static label(name, { level }) {
    return `${name.toUpperCase()} · Lv ${level}`;
  }

  render(ctx, boss) {
    const { y, width, height, labelGap, labelSize } = CONFIG.bossRoom.bossHpBar;
    const { notch, title, gap } = BOSS_PANEL;
    const center = CONFIG.canvas.width / 2;
    const left = center - width / 2;
    this.bar.render(ctx, boss.hp / boss.maxHp, '');
    if (boss.rules.phases > 1 && boss.phase < 2) {
      ctx.fillStyle = notch.color;
      ctx.fillRect(left + width * BOSS_PHASE.at - notch.width / 2, y, notch.width, height);
    }
    ctx.fillStyle = notch.color;
    boss.gauge.marks.filter((mark) => boss.hp > boss.maxHp * mark).forEach((mark) => ctx.fillRect(left + width * mark - notch.width / 2, y, notch.width, height));
    this.renderBreak(ctx, boss, left, y + height + gap, width);
    ctx.textBaseline = 'bottom';
    ctx.textAlign = 'left';
    OutlinedText.render(ctx, BossPanel.label(boss.tier.name, boss), left, y - labelGap, labelSize);
    ctx.textAlign = 'right';
    OutlinedText.render(ctx, boss.kit.title, left + width, y - labelGap, title.size);
  }

  renderBreak(ctx, boss, left, y, width) {
    const { height, back, color, full, flash } = BOSS_PANEL.bar;
    const { gauge, collapsed, time } = boss;
    if (gauge.count && !collapsed) {
      YoriArt.signs(ctx, boss, left + width / 2, y);
      return;
    }
    const share = collapsed ? boss.collapseLeft : gauge.value;
    const fresh = time - gauge.gainedAt < flash || (collapsed && (boss.stun?.trembling ?? true) && Math.sin(time * 18) > 0);
    ctx.fillStyle = back;
    ctx.beginPath();
    ctx.roundRect(left - 2, y - 2, width + 4, height + 4, height / 2 + 2);
    ctx.fill();
    if (share <= 0) return;
    ctx.fillStyle = fresh ? full : color;
    ctx.beginPath();
    ctx.roundRect(left, y, Math.max(height, width * share), height, height / 2);
    ctx.fill();
  }
}
