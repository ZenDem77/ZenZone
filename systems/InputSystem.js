import { CONFIG } from '../data/config.js';

export class InputSystem {
  constructor(canvas, getClock) {
    this.canvas = canvas;
    this.getClock = getClock;
    this.keysDown = new Set();
    this.pressed = [];
    this.mouse = { x: 0, y: 0, buttons: new Set() };
    this.typed = [];
    this.wheel = 0;
    this.interruptions = 0;
    this.bindEvents();
  }

  bindEvents() {
    window.addEventListener('keydown', (event) => {
      this.type(event);
      if (event.repeat) return;
      this.keysDown.add(event.code);
      this.pressed.push({ code: event.code, time: this.getClock() });
      if (event.code === 'Space') event.preventDefault();
    });
    window.addEventListener('keyup', (event) => this.keysDown.delete(event.code));
    window.addEventListener('blur', () => {
      this.interruptions++;
      this.keysDown.clear();
      this.mouse.buttons.clear();
    });
    this.canvas.addEventListener('mousemove', (event) => this.updateMouse(event));
    this.canvas.addEventListener('mousedown', (event) => {
      this.updateMouse(event);
      const code = `Mouse${event.button}`;
      this.mouse.buttons.add(code);
      this.pressed.push({ code, time: this.getClock() });
    });
    window.addEventListener('mouseup', (event) => this.mouse.buttons.delete(`Mouse${event.button}`));
    window.addEventListener('contextmenu', (event) => event.preventDefault());
    this.canvas.addEventListener('wheel', (event) => {
      this.wheel += event.deltaY;
      event.preventDefault();
    }, { passive: false });
  }

  type(event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key?.length === 1 || event.key === 'Backspace') this.typed.push(event.key);
    if (event.key === "'" || event.key === '/') event.preventDefault();
  }

  updateMouse(event) {
    const rect = this.canvas.getBoundingClientRect();
    this.mouse.x = ((event.clientX - rect.left) / rect.width) * CONFIG.canvas.width;
    this.mouse.y = ((event.clientY - rect.top) / rect.height) * CONFIG.canvas.height;
  }

  isDown(code) {
    return this.keysDown.has(code) || this.mouse.buttons.has(code);
  }

  wasPressed(code) {
    return this.pressed.find((press) => press.code === code) ?? null;
  }

  takeWheel() {
    const wheel = this.wheel;
    this.wheel = 0;
    return wheel;
  }

  suppressHeld() {
    this.interruptions++;
    this.mouse.buttons.clear();
    this.pressed = this.pressed.filter((press) => !press.code.startsWith('Mouse'));
  }

  endTick() {
    this.pressed.length = 0;
    this.typed.length = 0;
    this.wheel = 0;
  }
}
