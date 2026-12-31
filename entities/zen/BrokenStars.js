import { STYLE_ART } from '../../data/zenStyle.js';
import { StarArt } from '../../render/zen/StarArt.js';
import { StarShard } from './StarShard.js';
import { ZenSkill } from './ZenSkill.js';

export class BrokenStars extends ZenSkill {
  constructor(boss, settings) {
    super(boss, settings);
    this.stars = [];
    this.fallen = null;
    this.launched = [];
    this.born = 0;
  }

  get pending() {
    return this.stars.length > this.settings.keep;
  }

  scatter(world) {
    const { boss, settings } = this;
    const { rhythms, count } = settings;
    const rhythm = rhythms[Math.floor(Math.random() * rhythms.length)];
    this.born = boss.time;
    this.world = world;
    this.stars = rhythm.map((wait, index) => ({ seed: index + 1, fireAt: boss.time + wait, turn: boss.angle + ((index + 0.5) / count) * Math.PI * 2, aim: null }));
  }

  spot({ turn, aim, fireAt }) {
    const { boss, settings: { orbit, spin, gather, lock, pull } } = this;
    const age = boss.time - this.born;
    const reach = boss.radius + (orbit - boss.radius) * Math.min(1, age / gather);
    const angle = turn + age * spin;
    const back = aim === null ? 0 : pull * Math.min(1, 1 - (fireAt - boss.time) / lock);
    return { x: boss.x + Math.cos(angle) * reach - Math.cos(aim ?? 0) * back, y: boss.y + Math.sin(angle) * reach - Math.sin(aim ?? 0) * back };
  }

  aimFrom(spot) {
    const { boss, settings: { lead } } = this;
    const { x, y, vx = 0, vy = 0 } = boss.quarry(this.world);
    return Math.atan2(y + vy * lead - spot.y, x + vx * lead - spot.x);
  }

  lineOf(star) {
    return star.aim === null ? 0 : Math.min(this.settings.range, this.world.map.edgeDistance(this.spot(star), star.aim));
  }

  tick(world) {
    const { boss, settings } = this;
    if (this.stars.length === 0) return;
    this.world = world;
    for (const star of this.stars) if (star.aim === null && boss.time >= star.fireAt - settings.lock) star.aim = this.aimFrom(this.spot(star));
    this.stars.filter(({ fireAt }) => boss.time >= fireAt).forEach((star) => this.fire(star, world));
    this.stars = this.stars.filter(({ fireAt }) => boss.time < fireAt);
  }

  fire(star, world) {
    const { boss, settings: { speed, radius, range, share, voice } } = this;
    const { x, y } = this.spot(star);
    this.launched = [...this.launched.filter(({ at }) => boss.time - at < STYLE_ART.star.launch.time), { x, y, aim: star.aim, at: boss.time }];
    boss.startSquash(star.aim, STYLE_ART.star.kick);
    world.projectiles.push(new StarShard({ x, y, angle: star.aim, speed, radius, lifetime: range / speed, owner: boss, hits: 'player', color: boss.shotColor, attackType: 'normal', moveId: 'shots', share, seed: star.seed, voice }));
    world.sound('starShot', { at: { x, y } });
  }

  cancel() {
    if (this.stars.length === 0) return;
    this.fallen = { at: this.boss.time, spots: this.stars.map((star) => this.spot(star)) };
    this.stars = [];
    this.world?.sound('starsFall', { at: this.boss });
  }

  renderWindup(ctx) {
    StarArt.gather(ctx, this.boss, this.settings);
  }

  renderOver(ctx) {
    const { boss, stars, fallen, settings } = this;
    this.launched.forEach((launch) => StarArt.launch(ctx, launch, boss.time - launch.at));
    stars.forEach((star) => StarArt.waiting(ctx, this.spot(star), star, boss.time, settings, this.lineOf(star)));
    if (fallen) StarArt.shatter(ctx, fallen.spots, boss.time - fallen.at);
  }
}
