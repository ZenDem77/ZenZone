import { CONFIG } from '../data/config.js';
import { PHONE_CARDS } from '../data/phoneSizes.js';
import { PhoneSizes } from '../systems/PhoneSizes.js';
import { ScreenFit } from '../systems/ScreenFit.js';
import { BigPage } from './BigPage.js';

export class PhoneShelf {
  constructor(part) {
    this.sizes = PHONE_CARDS[part];
    this.page = PhoneSizes.on ? new BigPage() : null;
  }

  fit(cards, { across, down, above = 0 }) {
    if (!this.page || cards.length === 0) return;
    const { margin, top, bottom = 0 } = this.sizes;
    const { width, height } = CONFIG.canvas;
    const scale = (width - ScreenFit.edge * 2 - margin * 2) / across;
    const first = Math.min(...cards.map(({ y }) => y)) - above;
    const last = Math.max(...cards.map((card) => card.y + (card.height ?? down)));
    const space = margin / scale;
    const wide = width / scale;
    this.page.fit({ x: (width - wide) / 2, y: first - space, width: wide, height: last - first + space * 2 }, { x: 0, y: top, width, height: height - top - bottom });
  }

  open() {
    this.page?.top();
  }

  update(realDt) {
    this.page?.update(realDt);
  }

  input(input) {
    return this.page?.input(input) ?? input;
  }

  mouse(mouse) {
    return this.page?.toPage(mouse) ?? mouse;
  }

  render(ctx, mouse, draw) {
    if (this.page) this.page.render(ctx, mouse, draw);
    else draw(mouse);
  }
}
