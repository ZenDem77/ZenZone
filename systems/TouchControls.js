import { CONFIG } from '../data/config.js';
import { TOUCH } from '../data/touch.js';
import { MenuFingers } from './MenuFingers.js';
import { TouchKeyboard } from './TouchKeyboard.js';
import { TouchMode } from './TouchMode.js';
import { TouchTargets } from './TouchTargets.js';

const DIRECTIONS = { KeyD: [1, 0], KeyA: [-1, 0], KeyS: [0, 1], KeyW: [0, -1] };
const HALF_TURN = Math.sin(Math.PI / 8);

export class TouchControls {
  constructor(input) {
    this.input = input;
    this.layout = () => ({ mode: 'menu', buttons: [], taps: [] });
    this.touches = new Map();
    this.hand = { dragging: false, vector: { x: 1, y: 0 } };
    this.lifted = [];
    this.letGo = false;
    this.menu = new MenuFingers(input);
    this.keyboard = new TouchKeyboard();
  }

  bind(canvas) {
    const { body } = canvas.ownerDocument ?? {};
    const each = (event, action) => {
      if (![canvas, body].includes(event.target)) return;
      event.preventDefault();
      for (const { identifier, clientX, clientY } of event.changedTouches) action(identifier, this.input.pointOf(clientX, clientY), { x: clientX, y: clientY });
    };
    const target = body ?? canvas;
    target.addEventListener('touchstart', (event) => each(event, (id, point, client) => this.start(id, point, client)), { passive: false });
    target.addEventListener('touchmove', (event) => each(event, (id, point, client) => this.move(id, point, client)), { passive: false });
    for (const name of ['touchend', 'touchcancel']) target.addEventListener(name, (event) => each(event, (id) => this.end(id)), { passive: false });
  }

  get stickTouch() {
    return [...this.touches.values()].find(({ role }) => role === 'stick') ?? null;
  }

  get stick() {
    const touch = this.stickTouch;
    if (!touch) return null;
    const { x, y } = TouchControls.pull(touch, TOUCH.stick);
    const length = Math.hypot(x, y);
    return length < TOUCH.stick.dead ? null : { x: x / length, y: y / length };
  }

  static pull({ origin, point }, { radius }) {
    const x = (point.x - origin.x) / radius;
    const y = (point.y - origin.y) / radius;
    const length = Math.max(1, Math.hypot(x, y));
    return { x: x / length, y: y / length };
  }

  holds(code) {
    const direction = DIRECTIONS[code];
    const { stick } = this;
    return Boolean(direction && stick) && stick.x * direction[0] + stick.y * direction[1] > HALF_TURN;
  }

  buttonAt(point, buttons) {
    const gap = ({ x, y, radius }) => Math.hypot(point.x - x, point.y - y) - radius;
    return buttons.filter((button) => gap(button) <= TOUCH.slop).sort((a, b) => gap(a) - gap(b))[0] ?? null;
  }

  menuTouches() {
    return [...this.touches.values()].filter(({ role }) => role === 'menu');
  }

  start(id, point, client = point) {
    TouchMode.on = true;
    TouchMode.pressing = true;
    const { mode, buttons, taps } = this.layout();
    const touch = { origin: { ...point }, point: { ...point }, client: { ...client }, role: 'tap', code: 'Mouse0', far: false };
    if (['menu', 'map'].includes(mode)) {
      this.startInMenu(id, touch, mode);
      return;
    }
    this.touches.set(id, touch);
    const button = this.buttonAt(point, buttons);
    if (button) {
      Object.assign(touch, { role: 'button', code: button.code, drags: button.drags });
      Object.assign(this.input.mouse, TOUCH.away);
      this.press(button.code);
    } else if (['scene', 'walk'].includes(mode) && TouchControls.inSkipCorner(point)) {
      Object.assign(touch, { role: 'button', code: CONFIG.bossIntro.skip.key });
      this.press(touch.code);
    } else if (['play', 'walk'].includes(mode) && point.x < CONFIG.canvas.width * TOUCH.stick.side && !this.stickTouch) {
      Object.assign(touch, { role: 'stick', taps });
    } else {
      this.tap(this.menu.aim(point).point, taps);
    }
  }

  startInMenu(id, touch, mode) {
    const others = [...this.touches.values()].filter(({ role }) => role === 'menu' || (mode === 'map' && role === 'tap'));
    this.touches.set(id, touch);
    const { target, point } = this.menu.aim(touch.point);
    if (others.length === 0 && (mode === 'map' || target?.hold)) {
      this.tap(point);
      return;
    }
    if (others.length > 0) {
      this.input.mouse.buttons.delete('Mouse0');
      this.input.pressed = this.input.pressed.filter(({ code }) => code !== 'Mouse0');
      others.forEach((other) => { other.role = 'menu'; });
    }
    this.menu.begin(touch, others);
    if (others.length === 0) Object.assign(this.input.mouse, point);
  }

  endInMenu(touch) {
    const left = this.menuTouches();
    if (left.length === 0) this.menu.forget();
    left.forEach((other) => { other.from = { ...other.client }; });
    if (touch.far) {
      Object.assign(this.input.mouse, TOUCH.away);
      return;
    }
    const { target, point } = this.menu.aim(touch.origin);
    if (target?.keyboard) {
      this.keyboard.open(target.keyboard);
      this.menu.zoom?.showField(TouchTargets.middle(target));
      return;
    }
    if (this.keyboard.active) {
      this.keyboard.close();
      this.menu.zoom?.reset();
    }
    this.tap(point);
    this.lifted.push({ code: 'Mouse0' });
  }

  static inSkipCorner({ x, y }) {
    const { width, height } = CONFIG.canvas;
    return x > width - TOUCH.skip.width && y > height - TOUCH.skip.height;
  }

  move(id, point, client = point) {
    const touch = this.touches.get(id);
    if (!touch) return;
    Object.assign(touch.point, point);
    Object.assign(touch.client, client);
    if (Math.hypot(point.x - touch.origin.x, point.y - touch.origin.y) > TOUCH.still) touch.far = true;
    if (touch.role === 'menu') this.menu.move(touch, this.menuTouches(), this.layout().mode);
    if (touch.role === 'tap') Object.assign(this.input.mouse, point);
    if (touch.role === 'stick') this.followThumb(touch);
    if (touch.role === 'button' && touch.drags) this.drag(touch);
  }

  followThumb({ origin, point }) {
    const { radius } = TOUCH.stick;
    const distance = Math.hypot(point.x - origin.x, point.y - origin.y);
    if (distance <= radius) return;
    const share = (distance - radius) / distance;
    origin.x += (point.x - origin.x) * share;
    origin.y += (point.y - origin.y) * share;
  }

  drag(touch) {
    const vector = TouchControls.pull(touch, TOUCH.drag);
    const dragging = Math.hypot(vector.x, vector.y) >= TOUCH.drag.dead;
    this.letGo = false;
    this.hand.dragging = dragging;
    if (dragging) this.hand.vector = vector;
  }

  end(id) {
    const touch = this.touches.get(id);
    if (!touch) return;
    this.touches.delete(id);
    TouchMode.pressing = this.touches.size > 0;
    if (touch.role === 'menu') this.endInMenu(touch);
    if (touch.role === 'stick' && !touch.far) {
      this.tap(this.menu.aim(touch.point).point, touch.taps);
      this.lifted.push({ code: 'Mouse0' });
    }
    if (['button', 'tap'].includes(touch.role)) this.lifted.push({ code: touch.code, drags: touch.drags });
  }

  press(code) {
    this.lifted = this.lifted.filter((lift) => lift.code !== code);
    this.input.keysDown.add(code);
    this.input.notePress(code);
  }

  tap(point, extra = []) {
    this.lifted = this.lifted.filter(({ code }) => code !== 'Mouse0');
    Object.assign(this.input.mouse, { x: point.x, y: point.y });
    this.input.mouse.buttons.add('Mouse0');
    ['Mouse0', ...extra].forEach((code) => this.input.notePress(code));
  }

  drop() {
    for (const touch of this.touches.values()) {
      if (touch.role === 'button') this.input.keysDown.delete(touch.code);
      if (touch.role !== 'stick') touch.role = 'done';
    }
    this.lifted.forEach(({ code }) => this.input.keysDown.delete(code));
    this.lifted = [];
    this.hand.dragging = false;
    if (TouchMode.on) Object.assign(this.input.mouse, TOUCH.away);
  }

  clear() {
    this.drop();
    this.input.mouse.buttons.clear();
    this.touches.clear();
    this.menu.forget();
    TouchMode.pressing = false;
  }

  endTick() {
    if (this.letGo) this.hand.dragging = false;
    this.letGo = false;
    for (const { code, drags } of this.lifted) {
      this.input.keysDown.delete(code);
      this.input.mouse.buttons.delete(code);
      if (drags) this.letGo = true;
    }
    this.lifted = [];
  }
}
