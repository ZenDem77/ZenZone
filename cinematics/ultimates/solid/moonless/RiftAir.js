import { Vec } from '../../../worldEnd/solid/gl/Vec.js';
import { Track } from '../../../worldEnd/Track.js';

export class RiftAir {
  constructor(play, settings) {
    const { mist, motes } = settings;
    Object.assign(this, { play, settings });
    this.mist = play.planBits(mist.count);
    this.motes = play.planBits(motes.count);
  }

  spot(share, aside, high) {
    const { ruin } = this.play;
    const { line: [from, to], wide } = ruin.main;
    const [x, z] = ruin.place([from[0] + (to[0] - from[0]) * share + aside * wide, from[1] + (to[1] - from[1]) * share]);
    return [x, high, z];
  }

  dust(time, dust) {
    const { from, count, life, rise, low, size, strength, fade } = this.settings.mist;
    if (time < from) return;
    const { colors } = this.play.script;
    this.mist.forEach(({ speed, lift, wide, turn, seed }, index) => {
      const age = (((time - from) / life + speed) % 1 + 1) % 1;
      const fresh = Math.min(1, (time - from) * 3) * (1 - Track.smooth(time, ...fade));
      const at = this.spot((index + 0.5) / count, (lift - 0.5) * 1.1, low + rise * age * (0.6 + speed));
      dust.add(at, size * wide * (0.5 + age), colors.dust, strength * fresh * Math.sin(age * Math.PI), seed, { turn: turn + age * 0.6, stretch: 1.7 });
    });
  }

  glow(time, streaks) {
    const { from, life, rise, size, color, fade } = this.settings.motes;
    if (time < from) return;
    const left = 1 - Track.smooth(time, ...fade);
    this.motes.forEach(({ angle, speed, lift, wide, turn }) => {
      const age = (time - from) / (life * (0.6 + wide)) + lift;
      const own = age % 1;
      if (age < lift + 0.02) return;
      const at = this.spot(speed, Math.cos(angle) * 0.8 + Math.sin(age * 4 + turn) * 0.12, -1 + rise * own * wide);
      streaks.add(at, Vec.add(at, [0, 1, 0], size * 3), size * 0.3 * wide, Vec.scale(color, Math.sin(own * Math.PI) * left), 0.4, size * wide);
    });
  }

  lamp(time) {
    const { at: [share, high], power, color } = this.settings.lamp;
    return { at: this.spot(share, 0, high), power: Track.at(power, time), color };
  }
}
