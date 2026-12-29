import { Device } from './Device.js';

export class Fullscreen {
  static chosen = false;
  static wanted = true;
  static greeted = false;

  static apply({ fullscreen }) {
    Fullscreen.wanted = fullscreen;
  }

  static get settings() {
    return { fullscreen: Fullscreen.wanted };
  }

  static async greet() {
    const { wanted, greeted, supported, active } = Fullscreen;
    if (greeted || !wanted || !Device.phone || !supported) return;
    if (!active) await Fullscreen.toggle();
    Fullscreen.greeted = Fullscreen.active;
  }

  static get supported() {
    return Boolean(document.fullscreenEnabled);
  }

  static get active() {
    return Boolean(document.fullscreenElement);
  }

  static watch(onLeave) {
    document.addEventListener('fullscreenchange', () => {
      const { active, chosen } = Fullscreen;
      Fullscreen.chosen = active;
      if (active) navigator.keyboard?.lock?.(['Escape']).catch(() => {});
      else navigator.keyboard?.unlock?.();
      if (!active && chosen) onLeave();
    });
  }

  static toggle() {
    const { active } = Fullscreen;
    Fullscreen.chosen = !active;
    const change = active ? document.exitFullscreen() : document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    return change.catch(() => { Fullscreen.chosen = Fullscreen.active; });
  }
}
