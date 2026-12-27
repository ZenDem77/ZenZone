import { PHONE_SCALE, PHONE_SIZES } from '../data/phoneSizes.js';
import { Device } from './Device.js';

export class PhoneSizes {
  static on = false;

  static before = [];

  static write(target, sizes) {
    for (const [key, value] of Object.entries(sizes)) {
      const nested = value && typeof value === 'object' && !Array.isArray(value) && target[key] && typeof target[key] === 'object';
      if (nested) {
        PhoneSizes.write(target[key], value);
        continue;
      }
      PhoneSizes.before.push({ target, key, had: key in target, value: target[key] });
      target[key] = value;
    }
  }

  static use() {
    if (PhoneSizes.on) return;
    PhoneSizes.on = true;
    PHONE_SIZES.forEach(([target, sizes]) => PhoneSizes.write(target, sizes));
  }

  static reset() {
    PhoneSizes.before.reverse().forEach(({ target, key, had, value }) => {
      if (had) target[key] = value;
      else delete target[key];
    });
    PhoneSizes.before = [];
    PhoneSizes.on = false;
  }

  static scale(part) {
    return PhoneSizes.on ? PHONE_SCALE[part] : 1;
  }

  static apply() {
    if (Device.phone) PhoneSizes.use();
  }
}
