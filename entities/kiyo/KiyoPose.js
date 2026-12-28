import { KIYO_BODY } from '../../data/kiyo/body.js';
import { KIYO_FEEL } from '../../data/kiyo/feel.js';
import { KIYO } from '../../data/kiyo/fight.js';
import { KiyoLoop } from './KiyoLoop.js';
import { KiyoShore } from './KiyoShore.js';

const TAU = Math.PI * 2;
const { step: STEP, girth, gone } = KIYO_BODY;
const { flat, settle: SETTLE } = KIYO_FEEL.coil;

export class KiyoPose {
  static between([from, to], share) {
    return from + (to - from) * share;
  }

  static ease(share) {
    return KiyoShore.ease(share);
  }

  static share({ from, at }, time) {
    return Math.max(0, Math.min(1, (time - from) / Math.max(0.01, at - from)));
  }

  static taper(share, thick = girth.tail) {
    return girth.tip + (thick - girth.tip) * Math.max(0, 1 - share ** 1.6) ** 0.85;
  }

  static flat(grip) {
    return grip ? 1 - flat * KiyoPose.ease(grip.share / SETTLE) : 1;
  }

  static tip(left, thick) {
    return girth.tip + (thick - girth.tip) * Math.min(1, left / KIYO_BODY.loop.tip) ** 0.62;
  }

  static inward({ inward, mark }, lake) {
    return inward ?? KiyoShore.inward(lake, mark);
  }

  static source(cue, lake) {
    const { shore, ring, curl, slap } = KIYO_BODY;
    const { mark, kind } = cue;
    const inward = KiyoPose.inward(cue, lake);
    const [turn, reach] = { ring: [-Math.PI / 2, KIYO.hold.ring[0] + ring.open], curl: [Math.PI / 2, curl.ring[1]], slap: [slap.aside, slap.root * shore.from] }[kind];
    const spot = KiyoShore.wet(lake, { x: mark.x + Math.cos(inward + turn) * reach, y: mark.y + Math.sin(inward + turn) * reach }, shore.source);
    const share = KiyoShore.land(lake, mark);
    return { x: mark.x + (spot.x - mark.x) * share, y: mark.y + (spot.y - mark.y) * share };
  }

  static ringRadius({ grip, ring, again, ...cue }, time) {
    const { pulse, settle } = KIYO_BODY.ring;
    if (!grip && again) return ring[1] + (ring[0] - ring[1]) * Math.sin(Math.PI * KiyoPose.share(cue, time) ** KIYO_BODY.ring.again) ** 2;
    if (!grip) return KiyoPose.between(ring, KiyoPose.share(cue, time) ** 1.8);
    const beat = pulse * Math.exp(-(time - (grip.squeezedAt ?? grip.at)) * settle);
    return KiyoPose.between(KIYO.hold.ring, KiyoPose.ease(grip.share)) - beat;
  }

  static ring(cue, time, lake, raise = 1) {
    const { stations, turns, pitch, least, loose, wave, rest, drop, close, open, flow } = KIYO_BODY.ring;
    const { mark, grip } = cue;
    const held = KiyoShore.land(lake, mark);
    const closed = grip || cue.again ? 1 : KiyoPose.ease(KiyoPose.share(cue, time) * close);
    const age = time - (cue.since ?? cue.from);
    const radius = KiyoPose.ringRadius(cue, time) + held * open * (1 - raise);
    const loop = new KiyoLoop({ lake, mark, inward: KiyoPose.inward(cue, lake), way: -1, radius, grows: pitch * turns, wound: turns * TAU, least, both: true, flat: KiyoPose.flat(grip) });
    return loop.stations(stations, 1 - held * (1 - KiyoShore.slide(raise))).map(({ x, y, at, left, along }) => {
      const swell = loose * (1 - closed) * Math.sin(at * wave + age * 2.4);
      return { x, y, along: along + age * flow, radius: KiyoPose.tip(left, girth.coil), z: loop.depth(at, rest + swell, drop), held };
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
    const { degrees } = KIYO.moves.tailSweep;
    const beyond = cue.reach ?? KIYO.moves.tailSweep.beyond;
    const half = (degrees * Math.PI) / 360;
    const early = beyond > KIYO.moves.tailSweep.beyond ? lag : 0;
    const lifted = KiyoPose.ease((time - cue.from) / lift);
    const drop = KiyoPose.ease((time - cue.at - 0.26) / settle);
    return Array.from({ length: stations }, (_, index) => {
      const share = index / (stations - 1);
      const swing = KiyoPose.swing(cue, time + early - lag * share);
      const angle = cue.angle + half * swing - bend * share * share * (1 - lifted * 0.3);
      const reach = (lake.radiusAt(angle) + beyond) * (near + (1 - near) * share) * (short + (1 - short) * lifted);
      const up = KiyoPose.ease((share - 0.05) / 0.4);
      return { x: lake.x + Math.cos(angle) * reach, y: lake.y + Math.sin(angle) * reach, along: index * STEP, radius: KiyoPose.taper(share, girth.trunk), z: root + (high * (0.6 + 0.4 * share) - root) * up * lifted - drop * 2.2 };
    });
  }

  static slap(cue, time, lake, raise = 1) {
    const { stations, root, aside, short, lift, past, bow, drop, rise, wriggle, root0, belly } = KIYO_BODY.slap;
    const { mark } = cue;
    const held = KiyoShore.land(lake, mark);
    const out = 1 - held * (1 - KiyoShore.slide(raise));
    const down = Math.max(0, Math.min(1, (time - cue.at + drop) / drop)) ** 2;
    const up = KiyoPose.ease((time - cue.from) / rise);
    const inward = KiyoPose.inward(cue, lake);
    const from = KiyoShore.root(lake, { x: mark.x + Math.cos(inward + aside) * root, y: mark.y + Math.sin(inward + aside) * root }, inward);
    const to = Math.atan2(mark.y - from.y, mark.x - from.x);
    const reach = Math.hypot(mark.x - from.x, mark.y - from.y) * (short + (past - short) * down) * out;
    const curl = bow * (1 - down) * out * Math.sin((time - cue.from) * wriggle + 0.6);
    return Array.from({ length: stations }, (_, index) => {
      const share = index / (stations - 1);
      const side = curl * share * share + belly * Math.sin(share * Math.PI) * (1 - down);
      const high = root0 + (-root0 + (lift * (1 - down) + 0.5 * down) * share) * KiyoPose.ease(share / 0.32) * up;
      return { x: from.x + Math.cos(to) * reach * share + Math.sin(to) * side, y: from.y + Math.sin(to) * reach * share - Math.cos(to) * side, along: index * STEP, radius: KiyoPose.taper(share, girth.whip), z: high, held };
    });
  }

  static curl(cue, time, lake, raise = 1) {
    const { stations, ring, turns, high, drop, inside, least } = KIYO_BODY.curl;
    const { mark, grip } = cue;
    const held = KiyoShore.land(lake, mark);
    const share = grip ? 1 : KiyoPose.ease(KiyoPose.share(cue, time));
    const beat = grip ? KIYO_BODY.ring.pulse * Math.exp(-(time - (grip.squeezedAt ?? grip.at)) * KIYO_BODY.ring.settle) : 0;
    const reach = KiyoPose.between(ring, share) - beat;
    const loop = new KiyoLoop({ lake, mark, inward: KiyoPose.inward(cue, lake), way: 1, radius: reach, grows: -inside * reach, wound: turns * TAU * (0.35 + 0.65 * share), least, flat: KiyoPose.flat(grip) });
    return loop.stations(stations, 1 - held * (1 - KiyoShore.slide(raise))).map(({ x, y, at, left, along }) => (
      { x, y, along, radius: KiyoPose.taper(1 - left / loop.length, girth.coil), z: loop.depth(at, high * (0.35 + 0.65 * loop.round(at)), drop), held }
    ));
  }
}
