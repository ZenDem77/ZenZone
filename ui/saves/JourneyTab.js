import { CONFIG } from '../../data/config.js';
import { SAVE_BOOK_VIEW } from '../../data/menuScreens.js';
import { JOURNEY_TEXT, SAVE_TEXT } from '../../data/menuText.js';
import { LevelPlanner } from '../../systems/LevelPlanner.js';
import { Run } from '../../world/Run.js';
import { PanelTab } from '../character/PanelTab.js';
import { TextFit } from '../TextFit.js';
import { WorldName } from '../WorldName.js';
import { SaveLabel } from './SaveLabel.js';
import { SealRenderer } from './SealRenderer.js';

export class JourneyTab extends PanelTab {
  get page() {
    return SAVE_BOOK_VIEW.journey;
  }

  render(ctx, rect, { save, state }) {
    const pick = (entry, values) => this.pick(entry, state, values);
    const { simpleMode } = state.game.tutorialProgress;
    this.renderPath(ctx, rect, save, pick);
    this.renderLevel(ctx, rect, save, pick);
    this.renderRows(ctx, rect, save, pick, simpleMode);
    this.renderSeals(ctx, rect, save, pick);
    this.renderDeeds(ctx, rect, save, pick);
  }

  renderPath(ctx, rect, { slot, data }, pick) {
    const { y, line, size, gap } = this.page.path;
    const { words } = this;
    const label = pick(SAVE_TEXT.slot, { slot });
    const lines = JourneyTab.pathLines(this, data, rect.width - this.measure(label, words.small, false) - gap);
    const first = rect.y + y + (lines.length === 1 ? line / 2 : 0);
    this.text(ctx, label, rect.x + rect.width, first, { size: words.small, color: words.muted, align: 'right' });
    lines.forEach((text, index) => this.text(ctx, text, rect.x, first + index * line, { size, color: words.accent, bold: true }));
  }

  static pathLines(page, { classId, classPath }, width) {
    const { size } = SAVE_BOOK_VIEW.journey.path;
    const stages = [[], ...classPath.map((_, index) => classPath.slice(0, index + 1))].map((path) => SaveLabel.className(classId, path));
    return stages.reduce((lines, stage, index) => {
      const text = index === 0 ? stage : `→ ${stage}`;
      const longer = [lines.at(-1), text].filter(Boolean).join(' ');
      return page.measure(longer, size) <= width ? [...lines.slice(0, -1), longer] : [...lines, text];
    }, ['']);
  }

  renderLevel(ctx, rect, { player }, pick) {
    const { y: top, bar, textGap } = this.page.level;
    const { words } = this;
    const capped = player.level >= player.levelCap;
    const cost = capped ? 1 : LevelPlanner.levelCost(player.level);
    const share = capped ? 1 : player.levelProgress / cost;
    const y = rect.y + top;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(rect.x, y, rect.width, bar, bar / 2);
    ctx.fillStyle = this.view.level.bar.back;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = this.view.level.bar.color;
    ctx.fillRect(rect.x, y, rect.width * share, bar);
    ctx.restore();
    ctx.strokeStyle = words.color;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
    const note = capped ? pick(JOURNEY_TEXT.atCap) : pick(JOURNEY_TEXT.toNext, { progress: player.levelProgress.toLocaleString('en-US'), cost: cost.toLocaleString('en-US') });
    ctx.fillStyle = words.muted;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    TextFit.fillLine(ctx, note, rect.x, y + textGap, rect.width, words.small, { family: this.font });
  }

  renderRows(ctx, rect, { data, run, now }, pick, simple) {
    const { y, height } = this.page.rows;
    [
      [JOURNEY_TEXT.place, SaveLabel.place(data, simple)],
      [JOURNEY_TEXT.difficulty, WorldName.line(run.difficulty, simple)],
      [JOURNEY_TEXT.playtime, run.formattedPlaytime],
      [JOURNEY_TEXT.lastPlayed, SaveLabel.ago(data.savedAt, now, simple)],
    ].forEach(([label, value], index) => this.pair(ctx, pick(label), value, rect.x, rect.y + y + index * height, rect.width, this.words.body));
  }

  pair(ctx, label, value, x, y, width, size) {
    const { words } = this;
    const { gap, lift, dash, opacity } = this.page.dots;
    this.text(ctx, label, x, y, { size, color: words.muted });
    this.text(ctx, value, x + width, y, { size, bold: true, align: 'right' });
    const from = x + this.measure(label, size, false) + gap;
    const to = x + width - this.measure(value, size) - gap;
    ctx.save();
    ctx.globalAlpha *= opacity;
    ctx.strokeStyle = words.muted;
    ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.moveTo(from, y - lift);
    ctx.lineTo(Math.max(from, to), y - lift);
    ctx.stroke();
    ctx.restore();
  }

  renderSeals(ctx, rect, { run }, pick) {
    const { titleY, y, radius, labelGap, snow } = this.page.seals;
    const { words } = this;
    const { levels } = CONFIG.difficulty;
    const title = pick(JOURNEY_TEXT.seals, { bossName: CONFIG.boss.name });
    this.text(ctx, title, rect.x, rect.y + titleY, { size: words.heading, bold: true });
    if (run.story.ended) SealRenderer.snow(ctx, rect.x + this.measure(title, words.heading) + snow.gap, rect.y + titleY - snow.lift, snow.radius);
    levels.forEach((_, index) => {
      const x = rect.x + (rect.width * (index + 0.5)) / levels.length;
      const won = run.bossesDefeated.includes(index + 1);
      SealRenderer.render(ctx, x, rect.y + y, radius, index, won);
      this.text(ctx, Run.difficultyName(index + 1), x, rect.y + y + radius + labelGap, { size: words.small, color: won ? words.color : words.muted, bold: won, align: 'center' });
    });
  }

  renderDeeds(ctx, rect, { run }, pick) {
    const { titleY, y, height, columnGap } = this.page.deeds;
    const { words } = this;
    const { kills, legends, gates, camps } = run.titles.deeds;
    const width = (rect.width - columnGap) / 2;
    this.text(ctx, pick(JOURNEY_TEXT.deeds), rect.x, rect.y + titleY, { size: words.heading, bold: true });
    [
      [JOURNEY_TEXT.kills, kills], [JOURNEY_TEXT.legends, legends],
      [JOURNEY_TEXT.gates, gates], [JOURNEY_TEXT.camps, camps],
      [JOURNEY_TEXT.quests, run.quests.completed], [JOURNEY_TEXT.titles, run.titles.earned.length],
    ].forEach(([label, value], index) => {
      const x = rect.x + (index % 2) * (width + columnGap);
      this.pair(ctx, pick(label), value.toLocaleString('en-US'), x, rect.y + y + Math.floor(index / 2) * height, width, words.small);
    });
  }
}
