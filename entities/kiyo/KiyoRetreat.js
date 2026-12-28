import { KIYO_BODY } from '../../data/kiyo/body.js';
import { KIYO } from '../../data/kiyo/fight.js';
import { KiyoShore } from './KiyoShore.js';

const { back, beyond, least, stare, lower, under, drift, speed, turn, fade, eyes, deepest } = KIYO.retreat;
const { calm, limp, wet, deep } = KIYO_BODY.motion;

export class KiyoRetreat {
  constructor(kiyo) {
    const { lair, body, skull } = kiyo;
    Object.assign(this, { kiyo, at: kiyo.time, trace: body.neck.trace(skull) });
    const ashore = lair.ashore(kiyo);
    this.length = ashore > wet ? Math.max(least, ashore + beyond) : 0;
    this.back = this.length ? back : 0;
  }

  get age() {
    return this.kiyo.time - this.at;
  }

  get sliding() {
    return this.age <= this.back && this.length > 0;
  }

  get lowering() {
    return Math.max(0, Math.min(1, (this.age - this.back - stare) / lower));
  }

  get under() {
    return this.age >= this.back + stare + lower;
  }

  get faded() {
    return Math.max(0, Math.min(1, (this.age - this.lasts + fade) / fade));
  }

  get lasts() {
    return this.back + stare + lower + under;
  }

  get done() {
    return this.age >= this.lasts;
  }

  get rise() {
    if (this.sliding) return this.kiyo.lair.ashore(this.kiyo) > wet ? limp : calm;
    return this.under ? deep : calm + (eyes - calm) * KiyoShore.ease(this.age - this.back) + (deepest - eyes) * KiyoShore.ease(this.lowering);
  }

  update(dt, player) {
    const { kiyo } = this;
    if (this.sliding) {
      Object.assign(kiyo, this.trace.at(KiyoShore.ease(this.age / this.back) * this.length));
      return;
    }
    const { lake } = kiyo.lair;
    const inward = KiyoShore.inward(lake, kiyo);
    const wanted = this.under ? inward : Math.atan2(player.y - kiyo.y, player.x - kiyo.x);
    const away = Math.atan2(Math.sin(wanted - kiyo.angle), Math.cos(wanted - kiyo.angle));
    kiyo.angle += Math.max(-turn * dt, Math.min(turn * dt, away));
    const gone = Math.max(0, this.age - this.lasts + under) / under;
    const step = (drift + (speed - drift) * KiyoShore.ease(gone * 2)) * dt;
    if (Math.hypot(lake.x - kiyo.x, lake.y - kiyo.y) > step) Object.assign(kiyo, { x: kiyo.x + Math.cos(inward) * step, y: kiyo.y + Math.sin(inward) * step });
  }
}
