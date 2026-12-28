import { KIYO_BODY } from '../../data/kiyo/body.js';
import { KIYO_FEEL } from '../../data/kiyo/feel.js';
import { KIYO } from '../../data/kiyo/fight.js';

const TAU = Math.PI * 2;
const { step: STEP, girth, gone } = KIYO_BODY;
const { flat, settle: SETTLE } = KIYO_FEEL.coil;

export class KiyoPose {
  static between([from, to], share) {
    return from + (to - from) * share;
  }

  static ease(share) {
    const t = Math.max(0, Math.min(1, share));
    return t * t * (3 - 2 * t);
  }

  static share({ from, at }, time) {
    return Math.max(0, Math.min(1, (time - from) / Math.max(0.01, at - from)));
  }

  static taper(share, thick = girth.tail) {
    return girth.tip + (thick - girth.tip) * Math.max(0, 1 - share ** 1.6) ** 0.85;
  }

  static wrapped(high, grip) {
    if (!grip || high <= 0) return high;
    return high * (1 - flat * KiyoPose.ease(grip.share / SETTLE));
  }

  static ringRadius({ grip, ring, ...cue }, time) {
    const { pulse, settle } = KIYO_BODY.ring;
    if (!grip) return KiyoPose.between(ring, KiyoPose.share(cue, time) ** 1.8);
    const beat = pulse * Math.exp(-(time - (grip.squeezedAt ?? grip.at)) * settle);
    return KiyoPose.between(KIYO.hold.ring, KiyoPose.ease(grip.share)) - beat;
  }

  static ring(cue, time) {
    const { stations, pitch, spin, faster, loose, outward, ends, rest, drop, first, close } = KIYO_BODY.ring;
    const { mark, away, grip } = cue;
    const radius = KiyoPose.ringRadius(cue, time);
    const closed = grip ? 1 : KiyoPose.ease(KiyoPose.share(cue, time) * close);
    const age = time - cue.from;
    let angle = away - first - (age * spin + (1 - closed) * faster);
    let turned = 0;
    return Array.from({ length: stations }, (_, index) => {
      const share = index / (stations - 1);
      const head = Math.max(0, 1 - share / ends[0]);
      const tail = Math.max(0, (share - 1 + ends[1]) / ends[1]);
      const reach = radius + pitch * (turned / TAU) + outward * (head ** 2 * 0.3 + tail ** 2);
      const swell = loose * (1 - closed) * Math.sin(angle * 2.6 + age * 2.4);
      const out = { x: mark.x + Math.cos(angle) * reach, y: mark.y + KiyoPose.wrapped(Math.sin(angle) * reach, grip), along: index * STEP + age * 70, radius: girth.coil, z: rest + swell - (head ** 1.4 + tail ** 1.2) * drop };
      angle -= STEP / reach;
      turned += STEP / reach;
      return out;
    });
  }

  static rim(cue, time, lake) {
    const { stations, step, arches, speed, low, high, inner, ends } = KIYO_BODY.rim;
    const share = KiyoPose.share(cue, time);
    const near = KiyoPose.between(inner, KiyoPose.ease(share));
    const moved = (time - cue.from) * speed * (1 + 0.7 * share);
    let angle = cue.away - moved * 0.55;
    return Array.from({ length: stations }, (_, index) => {
      const reach = lake.radiusAt(angle) * near;
      const wave = Math.sin(((index / stations) * arches - moved * 1.35) * TAU);
      const end = Math.min(1, index / ends, (stations - 1 - index) / ends);
      const out = { x: lake.x + Math.cos(angle) * reach, y: lake.y + Math.sin(angle) * reach, along: index * step - moved * 420, radius: girth.rim * (0.55 + 0.45 * end), z: gone + (low + high * Math.max(0, wave) * (0.7 + 0.3 * share) - gone) * end };
      angle += step / reach;
      return out;
    });
  }

  static roam({ from, away, way }, time, lake) {
    const { time: lasts, stations, ring, speed, slide, high, wander } = KIYO_BODY.roam;
    const age = time - from;
    const reach = lake.minRadius * ring;
    const middle = away + way * speed * (age - lasts / 2);
    const swell = Math.max(0, Math.sin(Math.PI * Math.min(1, age / lasts))) ** 0.8;
    return Array.from({ length: stations }, (_, index) => {
      const part = index / (stations - 1);
      const at = middle - (way * (part - 0.5) * (stations - 1) * STEP) / reach;
      const out = reach * (1 + wander * Math.sin(part * 3 + away));
      return { x: lake.x + Math.cos(at) * out, y: lake.y + Math.sin(at) * out, along: index * STEP - age * slide, radius: girth.trunk, z: gone + high * swell * Math.sin(Math.PI * part) ** 0.7 };
    });
  }

  static swing({ from, at }, time) {
    const { lead, time: lasts, back } = KIYO_BODY.sweep;
    const start = at - lead;
    if (time < start) return -1 - back * KiyoPose.ease((time - from) / Math.max(0.1, start - from - 0.1));
    const share = Math.min(1, (time - start) / lasts);
    return -1 - back + (2 + back) * KiyoPose.ease(share ** 0.86);
  }

  static sweep(cue, time, lake) {
    const { stations, lag, root, high, bend, settle, lift, near, short } = KIYO_BODY.sweep;
    const { degrees, beyond } = KIYO.moves.tailSweep;
    const half = (degrees * Math.PI) / 360;
    const lifted = KiyoPose.ease((time - cue.from) / lift);
    const drop = KiyoPose.ease((time - cue.at - 0.26) / settle);
    return Array.from({ length: stations }, (_, index) => {
      const share = index / (stations - 1);
      const swing = KiyoPose.swing(cue, time - lag * share);
      const angle = cue.angle + half * swing - bend * share * share * (1 - lifted * 0.3);
      const reach = (lake.radiusAt(angle) + beyond) * (near + (1 - near) * share) * (short + (1 - short) * lifted);
      const up = KiyoPose.ease((share - 0.05) / 0.4);
      return { x: lake.x + Math.cos(angle) * reach, y: lake.y + Math.sin(angle) * reach, along: index * STEP, radius: KiyoPose.taper(share, girth.trunk), z: root + (high * (0.6 + 0.4 * share) - root) * up * lifted - drop * 2.2 };
    });
  }

  static slap(cue, time, lake) {
    const { stations, root, aside, short, lift, past, bow, drop, rise, wriggle, root0, belly } = KIYO_BODY.slap;
    const { mark } = cue;
    const down = Math.max(0, Math.min(1, (time - cue.at + drop) / drop)) ** 2;
    const up = KiyoPose.ease((time - cue.from) / rise);
    const away = Math.atan2(lake.y - mark.y, lake.x - mark.x) + aside;
    const from = { x: mark.x + Math.cos(away) * root, y: mark.y + Math.sin(away) * root };
    const reach = root * (short + (past - short) * down);
    const curl = bow * (1 - down) * Math.sin((time - cue.from) * wriggle + 0.6);
    return Array.from({ length: stations }, (_, index) => {
      const share = index / (stations - 1);
      const side = curl * share * share + belly * Math.sin(share * Math.PI) * (1 - down);
      const high = root0 + (-root0 + (lift * (1 - down) + 0.5 * down) * share) * KiyoPose.ease(share / 0.32) * up;
      return { x: from.x - Math.cos(away) * reach * share - Math.sin(away) * side, y: from.y - Math.sin(away) * reach * share + Math.cos(away) * side, along: index * STEP, radius: KiyoPose.taper(share, girth.whip), z: high };
    });
  }

  static curl(cue, time, lake) {
    const { stations, root, ring, turns, high, rate, root0, line, inward, aside } = KIYO_BODY.curl;
    const { mark, grip } = cue;
    const share = grip ? 1 : KiyoPose.ease(KiyoPose.share(cue, time));
    const beat = grip ? KIYO_BODY.ring.pulse * Math.exp(-(time - (grip.squeezedAt ?? grip.at)) * KIYO_BODY.ring.settle) : 0;
    const reach = KiyoPose.between(ring, share) - beat;
    const away = Math.atan2(lake.y - mark.y, lake.x - mark.x) + aside;
    const wound = turns * TAU * (0.35 + 0.65 * share);
    return Array.from({ length: stations }, (_, index) => {
      const part = index / (stations - 1);
      const around = Math.max(0, (part - line) / (1 - line));
      const angle = away + around * wound + (time - cue.from) * rate;
      const far = part < line ? reach + (root - reach) * (1 - part / line) ** 1.4 : reach * (1 - inward * around);
      return { x: mark.x + Math.cos(angle) * far, y: mark.y + KiyoPose.wrapped(Math.sin(angle) * far, grip), along: index * STEP, radius: KiyoPose.taper(part, girth.coil), z: root0 + (-root0 + high * (0.35 + 0.65 * part)) * KiyoPose.ease(part / 0.4) };
    });
  }
}
