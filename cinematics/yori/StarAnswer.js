import { CONFIG } from '../../data/config.js';
import { YORI_VIEW } from '../../data/yori/fight.js';
import { YORI_STAR } from '../../data/yori/ultimate.js';
import { StarRemains } from '../../effects/yori/StarRemains.js';
import { StarArt } from '../../render/bosses/StarArt.js';
import { Comfort } from '../../systems/Comfort.js';
import { Easing } from '../Easing.js';
import { StarScene } from './StarScene.js';

const { camera: CAMERA, night: NIGHT, rest: REST } = YORI_STAR;

export class StarAnswer extends StarScene {
  get kind() {
    return 'answer';
  }

  get settings() {
    return YORI_STAR.answer;
  }

  prepare() {
    const { boss } = this;
    this.star = boss.star;
    this.held = { x: this.star.x, y: this.star.y, radius: this.star.radius, turn: this.star.turn };
    this.way = { x: Math.cos(this.star.angle), y: Math.sin(this.star.angle) };
    this.player.aimAngle = this.star.angle + Math.PI;
    this.sparkAt = 0;
  }

  timeline() {
    const { beats, boss } = this;
    return [
      { at: beats.hold, run: () => this.sound('yoriStarPush', { at: this.player }) },
      { at: beats.struck, run: () => this.strike() },
      { at: beats.struck + 0.1, run: () => this.sound('yoriGasp', { at: boss }) },
    ];
  }

  strike() {
    const { state, boss, star, clock } = this;
    const { time } = boss;
    const { x, y } = boss;
    this.broken = true;
    boss.time = this.hitAt;
    boss.figure.staged = null;
    this.remains = new StarRemains({ x, y, map: state.map, radius: star.radius }, () => boss.collapsed);
    state.effects.add(this.remains);
    state.effects.sparks(x, y, boss.kit.colors.glow, REST.sparks);
    state.effects.ring(x, y, boss.kit.colors.glow, REST.ring);
    boss.struckByStar(clock, state);
    if (!boss.alive) {
      this.finish();
      return;
    }
    boss.time = time;
  }

  act(dt) {
    const { beats, boss, star, held, way, time, state } = this;
    if (this.broken) return;
    this.pose('rest', { stiff: 60 });
    if (time < beats.hold) {
      const shake = Math.sin(time * 130) * 2.4;
      Object.assign(star, { x: held.x + way.x * shake, y: held.y + way.y * shake, turn: held.turn + Math.sin(time * 90) * 0.004, blur: 0, edge: CONFIG.theme.telegraph.gold });
      if (time >= this.sparkAt) {
        this.sparkAt = time + 0.06;
        const touch = { x: held.x + way.x * held.radius, y: held.y + way.y * held.radius };
        state.effects.sparks(touch.x, touch.y, CONFIG.theme.telegraph.gold, { count: 5, duration: 0.3, speed: 460, size: 7 });
      }
      return;
    }
    const pushed = Easing.out(this.share(beats.hold, beats.push)) * YORI_STAR.answer.slide;
    const sent = this.share(beats.push, beats.struck) ** 1.5;
    const from = { x: held.x - way.x * pushed, y: held.y - way.y * pushed };
    star.turn -= dt * YORI_STAR.spin.flying * (0.35 + sent);
    Object.assign(star, {
      x: from.x + (boss.x - from.x) * sent,
      y: from.y + (boss.y - from.y) * sent,
      radius: held.radius + (YORI_STAR.answer.shrink - held.radius) * sent,
      blur: -Math.min(1, 0.3 + sent * 2),
      edge: YORI_VIEW.edge,
    });
  }

  cameraKeys() {
    const { beats, from, held, player, boss } = this;
    const both = { x: (held.x + player.x * 2) / 3, y: (held.y + player.y * 2) / 3 };
    return [
      { at: 0, spot: from },
      { at: beats.hold, spot: { ...both, zoom: CAMERA.hold }, ease: Easing.out },
      { at: beats.push, spot: { ...both, zoom: CAMERA.hold } },
      { at: beats.struck, spot: { x: boss.x, y: boss.y + 60, zoom: CAMERA.struck } },
      { at: beats.struck + 0.4, spot: { x: boss.x, y: boss.y + 30, zoom: CAMERA.kneel }, ease: Easing.out },
      { at: beats.end, spot: this.homeView },
    ];
  }

  renderUnder(ctx) {
    const { beats } = this;
    this.shade(ctx, NIGHT.color, NIGHT.gather * Easing.out(this.share(0, 0.12)) * (1 - this.share(beats.push, beats.struck)));
  }

  renderOver(ctx) {
    const { beats, star, time } = this;
    this.drawBoss(ctx);
    if (!this.broken) StarArt.draw(ctx, star);
    this.drawPlayer(ctx);
    if (time >= beats.struck) this.shade(ctx, '#fff6ec', Comfort.flash(0.7) * (1 - this.share(beats.struck, beats.struck + 0.16)));
  }
}
