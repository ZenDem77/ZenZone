export class SceneMode {
  static flat = false;

  static told = false;

  static trouble = null;

  static struck = false;

  static changes = 0;

  static probe = null;

  static get settings() {
    return { flatScenes: SceneMode.flat, scenesTold: SceneMode.told };
  }

  static apply({ flatScenes = false, scenesTold = false } = {}) {
    SceneMode.flat = flatScenes;
    SceneMode.told = scenesTold;
    SceneMode.trouble = null;
    SceneMode.struck = false;
  }

  static check(probe = SceneMode.probe) {
    SceneMode.probe = probe;
    try {
      probe?.();
    } catch (error) {
      SceneMode.trouble = error.reason ?? 'lost';
    }
  }

  static toggle() {
    SceneMode.flat = !SceneMode.flat;
    SceneMode.changes++;
    if (SceneMode.flat) return;
    SceneMode.apply();
    SceneMode.check();
  }

  static report(error) {
    SceneMode.trouble = error.reason ?? 'lost';
    SceneMode.struck = true;
  }

  static get news() {
    return SceneMode.struck && !SceneMode.told && !SceneMode.flat;
  }

  static tell() {
    SceneMode.told = true;
  }

  static get status() {
    if (SceneMode.flat) return 'flat';
    return SceneMode.trouble ?? 'solid';
  }
}
