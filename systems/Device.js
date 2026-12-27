const APP_MODES = ['fullscreen', 'standalone', 'minimal-ui'];
const INSIDE_APP = /; wv\)|FBAN|FBAV|FB_IAB|Messenger|Instagram|Line\/|TikTok|musical_ly|Snapchat|Twitter/i;

export class Device {
  static get agent() {
    return globalThis.navigator?.userAgent ?? '';
  }

  static get android() {
    return /Android/i.test(Device.agent);
  }

  static get iphone() {
    return /iPhone|iPod/i.test(Device.agent);
  }

  static get phone() {
    return Device.android || Device.iphone;
  }

  static get insideApp() {
    return INSIDE_APP.test(Device.agent);
  }

  static get installed() {
    return globalThis.navigator?.standalone === true || APP_MODES.some((mode) => window.matchMedia?.(`(display-mode: ${mode})`).matches);
  }

  static get released() {
    return Boolean(document.querySelector('meta[name="release"]'));
  }
}
