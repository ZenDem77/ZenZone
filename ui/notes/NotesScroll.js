import { PATCH_NOTES_VIEW } from '../../data/patchNotesView.js';
import { TouchMode } from '../../systems/TouchMode.js';
import { TouchTargets } from '../../systems/TouchTargets.js';

export class NotesScroll {
  constructor() {
    this.reset();
  }

  reset() {
    Object.assign(this, { at: 0, target: null, speed: 0, most: 0, grip: null });
  }

  fit(content, height) {
    this.most = Math.max(0, content - height);
    this.at = this.clamp(this.at);
  }

  clamp(value) {
    return Math.max(0, Math.min(this.most, value));
  }

  glideTo(value) {
    this.target = this.clamp(value);
    this.speed = 0;
  }

  update(input, box, step) {
    const { scroll } = PATCH_NOTES_VIEW;
    const pulled = TouchMode.on ? input.dragged : this.mousePull(input, box);
    const keys = (Number(input.isDown('ArrowDown') || input.isDown('KeyS')) - Number(input.isDown('ArrowUp') || input.isDown('KeyW'))) * scroll.key * step;
    const wheel = TouchMode.on ? 0 : input.wheel * scroll.wheel;
    const by = keys + wheel - pulled;
    const held = this.grip !== null || (TouchMode.on && TouchMode.pressing);
    if (by !== 0) this.target = null;
    if (held) this.speed += (-pulled / step - this.speed) * scroll.settle;
    if (this.target !== null) {
      this.at += (this.target - this.at) * (1 - Math.exp(-scroll.ease * step));
      if (Math.abs(this.target - this.at) < 1) Object.assign(this, { at: this.target, target: null });
      return false;
    }
    const slide = held ? 0 : this.speed * step;
    if (!held) this.speed = Math.abs(this.speed) < scroll.slowest ? 0 : this.speed * Math.exp(-scroll.friction * step);
    this.at = this.clamp(this.at + by + slide);
    return by !== 0;
  }

  mousePull(input, box) {
    const { mouse } = input;
    if (input.wasPressed('Mouse0') && TouchTargets.holding(box, mouse)) this.grip = mouse.y;
    else if (!input.isDown('Mouse0')) this.grip = null;
    if (this.grip === null) return 0;
    const pulled = mouse.y - this.grip;
    this.grip = mouse.y;
    return pulled;
  }
}
