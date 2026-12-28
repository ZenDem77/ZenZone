import { KIYO_VOICES } from '../../data/kiyo/sounds.js';

const { body, every } = KIYO_VOICES;

export class KiyoVoice {
  constructor(kiyo) {
    this.kiyo = kiyo;
    this.licks = false;
    this.left = every[0];
  }

  get free() {
    const { kiyo } = this;
    return kiyo.state === 'chasing' || kiyo.state === 'recovery';
  }

  update(dt, world) {
    const { kiyo, free } = this;
    const licks = free && kiyo.motion.tongue > 0;
    if (licks && !this.licks) kiyo.voice(body.tongue, world);
    this.licks = licks;
    this.left -= dt;
    if (this.left > 0 || !free || kiyo.skull.rise < 0) return;
    this.left = every[0] + Math.random() * (every[1] - every[0]);
    kiyo.voice(body.hiss, world);
  }
}
