import { TouchTargets } from '../../systems/TouchTargets.js';
import { UiSounds } from '../UiSounds.js';

export class RowList {
  constructor(look) {
    this.look = look;
    this.hovered = null;
  }

  rect(area, index) {
    const { top, height, gap } = this.look;
    return { x: area.x, y: area.y + top + index * (height + gap), width: area.width, height };
  }

  at(area, point, entries) {
    return entries.find((_, index) => TouchTargets.holding(this.rect(area, index), point)) ?? null;
  }

  update(input, area, entries) {
    this.hovered = this.at(area, input.mouse, entries)?.id ?? null;
    if (this.hovered === null) return null;
    UiSounds.hover(`row-${this.hovered}`);
    if (!input.wasPressed('Mouse0')) return null;
    UiSounds.emit('uiTick');
    return this.hovered;
  }

  clear() {
    this.hovered = null;
  }

  render(area, entries, draw) {
    entries.forEach((entry, index) => {
      const rect = this.rect(area, index);
      if (entry.id !== undefined) TouchTargets.add(rect);
      draw(entry, rect, index);
    });
  }
}
