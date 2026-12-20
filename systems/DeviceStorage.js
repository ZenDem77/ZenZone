import { CONFIG } from '../data/config.js';

export class DeviceStorage {
  static loadSettings() {
    const defaults = { volume: CONFIG.audio.defaultVolume, muted: false };
    try {
      const data = JSON.parse(localStorage.getItem(CONFIG.device.settingsKey) ?? 'null');
      const volumeValid = typeof data?.volume === 'number' && data.volume >= 0 && data.volume <= 1;
      if (!volumeValid || typeof data.muted !== 'boolean') return defaults;
      return { volume: data.volume, muted: data.muted };
    } catch {
      return defaults;
    }
  }

  static saveSettings(settings) {
    return DeviceStorage.write(CONFIG.device.settingsKey, settings);
  }

  static loadTutorialProgress() {
    try {
      return DeviceStorage.normalizeTutorial(JSON.parse(localStorage.getItem(CONFIG.device.tutorialKey) ?? 'null'));
    } catch {
      return DeviceStorage.normalizeTutorial(null);
    }
  }

  static normalizeTutorial(data) {
    if (!data || typeof data !== 'object') return { simpleMode: false, finished: [], hidePrompt: false };
    return {
      simpleMode: data.simpleMode === true,
      finished: Array.isArray(data.finished) ? data.finished.filter((id) => typeof id === 'string') : [],
      hidePrompt: data.hidePrompt === true,
    };
  }

  static saveTutorialProgress(progress) {
    return DeviceStorage.write(CONFIG.device.tutorialKey, DeviceStorage.normalizeTutorial(progress));
  }

  static write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  static clearLegacySaves() {
    const { legacyKeys, legacyPrefixes } = CONFIG.device;
    try {
      const keys = Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index));
      keys.filter((key) => key && (legacyKeys.includes(key) || legacyPrefixes.some((prefix) => key.startsWith(prefix)))).forEach((key) => localStorage.removeItem(key));
    } catch {
      return;
    }
  }
}
