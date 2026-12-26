export class Fullscreen {
  static chosen = false;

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
