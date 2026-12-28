import { CONFIG } from '../../data/config.js';
import { JOURNEY_TEXT, SAVE_TEXT } from '../../data/menuText.js';
import { LevelPlanner } from '../../systems/LevelPlanner.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { Run } from '../../world/Run.js';
import { WorldName } from '../WorldName.js';
import { CharacterTab } from '../character/CharacterTab.js';
import { TextFit } from '../TextFit.js';
import { ThemePanel } from '../ThemePanel.js';
import { SaveLabel } from './SaveLabel.js';
import { SealRenderer } from './SealRenderer.js';

export class JourneyTab extends CharacterTab {
  render(ctx, rect, { save, state }) {
    const simple = state.game.tutorialProgress.simpleMode;
    const pick = (entry, values) => TutorialText.pick(entry, simple, values);
    this.renderHeader(ctx, rect, save, pick, simple);
    this.renderLevel(ctx, rect, save, pick);
    this.renderRows(ctx, rect, save, pick, simple);
    this.renderSeals(ctx, rect, save, pick);
    this.renderDeeds(ctx, rect, save, pick);
  }

  renderHeader(ctx, rect, { slot, run, data }, pick, simple) {
    const { name, build } = CONFIG.menus.saveBook;
    const { text } = this.settings;
    const slotLabel = pick(SAVE_TEXT.slot, { slot });
    this.text(ctx, slotLabel, rect.x + rect.width, rect.y + name.size, { size: text.small, color: text.muted, align: 'right' });
    ctx.fillStyle = text.color;
    ctx.textAlign = 'left';
    TextFit.fillLine(ctx, SaveLabel.name(slot, run.name, simple), rect.x, rect.y + name.size, rect.width - this.measure(slotLabel, text.small) - 16, name.size, { bold: true, family: this.font });
    ThemePanel.divider(ctx, rect.x + rect.width / 2, rect.y + name.dividerY, rect.width);
    this.text(ctx, this.pathText(data), rect.x, rect.y + build.y, { size: build.size, color: text.accent, bold: true });
  }

  pathText({ classId, classPath }) {
    const stages = classPath.map((_, index) => SaveLabel.className(classId, classPath.slice(0, index + 1)));
    return [SaveLabel.className(classId, []), ...stages].join(' → ');
  }

  renderLevel(ctx, rect, { player }, pick) {
    const { level } = CONFIG.menus.saveBook;
    const { text, portrait } = this.settings;
    const { back } = portrait.info.hpBar;
    const capped = player.level >= player.levelCap;
    const cost = capped ? 1 : LevelPlanner.levelCost(player.level);
    const share = capped ? 1 : player.levelProgress / cost;
    const y = rect.y + level.y;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(rect.x, y, rect.width, level.bar, level.bar / 2);
    ctx.fillStyle = back;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = text.accent;
    ctx.fillRect(rect.x, y, rect.width * share, level.bar);
    ctx.restore();
    ctx.strokeStyle = text.color;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
    this.text(ctx, pick(JOURNEY_TEXT.level, { level: player.level, cap: player.levelCap }), rect.x, y + level.textGap, { bold: true });
    const note = capped ? pick(JOURNEY_TEXT.atCap) : pick(JOURNEY_TEXT.toNext, { progress: player.levelProgress.toLocaleString('en-US'), cost: cost.toLocaleString('en-US') });
    this.text(ctx, note, rect.x + rect.width, y + level.textGap, { size: text.small, color: text.muted, align: 'right' });
  }

  renderRows(ctx, rect, { data, run, now }, pick, simple) {
    const { rows } = CONFIG.menus.saveBook;
    [
      [JOURNEY_TEXT.place, SaveLabel.place(data, simple)],
      [JOURNEY_TEXT.difficulty, WorldName.line(run.difficulty, simple)],
      [JOURNEY_TEXT.playtime, run.formattedPlaytime],
      [JOURNEY_TEXT.lastPlayed, SaveLabel.ago(data.savedAt, now, simple)],
    ].forEach(([label, value], index) => this.pair(ctx, pick(label), value, rect.x, rect.y + rows.y + index * rows.height, rect.width));
  }

  pair(ctx, label, value, x, y, width) {
    const { text } = this.settings;
    this.text(ctx, label, x, y, { color: text.muted });
    this.text(ctx, value, x + width, y, { bold: true, align: 'right' });
    const from = x + this.measure(label, text.body, false) + 8;
    const to = x + width - this.measure(value, text.body) - 8;
    ctx.save();
    ctx.globalAlpha *= 0.4;
    ctx.strokeStyle = text.muted;
    ctx.setLineDash([1, 5]);
    ctx.beginPath();
    ctx.moveTo(from, y - 2);
    ctx.lineTo(Math.max(from, to), y - 2);
    ctx.stroke();
    ctx.restore();
  }

  renderSeals(ctx, rect, { run }, pick) {
    const { seals } = CONFIG.menus.saveBook;
    const { text } = this.settings;
    const { levels } = CONFIG.difficulty;
    this.text(ctx, pick(JOURNEY_TEXT.seals, { bossName: CONFIG.boss.name }), rect.x, rect.y + seals.titleY, { size: text.heading, bold: true });
    if (run.story.ended) SealRenderer.snow(ctx, rect.x + rect.width - seals.radius, rect.y + seals.titleY - 6, seals.radius * 0.8);
    levels.forEach((_, index) => {
      const x = rect.x + (rect.width * (index + 0.5)) / levels.length;
      const won = run.bossesDefeated.includes(index + 1);
      SealRenderer.render(ctx, x, rect.y + seals.y, seals.radius, index, won);
      this.text(ctx, Run.difficultyName(index + 1), x, rect.y + seals.y + seals.radius + seals.labelGap, { size: text.small, color: won ? text.color : text.muted, bold: won, align: 'center' });
    });
  }

  renderDeeds(ctx, rect, { run }, pick) {
    const { deeds } = CONFIG.menus.saveBook;
    const { kills, legends, gates, camps } = run.titles.deeds;
    const width = (rect.width - deeds.columnGap) / 2;
    this.text(ctx, pick(JOURNEY_TEXT.deeds), rect.x, rect.y + deeds.titleY, { size: this.settings.text.heading, bold: true });
    [
      [JOURNEY_TEXT.kills, kills], [JOURNEY_TEXT.legends, legends],
      [JOURNEY_TEXT.gates, gates], [JOURNEY_TEXT.camps, camps],
      [JOURNEY_TEXT.quests, run.quests.completed], [JOURNEY_TEXT.titles, run.titles.earned.length],
    ].forEach(([label, value], index) => {
      const x = rect.x + (index % 2) * (width + deeds.columnGap);
      this.pair(ctx, pick(label), value.toLocaleString('en-US'), x, rect.y + deeds.y + Math.floor(index / 2) * deeds.height, width);
    });
  }
}
