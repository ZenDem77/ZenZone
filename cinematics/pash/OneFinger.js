import { PASH_SCENES } from '../../data/pash/scenes.js';
import { Comfort } from '../../systems/Comfort.js';
import { Easing } from '../Easing.js';
import { BreathArt } from './BreathArt.js';
import { BreathScene } from './BreathScene.js';

const { finger: FINGER, hops: HOPS, camera: { oneFinger: CAMERA }, colors: COLORS, fist: FIST } = PASH_SCENES;
const TAU = Math.PI * 2;

export class OneFinger extends BreathScene {
  get reach() {
    return this.boss.radius * FINGER.reach + FINGER.past + this.player.radius;
  }

  endSpot() {
    const room = this.state.map.edgeDistance(this.boss, this.way, this.player.radius) - FINGER.margin;
    return this.along(Math.min(this.reach + FINGER.throw, Math.max(this.reach, room)));
  }

  timeline() {
    const { still, tap, hit, skip, end } = this.beats;
    const { at, gains, pitches } = HOPS;
    return [
      { at: still - 0.06, run: () => this.hush(0, 0.05) },
      { at: tap - 0.03, run: () => this.hush(1, 0.02) },
      { at: tap, run: () => {
        this.sound('pashTap', { at: this.boss });
        this.ring(this.along(this.reach), { size: 0.4 });
      } },
      { at: hit, run: () => {
        this.sound('pashWorldFist');
        this.hit();
        this.ring(this.along(this.reach), { size: 2.4 });
      } },
      ...at.map((share, index) => ({ at: skip + (end - skip) * share, run: () => {
        this.sound('pashSkip', { at: this.player, gain: gains[index], pitch: pitches[index] });
        this.ring(this.throwAt(share), { size: 0.55 + gains[index] * 0.6, skip: true });
        this.state.camera.shake(PASH_SCENES.shake.skip);
      } })),
    ];
  }

  throwAt(share) {
    const { end } = this.spots;
    const start = this.along(this.reach);
    const gone = 1 - (1 - Math.min(1, share / HOPS.slide)) ** 1.7;
    return { x: start.x + (end.x - start.x) * gone, y: start.y + (end.y - start.y) * gone };
  }

  static hopAt(share) {
    const { at, high } = HOPS;
    const index = at.findIndex((entry) => share < entry);
    if (index < 0) return 0;
    const from = index ? at[index - 1] : 0;
    const run = (share - from) / (at[index] - from);
    return 4 * run * (1 - run) * high[index];
  }

  act() {
    const { time, beats, boss, player, body, way, spots: { start } } = this;
    const { still, touch, tap, hit, skip, end } = beats;
    boss.angle = way;
    player.aimAngle = way + PASH_SCENES.carry;
    if (time < still) this.pose(boss.figure, 'draw');
    else if (time < touch) this.pose(boss.figure, 'still');
    else if (time < tap) this.pose(boss.figure, 'finger');
    else if (time < skip) this.pose(boss.figure, 'tap', { quick: true });
    else this.pose(boss.figure, 'done');
    boss.expression.id = time < still ? 'inhaling' : time < touch ? 'calm' : 'gentle';
    if (time < still) {
      this.drag(start, Easing.inOut(this.share(0, still)));
      return;
    }
    if (time < skip) {
      const push = time < hit ? this.share(tap, hit) * 3 : 3 + 13 * Easing.out(this.share(hit, skip));
      Object.assign(player, this.along(this.reach + push));
      Object.assign(body, { lift: 0, spin: time < hit ? 0 : 0.22 * this.lean, scale: time < hit ? 1 : 1.06 });
      return;
    }
    const share = this.share(skip, end);
    Object.assign(player, this.throwAt(share));
    Object.assign(body, { lift: OneFinger.hopAt(share), spin: this.lean * (0.22 + (TAU * HOPS.turns - 0.22) * (1 - (1 - Math.min(1, share / HOPS.slide)) ** 2)), scale: 1 });
  }

  get lean() {
    return Math.cos(this.way) < 0 ? -1 : 1;
  }

  drag({ x, y }, share) {
    const { boss, player, body, way, reach, time } = this;
    const from = Math.atan2(y - boss.y, x - boss.x);
    const turn = Math.atan2(Math.sin(way - from), Math.cos(way - from));
    const far = Math.hypot(x - boss.x, y - boss.y);
    const angle = from + turn * share;
    const distance = far + (reach - far) * share;
    Object.assign(player, { x: boss.x + Math.cos(angle) * distance, y: boss.y + Math.sin(angle) * distance });
    const pull = Math.sin(share * Math.PI);
    Object.assign(body, { lift: 0, scale: 1, spin: -this.lean * pull * (0.2 + 0.04 * Math.sin(time * 40)) });
    const last = this.rings.at(-1);
    if (pull > 0.35 && (!last || time - last.at > 0.13)) this.ring({ x: player.x, y: player.y + player.radius * 0.7 }, { size: 0.35 });
  }

  cameraKeys() {
    const { beats, from, rest, boss } = this;
    const { still, touch, tap, hit, skip, end } = beats;
    const chest = this.along(this.reach);
    const middle = { x: (boss.x + chest.x) / 2, y: (boss.y + chest.y) / 2 };
    const thrown = this.throwAt(0.35);
    return [
      { at: 0, spot: from },
      { at: still, spot: this.near(middle, CAMERA.still) },
      { at: touch, spot: this.near(middle, CAMERA.touch), ease: Easing.out },
      { at: tap, spot: this.near({ x: (middle.x + chest.x) / 2, y: (middle.y + chest.y) / 2 }, CAMERA.tap) },
      { at: hit, spot: this.near({ x: (middle.x + chest.x) / 2, y: (middle.y + chest.y) / 2 }, CAMERA.tap) },
      { at: skip, spot: this.near({ x: (chest.x + thrown.x) / 2, y: (chest.y + thrown.y) / 2 }, CAMERA.burst), ease: Easing.out },
      { at: end, spot: rest },
    ];
  }

  get flash() {
    const { hit, skip } = this.beats;
    if (this.time < hit) return 0;
    return 1 - Easing.inOut(this.share(skip - 0.04, skip + 0.16));
  }

  get glare() {
    return Comfort.flash(this.flash);
  }

  get silence() {
    const { still, touch, hit } = this.beats;
    return this.time < hit ? Easing.inOut(this.share(still, touch)) : 0;
  }

  renderUnder(ctx) {
    this.mirrorBoss(ctx);
    this.mirrorPlayer(ctx);
    this.renderRings(ctx);
  }

  renderOver(ctx) {
    const { time, beats, boss, way } = this;
    const { still, touch, tap, skip } = beats;
    this.shade(ctx, COLORS.deep, this.silence * PASH_SCENES.hush);
    BreathArt.streaks(ctx, boss, Math.min(time, still), Easing.clamp01(time / 0.25) * (1 - this.share(still, touch)));
    this.renderFist(ctx);
    this.drawBoss(ctx);
    BreathArt.finger(ctx, boss, way, Easing.out(this.share(touch, touch + (tap - touch) * 0.5)) * (1 - this.share(skip, skip + 0.15)));
    this.drawPlayer(ctx);
  }

  renderFist(ctx) {
    const { time, beats: { hit, skip }, way, player, flash } = this;
    if (time < hit) return;
    const { ground, mark } = BreathArt.tone;
    const age = time - hit;
    const chest = this.along(this.reach);
    this.shade(ctx, ground, flash);
    BreathArt.lines(ctx, chest, mark, flash * 0.9, 1 + age);
    const grow = Easing.outBack(Easing.clamp01(age / FIST.open), 1.4);
    const away = this.share(skip, skip + 0.55);
    const radius = FIST.room * (0.25 + 0.75 * grow) * (1 - away * 0.25);
    const ahead = player.radius + radius * 0.35 + FIST.away * Easing.in(away);
    BreathArt.fist(ctx, { x: chest.x + Math.cos(way) * ahead, y: chest.y + Math.sin(way) * ahead }, radius, way, { opacity: 1 - away, age, trail: 0.5 + away * 1.4 });
  }
}
