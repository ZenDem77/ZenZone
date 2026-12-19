import { CONFIG } from '../../data/config.js';

export class TextInputOverlay {
  constructor(canvas) {
    this.canvas = canvas;
    this.fields = new Map();
    this.onSubmit = null;
    this.onCancel = null;
    this.form = document.createElement('form');
    this.form.autocomplete = 'on';
    this.form.noValidate = true;
    this.form.style.position = 'absolute';
    this.form.style.left = '0';
    this.form.style.top = '0';
    this.form.style.margin = '0';
    this.form.style.zIndex = String(CONFIG.online.ui.input.zIndex);
    this.form.addEventListener('submit', (event) => {
      event.preventDefault();
      this.onSubmit?.();
    });
    document.body.appendChild(this.form);
  }

  show(fields, { onSubmit = null, onCancel = null } = {}) {
    this.hide();
    this.onSubmit = onSubmit;
    this.onCancel = onCancel;
    fields.forEach((field, index) => this.fields.set(field.id, { ...field, element: this.createInput(field, index) }));
    this.layout();
    const first = fields.find((field) => field.focus) ?? fields[0];
    if (first) this.focus(first.id);
  }

  createInput(field, index) {
    const style = CONFIG.online.ui.input;
    const input = document.createElement('input');
    input.type = field.type ?? 'text';
    input.name = field.name ?? field.id;
    input.autocomplete = field.autocomplete ?? 'off';
    input.spellcheck = false;
    input.tabIndex = index + 1;
    input.setAttribute('aria-label', field.label ?? field.id);
    if (field.maxLength) input.maxLength = field.maxLength;
    if (field.value) input.value = field.value;
    if (field.inputMode) input.inputMode = field.inputMode;
    if (field.type === 'email' || field.autocapitalize === false) input.autocapitalize = 'off';
    Object.assign(input.style, {
      position: 'fixed',
      boxSizing: 'border-box',
      margin: '0',
      outline: 'none',
      background: style.background,
      color: style.text,
      border: `${style.borderWidth}px solid ${style.border}`,
      borderRadius: `${style.radius}px`,
      fontFamily: CONFIG.theme.font,
    });
    input.addEventListener('focus', () => { input.style.borderColor = style.focusBorder; });
    input.addEventListener('blur', () => { input.style.borderColor = style.border; });
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        this.onSubmit?.();
      } else if (event.key === 'Escape') {
        event.preventDefault();
        input.blur();
        this.onCancel?.();
      }
    });
    this.form.appendChild(input);
    return input;
  }

  layout() {
    if (this.fields.size === 0) return;
    const rect = this.canvas.getBoundingClientRect();
    const scale = rect.width / CONFIG.canvas.width;
    const style = CONFIG.online.ui.input;
    this.fields.forEach(({ x, y, width, height, element }) => {
      Object.assign(element.style, {
        left: `${rect.left + x * scale}px`,
        top: `${rect.top + y * scale}px`,
        width: `${width * scale}px`,
        height: `${height * scale}px`,
        fontSize: `${style.fontSize * scale}px`,
        padding: `0 ${style.paddingX * scale}px`,
        borderWidth: `${Math.max(1, style.borderWidth * scale)}px`,
      });
    });
  }

  hide() {
    this.fields.forEach(({ element }) => element.remove());
    this.fields.clear();
    this.onSubmit = null;
    this.onCancel = null;
  }

  value(id) {
    return this.fields.get(id)?.element.value ?? '';
  }

  setValue(id, value) {
    const field = this.fields.get(id);
    if (field) field.element.value = value;
  }

  focus(id) {
    this.fields.get(id)?.element.focus({ preventScroll: true });
  }

  setDisabled(disabled) {
    this.fields.forEach(({ element }) => { element.disabled = disabled; });
  }

  get active() {
    return this.fields.size > 0;
  }
}
