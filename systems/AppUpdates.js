import { CONFIG } from '../data/config.js';
import { Device } from './Device.js';

export class AppUpdates {
  constructor(game = null) {
    this.game = game;
    this.registration = null;
    this.switching = false;
    this.replaced = false;
    this.found = null;
    this.told = null;
    this.offered = null;
    this.waited = 0;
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
    this.apply();
    setInterval(() => this.apply(), CONFIG.updates.applyEvery * 1000);
  }

  keepSaves() {
    if (window.matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches) navigator.storage?.persist?.().catch(() => {});
  }

  look() {
    this.registration.update().catch(() => {});
  }

  tell() {
    const { waiting } = this.registration;
    const { game } = this;
    if (!waiting || !game?.run || this.told === waiting || game.currentState.cinematic || game.currentState.paused) return;
    this.told = waiting;
    game.updateNotice.tell(game.tutorialProgress.simpleMode);
  }

  install() {
    this.switching = true;
    this.waited = 0;
    this.registration.waiting?.postMessage('switch');
  }

  hold(installing) {
    const { updateNotice } = this.game;
    if (this.found !== installing) {
      this.found = installing;
      this.waited = 0;
    }
    this.waited += CONFIG.updates.applyEvery;
    if (this.waited > CONFIG.updates.holdFor) updateNotice.close();
    else if (!updateNotice.active) updateNotice.show('loading');
  }

  apply() {
    this.tell();
    if (!this.safe) return;
    const { updateNotice } = this.game;
    const { installing, waiting } = this.registration;
    if (this.switching) this.waited += CONFIG.updates.applyEvery;
    if (this.replaced || (this.switching && this.waited > CONFIG.updates.switchFor)) {
      this.replaced = false;
      this.switching = false;
      location.reload();
      return;
    }
    if (this.switching) return;
    if (waiting) {
      if (this.offered === waiting && updateNotice.active) return;
      this.offered = waiting;
      updateNotice.offer(() => this.install());
    } else if (installing && navigator.serviceWorker?.controller) {
      this.hold(installing);
    } else if (updateNotice.active) {
      updateNotice.close();
    }
  }
}
