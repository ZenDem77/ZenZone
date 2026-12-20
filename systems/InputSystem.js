import { CONFIG } from '../data/config.js';
import { InputFrame } from '../world/InputFrame.js';

export class InputSystem {
  constructor(canvas, getClock) {
    this.canvas = canvas;
    this.getClock = getClock;
    this.keysDown = new Set();
    this.pressed = [];
    this.mouse = { x: 0, y: 0, buttons: new Set() };
    this.wheel = 0;
    this.bindEvents();
  }

  bindEvents() {
    window.addEventListener('keydown', (event) => {
      if (event.repeat || InputSystem.isTyping(event)) return;
      this.keysDown.add(event.code);
      this.pressed.push({ code: event.code, time: this.getClock() });
      if (event.code === 'Space') event.preventDefault();
    });
    window.addEventListener('keyup', (event) => this.keysDown.delete(event.code));
    window.addEventListener('blur', () => {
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

  static isTyping(event) {
    const target = event.target;
    return Boolean(target) && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable === true);
  }

  updateMouse(event) {
    const rect = this.canvas.getBoundingClientRect();
    this.mouse.x = ((event.clientX - rect.left) / rect.width) * this.canvas.width;
    this.mouse.y = ((event.clientY - rect.top) / rect.height) * this.canvas.height;
  }

  isDown(code) {
    return this.keysDown.has(code) || this.mouse.buttons.has(code);
  }

  wasPressed(code) {
    return this.pressed.find((press) => press.code === code) ?? null;
  }

  consume(code) {
    this.pressed = this.pressed.filter((press) => press.code !== code);
  }

  takeWheel() {
    const wheel = this.wheel;
    this.wheel = 0;
    return wheel;
  }

  suppressHeld() {
    this.mouse.buttons.clear();
    this.pressed = this.pressed.filter((press) => !press.code.startsWith('Mouse'));
  }

  pressTime(code) {
    return this.wasPressed(code)?.time ?? null;
  }

  frame(aim, uiBlocked) {
    const keys = CONFIG.controls;
    const axis = (positive, negative) => (this.isDown(positive) ? 1 : 0) - (this.isDown(negative) ? 1 : 0);
    return new InputFrame({
      move: { x: axis(keys.moveRight, keys.moveLeft), y: axis(keys.moveDown, keys.moveUp) },
      aim,
      attackDown: this.isDown(keys.attack),
      uiBlocked,
      presses: {
        attack: this.pressTime(keys.attack),
        dash: this.pressTime(keys.dash),
        defend: this.pressTime(keys.defend),
        heal: this.pressTime(CONFIG.heal.key),
      },
    });
  }

  endTick() {
    this.pressed.length = 0;
  }
}
