import { ARENA_TEXT } from '../../data/arenaText.js';
import { CONFIG } from '../../data/config.js';
import { INFO_SCREEN, MOON_COLORS } from '../../data/moonglassScreen.js';
import { BossIcon } from '../../render/BossIcon.js';
import { StillWater } from '../../render/arena/StillWater.js';
import { ScreenFit } from '../../systems/ScreenFit.js';
import { TouchTargets } from '../../systems/TouchTargets.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { MenuLayout } from '../menu/MenuLayout.js';
import { TextFit } from '../TextFit.js';
import { UiSounds } from '../UiSounds.js';
import { BossStage } from './BossStage.js';
import { MoonClose } from './MoonClose.js';

export class BossInfo {
  constructor(game) {
    this.game = game;
    this.entry = null;
    this.time = 0;
    this.water = new StillWater();
    this.closeButton = new MoonClose(MenuLayout.close);
  }

  get active() {
    return this.entry !== null;
  }

  open(entry) {
    this.entry = entry;
    this.time = 0;
    Object.assign(this.closeButton, MenuLayout.close);
    UiSounds.emit('uiOpen');
  }

  close() {
    this.entry = null;
  }

  isHovering(mouse) {
    return this.closeButton.isHovered(mouse);
  }

  handleInput(input) {
    this.time += this.game.step;
    input.takeWheel?.();
    const left = input.wasPressed('Escape');
    if (left) UiSounds.emit('uiClose');
    if (left || this.closeButton.isClicked(input)) this.close();
  }

  static values({ stun, infoValues }) {
    return { stun: stun.time, blades: stun.count, ...infoValues };
  }

  static lay(ctx, groups, width, say) {
    const { group, row, text } = INFO_SCREEN;
    const parts = [];
    let y = 0;
    for (const { title, rows } of groups) {
      parts.push({ kind: 'title', y, text: say(title) });
      y += group.line;
      for (const { color = null, name = null, text: words } of rows) {
        if (name) {
          parts.push({ kind: 'name', y, color, text: say(name) });
          y += row.line;
        }
        ctx.font = TextFit.font(text.size);
        for (const line of TextFit.lines(ctx, say(words), width)) {
          parts.push({ kind: 'text', y, text: line });
          y += text.line;
        }
        y += row.after;
      }
      y += group.after;
    }
    return { parts, height: y - group.after - row.after };
  }

  render(ctx, mouse) {
    const { entry, time, game } = this;
    const { horizon, mirror, columns, body } = INFO_SCREEN;
    const simple = game.tutorialProgress.simpleMode;
    const values = BossInfo.values(entry);
    const say = (words) => TutorialText.pick(words, simple, values);
    TouchTargets.clear();
    ctx.save();
    this.water.render(ctx, { time, horizon, x: CONFIG.canvas.width / 2, mirror, mist: entry.floor.mist, draw: () => {} });
    this.renderHead(ctx, simple);
    entry.info.forEach((groups, index) => {
      const { x, width } = columns[index];
      BossInfo.lay(ctx, groups, width, say).parts.forEach((part) => BossInfo.renderPart(ctx, part, ScreenFit.side + x, body.y, width));
    });
    this.closeButton.render(ctx, mouse);
    ctx.restore();
  }

  renderHead(ctx, simple) {
    const { icon, name, level } = INFO_SCREEN;
    const { entry } = this;
    const x = ScreenFit.side;
    BossIcon.render(ctx, entry.kind, x + icon.x, icon.y, icon.size);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = MOON_COLORS.text;
    TextFit.fillLine(ctx, BossStage.nameOf(entry), x + name.x, name.y, name.width, name.size, { bold: true });
    ctx.fillStyle = MOON_COLORS.soft;
    TextFit.fillLine(ctx, TutorialText.pick(ARENA_TEXT.level, simple, { level: entry.level }), x + name.x, level.y, name.width, level.size);
  }

  static renderPart(ctx, { kind, y, text, color }, x, top, width) {
    const { group, row, text: look, dot } = INFO_SCREEN;
    const at = top + y;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    if (kind === 'title') {
      ctx.fillStyle = MOON_COLORS.gold;
      TextFit.fillLine(ctx, text, x, at + group.size / 2, width, group.size, { bold: true });
      ctx.fillStyle = MOON_COLORS.line;
      ctx.fillRect(x, at + group.rule, width, 1.5);
      return;
    }
    if (kind === 'text') {
      ctx.fillStyle = MOON_COLORS.soft;
      ctx.font = TextFit.font(look.size);
      ctx.fillText(text, x, at + look.line / 2);
      return;
    }
    const middle = at + row.line / 2;
    if (color) {
      ctx.fillStyle = CONFIG.theme.telegraph[color];
      ctx.beginPath();
      ctx.arc(x + dot.size, middle, dot.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = MOON_COLORS.text;
      ctx.lineWidth = dot.line;
      ctx.stroke();
    }
    const indent = color ? dot.room : 0;
    ctx.fillStyle = MOON_COLORS.text;
    TextFit.fillLine(ctx, text, x + indent, middle + 1, width - indent, row.size, { bold: true });
  }
}
