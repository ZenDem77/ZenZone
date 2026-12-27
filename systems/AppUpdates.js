import { CONFIG } from '../data/config.js';
import { Device } from './Device.js';

export class AppUpdates {
  constructor(game = null) {
    this.game = game;
    this.registration = null;
    this.switching = false;
    this.replaced = false;
  }

  static get released() {
    return Device.released && 'serviceWorker' in navigator;
  }

  get safe() {
    const { game } = this;
    if (!game) return false;
    return game.currentStateName === 'Menu' && !game.run && !game.suspended && !game.loading.active && !game.currentState.settingsPanel.active;
  }

  async start() {
    if (!AppUpdates.released) return;
    const { serviceWorker } = navigator;
    const updating = Boolean(serviceWorker.controller);
    serviceWorker.addEventListener('controllerchange', () => { this.replaced = this.replaced || updating || this.switching; });
    this.keepSaves();
    try {
      this.registration = await serviceWorker.register('sw.js', { updateViaCache: 'none' });
    } catch {
      return;
    }
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) this.look();
    });
    setInterval(() => this.look(), CONFIG.updates.lookEvery * 1000);
    setInterval(() => this.apply(), CONFIG.updates.applyEvery * 1000);
  }

  keepSaves() {
    if (window.matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches) navigator.storage?.persist?.().catch(() => {});
  }

  look() {
    this.registration.update().catch(() => {});
  }

  apply() {
    if (!this.safe) return;
    if (this.replaced) {
      this.replaced = false;
      location.reload();
      return;
    }
    if (this.switching || !this.registration.waiting) return;
    this.switching = true;
    this.registration.waiting.postMessage('switch');
  }
}
