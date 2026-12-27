export class TouchMode {
  static on = globalThis.matchMedia?.('(pointer: coarse)').matches ?? false;

  static pressing = false;

  static fitted = new WeakMap();

  static merge(base, extra) {
    const both = (value, more) => value && more && typeof value === 'object' && typeof more === 'object' && !Array.isArray(more);
    const merged = Object.entries(extra).map(([key, more]) => [key, both(base[key], more) ? TouchMode.merge(base[key], more) : more]);
    return { ...base, ...Object.fromEntries(merged) };
  }

  static fit(settings) {
    if (!TouchMode.on || !settings.touch) return settings;
    if (!TouchMode.fitted.has(settings)) TouchMode.fitted.set(settings, TouchMode.merge(settings, settings.touch));
    return TouchMode.fitted.get(settings);
  }

  static get upright() {
    return TouchMode.on && window.innerHeight > window.innerWidth;
  }
}
