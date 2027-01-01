import { CONFIG } from '../../data/config.js';
import { YORI } from '../../data/yori/fight.js';
import { YORI_STAR } from '../../data/yori/ultimate.js';
import { GiantStar } from '../../entities/yori/GiantStar.js';
import { GlowDisc } from '../../effects/GlowDisc.js';
import { StarArt } from '../../render/bosses/StarArt.js';
import { StarSand } from '../../render/arena/StarSand.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { Easing } from '../Easing.js';
import { StarScene } from './StarScene.js';

const TAU = Math.PI * 2;
const { size: SIZE, height: HEIGHT, squash: SQUASH, spin: SPIN, camera: CAMERA, lock: LOCK, light: LIGHT, shadow: SHADOW, night: NIGHT } = YORI_STAR;
const mix = (from, to, share) => from + (to - from) * share;

export class StarGather extends StarScene {
  get kind() {
    return 'gather';
  }

  get settings() {
    return YORI_STAR.gather;
  }

  prepare() {
    const { boss, player } = this;
    this.start = { x: boss.x, y: boss.y };
    this.spot = this.chooseSpot();
    this.sand = new StarSand();
    this.star = new GiantStar(boss);
    this.star.goal = player;
    this.turn = -Math.PI / 2;
  }

  chooseSpot() {
    const { player, state: { map } } = this;
    const { away, least, step } = YORI_STAR.gather.spot;
    const spots = Array.from({ length: Math.ceil(TAU / step) }, (_, index) => {
      const angle = -Math.PI / 2 + Math.ceil(index / 2) * step * (index % 2 ? 1 : -1);
      return { x: map.center.x + Math.cos(angle) * away, y: map.center.y + Math.sin(angle) * away };
    });
    const far = ({ x, y }) => Math.hypot(x - player.x, y - player.y);
    return spots.find((spot) => far(spot) >= least) ?? spots.reduce((best, spot) => (far(spot) > far(best) ? spot : best));
  }

  timeline() {
    const { beats, boss, state } = this;
    const side = (way) => ({ x: this.player.x + way * 260, y: this.player.y });
    return [
      { at: 0, run: () => {
        this.sound('yoriStarHush');
        this.sound('yoriStarLeap', { at: boss });
      } },
      { at: beats.call, run: () => {
        boss.star = this.star;
        this.sound('yoriStarCall', { at: boss });
      } },
      ...beats.locks.map((at, index) => ({ at, run: () => {
        const { x, y } = this.tip(index);
        this.sound('yoriStarLock', { at: boss, pitch: 1 + index * 0.16 });
        state.effects.sparks(x, y, CONFIG.theme.telegraph.gold, LOCK.sparks);
        state.camera.shake(CAMERA.push);
      } })),
      { at: beats.turn, run: () => this.sound('yoriStarTurn', { at: boss }) },
      { at: beats.grow, run: () => this.sound('yoriStarGrow') },
      ...YORI_STAR.sweeps.map(([at, way, gain]) => ({ at, run: () => this.sound('yoriStarSweep', { at: side(way), gain, pitch: 1.12 - gain * 0.2 }) })),
      { at: beats.draw, run: () => this.hush(0, beats.still - beats.draw) },
      { at: beats.still + 0.02, run: () => {
        this.hush(1, 0.01);
        if (!boss.starsDone) this.sound('yoriMaskCrack');
        Object.assign(boss, { cracked: true, maskSeen: 'cracked' });
      } },
      { at: beats.throw, run: () => {
        this.sound('yoriStarThrow');
        state.camera.kick({ x: Math.cos(boss.angle), y: Math.sin(boss.angle) }, CAMERA.kick);
      } },
    ];
  }

  get locked() {
    return this.beats.locks.filter((at) => this.time >= at).length;
  }

  tip(index) {
    const { star: { x, y, radius, squash }, turn } = this;
    const angle = turn + (index / 4) * TAU;
    return { x: x + Math.cos(angle) * radius, y: y + Math.sin(angle) * radius * squash };
  }

  get growth() {
    const { grow, full } = this.beats;
    const share = this.share(grow, full);
    return share ** 1.15 * (2 - share ** 1.15) * (1 - 0.12 * Math.sin(share * Math.PI));
  }

  act(dt) {
    const { boss, player, beats, star } = this;
    const gone = Easing.inOut(this.share(0, beats.leap));
    Object.assign(boss, { x: mix(this.start.x, this.spot.x, gone), y: mix(this.start.y, this.spot.y, gone) });
    boss.faceToward(player);
    this.lift = Math.sin(gone * Math.PI) * YORI_STAR.gather.hop;
    if (this.time < beats.call) this.pose('rest');
    else if (this.time < beats.throw) this.pose('star');
    else this.pose('star', { blow: true });
    this.spin(dt);
    this.shape(star);
  }

  spin(dt) {
    const { beats, time } = this;
    const { slow, grow, full, flying } = SPIN;
    if (time < beats.locks[0]) return;
    let speed = slow * 0.35;
    if (time >= beats.turn) speed = mix(slow, grow, Easing.inOut(this.share(beats.turn, beats.pass)));
    if (time >= beats.pass) speed = mix(grow, full, this.share(beats.pass, beats.full));
    if (time >= beats.draw) speed = mix(full, 0.4, this.share(beats.draw, beats.still));
    if (time >= beats.still) speed = 0;
    if (time >= beats.throw) speed = flying;
    this.speed = speed;
    this.turn += speed * dt;
  }

  shape(star) {
    const { beats, boss, time, growth } = this;
    const drawn = Easing.inOut(this.share(beats.draw, beats.still));
    const thrown = this.share(beats.throw, beats.end) ** 2;
    const grown = SIZE.first * (SIZE.full / SIZE.first) ** growth;
    const ease = (grown - SIZE.first) / (SIZE.full - SIZE.first);
    const radius = mix(grown, SIZE.drawn, drawn);
    const high = mix(mix(HEIGHT.first, HEIGHT.full, ease), HEIGHT.drawn, drawn);
    const flat = { x: boss.x - Math.cos(boss.angle) * SIZE.flying, y: boss.y - Math.sin(boss.angle) * SIZE.flying };
    const held = { x: boss.x, y: boss.y - high - this.lift };
    Object.assign(star, {
      x: mix(held.x, flat.x, thrown),
      y: mix(held.y, flat.y, thrown),
      radius: mix(radius, SIZE.flying, thrown),
      squash: mix(mix(mix(SQUASH.first, SQUASH.full, ease), SQUASH.drawn, drawn), 1, thrown),
      turn: this.turn,
      long: 1,
      wide: mix(0.62, 1, Easing.inOut(this.share(beats.grow + 0.35, beats.pass + 0.3))),
      curl: mix(0.35, 1, Easing.inOut(this.share(beats.pass, beats.full))),
      heat: this.share(beats.turn, beats.grow),
      blur: time < beats.turn ? 0 : Math.min(1, (this.speed ?? 0) / 5.5),
      thick: YORI_STAR.blade.thick * (1 - thrown),
      edge: thrown > 0 ? CONFIG.theme.telegraph.gold : undefined,
      high,
    });
  }

  get wideView() {
    const { spot, player, state: { camera } } = this;
    const { above, below, sides } = CAMERA;
    const top = spot.y - HEIGHT.full - SIZE.full * SQUASH.full - above;
    const bottom = Math.max(player.y, spot.y) + below;
    const left = Math.min(spot.x - SIZE.full, player.x) - sides;
    const right = Math.max(spot.x + SIZE.full, player.x) + sides;
    return { x: (left + right) / 2, y: (top + bottom) / 2, zoom: Math.min(camera.viewHeight / (bottom - top), camera.viewWidth / (right - left)) };
  }

  cameraKeys() {
    const { beats, from, spot, state: { camera: { restZoom } } } = this;
    const near = (zoom, up) => ({ x: spot.x, y: spot.y - up, zoom: Math.max(zoom, restZoom * zoom * 0.9) });
    const wide = this.wideView;
    return [
      { at: 0, spot: from },
      { at: beats.call + 0.1, spot: near(CAMERA.close, 40) },
      { at: beats.turn, spot: near(CAMERA.closest, 75) },
      { at: beats.grow, spot: near(CAMERA.closest, 80) },
      { at: beats.full, spot: wide, ease: (share) => share ** 1.7 * (1 + 0.7 * (1 - share)) },
      { at: beats.end, spot: wide },
    ];
  }

  conclude() {
    const { boss, clock, state, shown } = this;
    if (boss.script?.name !== 'star' || !state.player.alive) return;
    state.openLens(shown);
    boss.throwStar(clock, state, this.turn);
  }

  renderUnder(ctx) {
    const { beats, star, boss, time, growth } = this;
    const { center } = this.state.map;
    const dark = this.share(beats.call, beats.locks[3]) * NIGHT.gather;
    this.shade(ctx, NIGHT.color, mix(dark, NIGHT.full, this.share(beats.grow, beats.pass)) * (1 - this.share(beats.throw, beats.end) * 0.6));
    this.sand.pull(ctx, boss, time, this.share(beats.call, beats.call + 0.4) * (1 - this.share(beats.grow, beats.pass)));
    if (time < beats.grow) {
      this.glow(ctx, boss.x, boss.y + 30, 190, 0.34 * this.share(beats.locks[0], beats.turn));
      return;
    }
    this.sand.gust(ctx, boss, time - beats.grow, 1 - this.share(beats.draw, beats.still));
    ctx.save();
    ctx.beginPath();
    ctx.rect(center.x - 4000, center.y - 760, 8000, 6000);
    ctx.clip();
    const { x, radius, squash, turn, wide, curl } = star;
    StarArt.silhouette(ctx, { x, y: boss.y + radius * SHADOW.ahead, radius, squash, turn, wide, curl, color: SHADOW.color, opacity: SHADOW.opacity * Math.min(1, growth * 3) * (1 - this.share(beats.throw, beats.end)) });
    ctx.restore();
    this.glow(ctx, boss.x, boss.y, 240 + 320 * growth, 0.3);
  }

  renderLetters(ctx) {
    super.renderLetters(ctx);
    const { beats, state } = this;
    const { size, line, bottom, color } = YORI_STAR.name;
    const shown = this.share(beats.leap, beats.call + 0.3) * (1 - this.share(beats.locks[3], beats.turn + 0.1));
    if (shown <= 0) return;
    const { width, height } = CONFIG.canvas;
    ctx.save();
    ctx.globalAlpha = shown;
    ctx.font = `bold italic ${size}px ${CONFIG.theme.font}`;
    Object.assign(ctx, { textAlign: 'center', textBaseline: 'middle', lineJoin: 'round', strokeStyle: CONFIG.theme.telegraphOutline.color, lineWidth: line, fillStyle: color });
    const text = TutorialText.pick(YORI.moves.star.name, state.simple);
    ctx.strokeText(text, width / 2, height - bottom);
    ctx.fillText(text, width / 2, height - bottom);
    ctx.restore();
  }

  glow(ctx, x, y, size, opacity) {
    GlowDisc.render(ctx, x, y, size, LIGHT.behind, opacity);
  }

  renderOver(ctx) {
    const { beats, star, time } = this;
    if (time >= beats.grow) {
      ctx.save();
      ctx.translate(star.x, star.y);
      ctx.scale(1, Math.min(1, star.squash * 1.5));
      this.glow(ctx, 0, 0, star.radius * 1.3, LIGHT.opacity * this.share(beats.grow, beats.pass));
      ctx.restore();
    }
    this.drawPlayer(ctx);
    this.drawBoss(ctx);
    if (time < beats.call) return;
    if (time < beats.turn) this.renderGathering(ctx);
    else StarArt.draw(ctx, star);
  }

  renderGathering(ctx) {
    const { beats, star, boss, time, locked } = this;
    const { x, y, radius, squash, turn } = star;
    const ready = this.share(beats.call, beats.locks[0]);
    GlowDisc.render(ctx, x, y, radius * (0.5 + ready * 0.9), LIGHT.behind, 0.5 * ready);
    const settle = (index) => Easing.clamp01((time - beats.locks[index]) / LOCK.time);
    beats.locks.forEach((at, index) => {
      if (index < locked && settle(index) >= 1) return;
      const out = Easing.out(Easing.clamp01((time - beats.call - index * 0.06) / 0.4));
      const slot = turn + (index / 4) * TAU;
      const orbit = slot - (at - time) * (3.2 + index * 0.5);
      const reach = SIZE.orbit * mix(LOCK.from, 0.45, settle(index) ** 2);
      const circling = { x: x + Math.cos(orbit) * reach, y: y + Math.sin(orbit) * reach * squash * 1.3 };
      const back = { x: boss.x + (index < 2 ? -1 : 1) * boss.radius, y: boss.y - boss.radius };
      const own = index < locked ? slot : orbit + Math.PI / 2 + time * 3;
      StarArt.single(ctx, { x: mix(back.x, circling.x, out), y: mix(back.y, circling.y, out), size: radius * 0.84, turn: own, heat: 0.2 + 0.5 * settle(index) });
    });
    if (locked === 0) return;
    const fixed = beats.locks.filter((_, index) => index < locked && settle(index) >= 1).length;
    StarArt.draw(ctx, { ...star, count: fixed, blur: 0, heat: 0.3 * (locked / 4) });
  }
}
