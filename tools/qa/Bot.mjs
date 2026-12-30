import { CONFIG } from '../../data/config.js';

const MOVES = ['KeyW', 'KeyA', 'KeyS', 'KeyD'];
const ACTIONS = ['Space', 'Space', 'KeyE', 'KeyE', 'KeyQ', 'KeyQ', 'Mouse2', 'Mouse2', CONFIG.heal.key, 'KeyF'];
const CALM_TICKS = 75;
const MENUS = ['Escape', 'Escape', CONFIG.characterScreen.key, CONFIG.journal.key, CONFIG.worldMap.key];

export const randomFrom = (seed) => {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export class Bot {
  constructor(game, random, { menus = 0.004, aims = 0.8, quiet = false } = {}) {
    Object.assign(this, { game, random, menus, aims, quiet });
    this.log = [];
    this.calm = 0;
  }

  pick(list) {
    return list[Math.floor(this.random() * list.length)];
  }

  press(code) {
    const { input, clock } = this.game;
    this.log.push(`${this.game.currentStateName}:${code}`);
    if (this.log.length > 25) this.log.shift();
    if (code.startsWith('Mouse')) input.mouse.buttons.add(code);
    else input.keysDown.add(code);
    input.pressed.push({ code, time: clock });
  }

  letGo(code) {
    this.game.input.mouse.buttons.delete(code);
    this.game.input.keysDown.delete(code);
  }

  aim() {
    const { game, random } = this;
    const state = game.currentState;
    const foes = state.enemies?.filter((enemy) => enemy.alive) ?? [];
    const { player } = state;
    if (player && foes.length && !state.paused && random() < this.aims) {
      const near = foes.reduce((best, foe) => (Math.hypot(foe.x - player.x, foe.y - player.y) < Math.hypot(best.x - player.x, best.y - player.y) ? foe : best));
      Object.assign(game.input.mouse, state.camera.worldToScreen(near));
      return near;
    }
    Object.assign(game.input.mouse, { x: random() * CONFIG.canvas.width, y: random() * CONFIG.canvas.height });
    return null;
  }

  walk(target) {
    const { player } = this.game.currentState;
    MOVES.forEach((key) => this.letGo(key));
    if (target && player && this.random() < 0.6) {
      if (target.y < player.y - 20) this.press('KeyW');
      if (target.y > player.y + 20) this.press('KeyS');
      if (target.x < player.x - 20) this.press('KeyA');
      if (target.x > player.x + 20) this.press('KeyD');
      return;
    }
    this.press(this.pick(MOVES));
    if (this.random() < 0.6) this.press(this.pick(MOVES));
  }

  strike() {
    const state = this.game.currentState;
    if (!state.player || state.paused) return;
    const foe = this.aim();
    if (foe && Math.hypot(foe.x - state.player.x, foe.y - state.player.y) > 1200 && this.game.currentStateName === 'Map' && this.random() < 0.3) {
      Object.assign(state.player, { x: foe.x + 90, y: foe.y });
      state.map.resolveCircle(state.player);
    }
    this.press(this.random() < 0.5 ? 'KeyQ' : 'KeyE');
  }

  holdsDash({ player }) {
    if (!player.liveWire) return false;
    if (this.calm === 0 && this.random() < 0.006) {
      this.letGo('Mouse0');
      this.letGo('Mouse2');
      this.press('Mouse2');
      this.calm = CALM_TICKS;
    }
    if (this.calm > 0) this.calm -= 1;
    if (this.calm === 1 && this.random() < 0.7) this.letGo('Mouse2');
    return this.calm > 0;
  }

  tick() {
    const { game, random } = this;
    const state = game.currentState;
    if (this.quiet) {
      if (state.paused && random() < 0.002) this.press('Escape');
      return;
    }
    if (state.paused && random() < 0.01) this.press('Escape');
    if (state.paused || !state.player || state.touchMode === 'menu') {
      if (random() < 0.12) {
        this.aim();
        this.press(random() < 0.75 ? 'Mouse0' : this.pick(['Escape', 'Space', 'Enter', 'KeyF', ...MENUS]));
      } else if (random() < 0.3) this.letGo('Mouse0');
      if (random() < 0.02) game.input.wheel += (random() - 0.5) * 800;
      return;
    }
    if (random() < 0.05) this.target = this.aim();
    if (random() < 0.03) this.walk(this.target);
    if (this.holdsDash(state)) return;
    if (random() < 0.08) this.press('Mouse0');
    else if (random() < 0.05) this.letGo('Mouse0');
    if (random() < 0.05) this.press(this.pick(ACTIONS));
    if (random() < this.menus) this.press(this.pick(MENUS));
  }
}
