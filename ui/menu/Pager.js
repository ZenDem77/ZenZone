import { SAVE_BOOK_VIEW } from '../../data/menuScreens.js';
import { UiSounds } from '../UiSounds.js';
import { ArrowButton } from './ArrowButton.js';

export class Pager {
  constructor() {
    this.page = 0;
    this.count = 1;
    this.arrows = [new ArrowButton(-1), new ArrowButton(1)];
  }

  static get width() {
    const { width, count } = SAVE_BOOK_VIEW.pager;
    return width * 2 + count;
  }

  fit(count) {
    this.count = Math.max(1, count);
    this.page = Math.min(this.page, this.count - 1);
  }

  place(right, y) {
    const [back, next] = this.arrows;
    Object.assign(next, { x: right - next.width, y });
    Object.assign(back, { x: right - Pager.width, y });
    this.arrows.forEach((arrow) => { arrow.enabled = this.canTurn(arrow.side); });
  }

  canTurn(side) {
    const next = this.page + side;
    return next >= 0 && next < this.count;
  }

  turn(side) {
    if (!this.canTurn(side)) return false;
    this.page += side;
    UiSounds.emit('pageTurn');
    return true;
  }

  update(input) {
    const arrow = this.arrows.find((entry) => entry.enabled && entry.isClicked(input));
    if (arrow) this.page += arrow.side;
    return arrow !== undefined;
  }

  isHovering(mouse) {
    return this.count > 1 && this.arrows.some((arrow) => arrow.isHovered(mouse));
  }

  render(ctx, page, mouse) {
    if (this.count === 1) return;
    const { count, size } = SAVE_BOOK_VIEW.pager;
    const [back] = this.arrows;
    this.arrows.forEach((arrow) => arrow.render(ctx, mouse));
    page.text(ctx, `${this.page + 1}/${this.count}`, back.x + back.width + count / 2, back.y + back.height / 2 + 1, { size, bold: true, align: 'center', baseline: 'middle' });
  }
}
