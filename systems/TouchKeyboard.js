import { CONFIG } from '../data/config.js';
import { TOUCH } from '../data/touch.js';

export class TouchKeyboard {
  constructor() {
    this.field = null;
    this.entry = null;
  }

  get active() {
    return this.entry !== null;
  }

  build() {
    this.field = document.createElement('input');
    Object.assign(this.field, { type: 'text', maxLength: CONFIG.save.nameLength, autocomplete: 'off', spellcheck: false, enterKeyHint: 'done' });
    Object.assign(this.field.style, TOUCH.keyboard.style);
    this.field.addEventListener('input', () => this.entry?.set(this.field.value.slice(0, CONFIG.save.nameLength)));
    this.field.addEventListener('blur', () => { this.entry = null; });
    document.body.append(this.field);
  }

  open(entry) {
    if (!this.field) this.build();
    this.entry = entry;
    this.field.value = entry.value;
    this.field.focus();
    this.field.setSelectionRange(entry.value.length, entry.value.length);
  }

  follow(entry) {
    if (!this.active) return;
    if (entry !== this.entry) this.close();
    else if (this.field.value !== entry.value) this.field.value = entry.value;
  }

  close() {
    if (!this.active) return;
    this.entry = null;
    this.field.blur();
  }
}
