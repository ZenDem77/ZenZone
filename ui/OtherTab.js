import { CONFIG } from '../data/config.js';
import { OTHER_TAB_TEXT } from '../data/menuText.js';
import { TouchTargets } from '../systems/TouchTargets.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { Button } from './Button.js';
import { Enlarged } from './Enlarged.js';
import { TextFit } from './TextFit.js';
import { ThemePanel } from './ThemePanel.js';

export class OtherTab {
  constructor() {
    this.active = false;
    const { width, height, padding, button } = this.settings;
    this.x = (CONFIG.canvas.width - width) / 2;
    this.y = (CONFIG.canvas.height - height) / 2;
    const y = this.y + height - padding - button.height;
    const make = (x, size, options) => new Button({ x, y, width: size, height: button.height, label: '', fontSize: button.fontSize, ...options });
    this.playButton = make(this.x + padding, button.play, {});
    this.menuButton = make(this.x + width - padding - button.menu, button.menu, { quiet: true, sound: 'uiBack' });
  }

  get settings() {
    return CONFIG.menus.otherTab;
  }

  get big() {
    return Enlarged.of('prompt');
  }

  open() {
    this.active = true;
  }

  close() {
    this.active = false;
  }

  isHovering(mouse) {
    const point = this.big.toPage(mouse);
    return this.playButton.isHovered(point) || this.menuButton.isHovered(point);
  }

  choose(screenInput) {
    const input = this.big.input(screenInput);
    if (this.playButton.isClicked(input)) return 'play';
    if (this.menuButton.isClicked(input)) return 'menu';
    return null;
  }

  render(ctx, mouse, simple) {
    this.big.render(ctx, mouse, (point) => this.renderBoard(ctx, point, simple));
  }

  renderBoard(ctx, mouse, simple) {
    const { theme, canvas } = CONFIG;
    const { width, height, padding, title, note, choice } = this.settings;
    const pick = (entry) => TutorialText.pick(entry, simple);
    const line = (entry, { y, size }, color, bold = false) => {
      ctx.fillStyle = color;
      TextFit.fillLine(ctx, pick(entry), canvas.width / 2, this.y + y, width - padding * 2, size, { bold });
    };
    TouchTargets.clear();
    ctx.save();
    ctx.fillStyle = theme.pauseDim;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ThemePanel.board(ctx, this.x, this.y, width, height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    line(OTHER_TAB_TEXT.title, title, theme.text, true);
    line(OTHER_TAB_TEXT.note, note, theme.textMuted);
    line(OTHER_TAB_TEXT.choice, choice, theme.textMuted);
    this.playButton.label = pick(OTHER_TAB_TEXT.play);
    this.menuButton.label = pick(OTHER_TAB_TEXT.menu);
    this.playButton.render(ctx, mouse);
    this.menuButton.render(ctx, mouse);
    ctx.restore();
  }
}
