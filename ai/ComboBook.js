import { APEX_AI } from '../data/zen.js';

export class ComboBook {
  constructor() {
    this.pages = new Map();
  }

  page(combo) {
    if (!this.pages.has(combo)) this.pages.set(combo, { dodged: 0, changed: false });
    return this.pages.get(combo);
  }

  movesOf(combo) {
    return combo.twist && this.page(combo).changed ? combo.twist : combo.moves;
  }

  judge(combo, hurt) {
    const page = this.page(combo);
    page.dodged = hurt ? 0 : page.dodged + 1;
    if (page.dodged < APEX_AI.solvedAfter) return;
    page.changed = !page.changed;
    page.dodged = 0;
  }
}
