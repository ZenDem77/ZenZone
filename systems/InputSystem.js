import { CONFIG } from '../data/config.js';
import { TOUCH } from '../data/touch.js';
import { PlayInput } from './PlayInput.js';
import { TouchControls } from './TouchControls.js';
import { TouchMode } from './TouchMode.js';

export class InputSystem {
  constructor(canvas, getClock) {
    this.canvas = canvas;
    this.getClock = getClock;
    this.keysDown = new Set();
    this.pressed = [];
    this.mouse = { x: 0, y: 0, buttons: new Set() };
    this.typed = [];
    this.wheel = 0;
    this.dragged = 0;
    this.interruptions = 0;
    this.touch = new TouchControls(this);
    this.playInput = new PlayInput(this);
    this.bindEvents();
    this.touch.bind(canvas);
  }

  bindEvents() {
    window.addEventListener('keydown', (event) => {
      if (event.target === this.touch.keyboard.field && event.target) {
        if (event.key === 'Enter') this.notePress('Enter');
        return;
      }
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
      this.touch.clear();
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

  get pinching() {
    return this.touch.menu.pair !== null;
  }

  get play() {
    return TouchMode.on ? this.playInput : this;
  }

  get stick() {
    return this.touch.stick;
  }

  notePress(code) {
    this.pressed.push({ code, time: this.getClock() });
  }

  type(event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key?.length === 1 || event.key === 'Backspace') this.typed.push(event.key);
    if (event.key === "'" || event.key === '/') event.preventDefault();
  }

  updateMouse(event) {
    TouchMode.on = false;
    Object.assign(this.mouse, this.pointOf(event.clientX, event.clientY));
  }

  pointOf(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    return { x: ((clientX - rect.left) / rect.width) * CONFIG.canvas.width, y: ((clientY - rect.top) / rect.height) * CONFIG.canvas.height };
  }

  isDown(code) {
    return this.keysDown.has(code) || this.mouse.buttons.has(code) || this.touch.holds(code);
  }

  wasPressed(code) {
    return this.pressed.find((press) => press.code === code) ?? null;
  }

  pressOrder(codes) {
    return this.pressed.map(({ code }) => code).filter((code) => codes.includes(code));
  }

  takeWheel() {
    const wheel = this.wheel;
    this.wheel = 0;
    return wheel;
  }

  suppressHeld() {
    this.interruptions++;
    this.mouse.buttons.clear();
    this.touch.drop();
    this.pressed = this.pressed.filter(({ code }) => !code.startsWith('Mouse') && code !== TOUCH.attack);
  }

  endTick() {
    this.touch.endTick();
    this.pressed.length = 0;
    this.typed.length = 0;
    this.wheel = 0;
    this.dragged = 0;
  }
}
