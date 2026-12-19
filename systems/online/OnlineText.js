import { CONFIG } from '../../data/config.js';
import { ONLINE_TEXT } from '../../data/online.js';

export class OnlineText {
  static values() {
    const { username, password, sync } = CONFIG.online;
    return {
      minUsername: username.minLength,
      maxUsername: username.maxLength,
      minPassword: password.minLength,
      cloudDebounce: sync.debounce,
      codeLength: CONFIG.online.otp.length,
      confirmWord: CONFIG.online.deleteConfirmWord,
    };
  }

  static pick(key, simple = false, extra = {}) {
    const entry = ONLINE_TEXT[key] ?? ONLINE_TEXT.unknown;
    const text = simple ? entry.simple : entry.standard;
    const values = { ...OnlineText.values(), ...extra };
    return text.replace(/\{(\w+)\}/g, (match, name) => (name in values ? String(values[name]) : match));
  }

  static has(key) {
    return key in ONLINE_TEXT;
  }
}
