import { DeepScene } from '../cinematics/kiyo/DeepScene.js';
import { DeepSet } from '../cinematics/kiyo/DeepSet.js';
import { ENEMY_TIERS } from '../data/enemies.js';
import { KIYO_BODY } from '../data/kiyo/body.js';
import { LAKE_DRESSING } from '../data/kiyo/dressing.js';
import { KIYO_FEEL } from '../data/kiyo/feel.js';
import { KIYO, KIYO_TIER } from '../data/kiyo/fight.js';
import { KIYO_LAKE } from '../data/kiyo/lake.js';
import { Kiyo } from '../entities/kiyo/Kiyo.js';
import { KiyoGlimpse } from '../entities/kiyo/KiyoGlimpse.js';
import { KiyoLure } from '../entities/kiyo/KiyoLure.js';
import { KiyoParting } from '../entities/kiyo/KiyoParting.js';
import { KiyoShore } from '../entities/kiyo/KiyoShore.js';
import { KiyoWatcher } from '../entities/kiyo/KiyoWatcher.js';
import { KiyoHeadArt } from '../render/kiyo/KiyoHeadArt.js';
import { KiyoSigns } from '../render/kiyo/KiyoSigns.js';
import { KiyoSkin } from '../render/kiyo/KiyoSkin.js';
import { KiyoWater } from '../render/kiyo/KiyoWater.js';
import { LakeArt } from '../render/kiyo/LakeArt.js';
import { LakeLens } from '../render/kiyo/LakeLens.js';
import { ShedSkin } from '../render/kiyo/ShedSkin.js';
import { PictureShelf } from '../render/PictureShelf.js';
import { KiyoLog } from '../world/KiyoLog.js';
import { LakeFear } from './LakeFear.js';
import { LakeOmens } from './LakeOmens.js';
import { LakeStorm } from './LakeStorm.js';
import { StatSystem } from './StatSystem.js';

const TAU = Math.PI * 2;
const PLACES = 24;

export class KiyoSystem {
  constructor(lake, map) {
    this.lake = lake;
    this.head = null;
    this.map = map;
    this.log = new KiyoLog();
    this.fear = new LakeFear(this);
    this.lens = new LakeLens();
    this.storm = new LakeStorm(this);
    this.omens = new LakeOmens(this);
    this.shelf = new PictureShelf();
    this.parting = false;
    this.steps = { x: 0, y: 0, time: 0 };
    this.deep = new DeepSet();
    this.clear();
  }

  static between([least, most]) {
    return least + Math.random() * (most - least);
  }

  reset(world) {
    this.log = world.game.run.kiyo;
    this.clear(world);
    this.parting = false;
    [this.lens, this.storm, this.omens].forEach((part) => part.reset());
  }

  clear(world = null) {
    this.leave(world);
    this.deep.free();
    this.away = 0;
    this.sunk = null;
    this.dark = 0;
    this.darkens = false;
    this.soaked = 0;
    this.lure = null;
    this.stage = 'calm';
    this.hush = 0;
    this.glimpse = null;
    this.glimpsesShown = 0;
    this.glimpseIn = KiyoSystem.between(KIYO_LAKE.glimpses.every);
    this.quietFor = 0;
    this.sight = null;
    this.circling = 0;
    this.circleFrom = 0;
  }

  get awake() {
    return this.stage === 'awake';
  }

  get resting() {
    return this.log.rest > 0;
  }

  get fishDown() {
    return this.stage !== 'calm' || this.quietFor > 0 || this.sight !== null;
  }

  inView({ left, right, top, bottom }) {
    const { lake } = this;
    const nearest = { x: Math.min(right, Math.max(left, lake.x)), y: Math.min(bottom, Math.max(top, lake.y)) };
    return lake.contains(nearest, -KIYO_LAKE.sightDepth);
  }

  waitsToBeSeen(world) {
    return !this.log.seen && !world.veil && !world.isFighting() && this.inView(world.camera.visibleBounds()) && !world.spots.momentOnScreen;
  }

  nearestShore(point) {
    const { lake, map } = this;
    const { beyond, radius, steps } = KIYO_LAKE.landing;
    const spots = Array.from({ length: steps }, (_, index) => {
      const angle = (index / steps) * TAU;
      const reach = lake.radiusAt(angle) + beyond;
      return { x: lake.x + Math.cos(angle) * reach, y: lake.y + Math.sin(angle) * reach, radius };
    });
    const dry = spots.filter((spot) => {
      const moved = { ...spot };
      map.resolveCircle(moved);
      return Math.hypot(moved.x - spot.x, moved.y - spot.y) < 0.01 && !map.ponds.some((pond) => pond.contains(spot, radius));
    });
    const away = (spot) => Math.hypot(spot.x - point.x, spot.y - point.y);
    const { x, y } = (dry.length ? dry : spots).reduce((best, spot) => (away(spot) < away(best) ? spot : best));
    return { x, y };
  }

  update(dt, world) {
    const { log } = this;
    if (log.owed) this.pay(world);
    if (log.rest > 0) log.rest = Math.max(0, log.rest - dt);
    if (this.head) this.guard(dt, world);
    else if (this.lure) this.lure.update(dt, this, world);
    else this.soak(dt, world);
  }

  feed(world) {
    this.stage = 'hush';
    this.lure = new KiyoLure(this, world);
  }

  soak(dt, world) {
    const { attack, circle } = KIYO_LAKE.wake;
    const waits = !this.log.seen || this.resting || world.campfire?.sitting;
    if (waits || !this.lake.contains(world.player)) {
      this.soaked = 0;
      this.stage = 'calm';
      return;
    }
    const before = this.stage;
    this.soaked += dt;
    this.stage = this.soaked >= circle ? 'circle' : 'hush';
    if (this.stage === 'circle' && before !== 'circle') {
      this.circleFrom = Math.atan2(this.lake.y - world.player.y, this.lake.x - world.player.x);
      world.sound('kiyoCircle', { at: world.player });
    }
    if (this.soaked >= attack - 1e-6) this.wake(world);
  }

  wake(world) {
    if (this.awake) return;
    const { run } = world.game;
    const { player } = world;
    const tier = StatSystem.enemyTier('kiyo', KIYO_TIER, KIYO_LAKE.level, run.difficulty);
    const angle = Math.atan2(this.lake.y - player.y, this.lake.x - player.x);
    const { distance } = KIYO.rising;
    const { deep } = this;
    this.deep = new DeepSet();
    this.clear(world);
    this.deep = deep;
    this.stage = 'awake';
    this.head = new Kiyo(tier, this, this.clamp({ x: player.x + Math.cos(angle) * distance, y: player.y + Math.sin(angle) * distance }, 0));
    this.head.angle = angle + Math.PI;
    world.enemies.push(this.head.body, this.head);
    player.meetBoss();
    world.sound('kiyoWake', { at: this.head });
    world.water.splash('blast', this.head, world);
    world.camera.shake(KIYO.dive.shake);
  }

  leave(world) {
    const { head } = this;
    if (!head) return;
    head.letGo(world?.game.clock ?? head.time);
    this.head = null;
    if (world?.player.beasts?.marked?.swims) world.player.beasts.mark(null);
    if (world) world.enemies = world.enemies.filter((enemy) => !enemy.swims);
  }

  guard(dt, world) {
    if (this.head.spent) {
      if (world.player.alive && !world.dying) this.win(world);
      return;
    }
    const near = this.reaches(world.player);
    if (this.stage === 'leaving') {
      this.seeOff(near, world);
      return;
    }
    this.away = near ? 0 : this.away + dt;
    if (this.away < KIYO_LAKE.away - 1e-6 || this.head.collapsed || this.head.held) return;
    this.stage = 'leaving';
    this.head.withdraw(world);
  }

  seeOff(near, world) {
    const { head } = this;
    if (near && !head.under) {
      this.stage = 'awake';
      this.away = 0;
      head.turnBack(world);
    } else if (head.retreat.done) this.clear(world);
  }

  sink(world) {
    const { head } = this;
    const { lines } = head.body;
    world.sound('kiyoSink', { at: head });
    this.clear(world);
    this.sunk = { lines, skull: head.skull, left: KIYO_LAKE.sinking };
  }

  win(world) {
    const { log, deep } = this;
    const { player, game } = world;
    const full = !log.beaten;
    this.deep = new DeepSet();
    this.clear(world);
    Object.assign(log, { beaten: true, owed: true, rest: KIYO_LAKE.rest });
    player.poison.clear();
    Object.assign(player, this.nearestShore(player));
    player.resetMotion();
    world.playScene(new DeepScene(world, this, { full, set: deep }));
    game.saveRun();
  }

  pay(world) {
    const { player, drops, spawner, game } = world;
    const { share, pieces } = KIYO.reward;
    const spot = this.reaches(player) ? this.nearestShore(player) : player;
    this.log.owed = false;
    this.parting = true;
    drops.scatter(spawner.expFor(ENEMY_TIERS.legend, KIYO_LAKE.level) * share, spot, game.run.difficulty, pieces);
    drops.rollOne('kiyo', spot, game.run);
    world.awardTitle('letGo');
    game.saveRun();
  }

  poison(world) {
    world.player.poison.add(world.game.clock);
    world.sound('poisonDose', { at: world.player });
  }

  darken() {
    this.darkens = true;
  }

  ashore({ x, y }) {
    return KiyoShore.ashore(this.lake, { x, y });
  }

  reaches(point) {
    return this.lake.contains(point, KIYO_LAKE.shore);
  }

  clamp({ x, y }, beyond = KIYO_LAKE.shore) {
    const { lake } = this;
    if (lake.contains({ x, y }, beyond)) return { x, y };
    const angle = Math.atan2(y - lake.y, x - lake.x);
    const reach = lake.radiusAt(angle) + beyond - 1;
    return { x: lake.x + Math.cos(angle) * reach, y: lake.y + Math.sin(angle) * reach };
  }

  calm() {
    this.soaked = 0;
    this.stage = 'calm';
  }

  updateRealtime(realDt, world) {
    const quiet = this.stage === 'hush' || this.stage === 'circle' ? 1 : 0;
    this.hush += Math.sign(quiet - this.hush) * Math.min(Math.abs(quiet - this.hush), realDt / KIYO_LAKE.hushTime);
    this.dark = Math.max(0, Math.min(1, this.dark + (this.darkens ? realDt : -realDt) / KIYO_LAKE.dark.time));
    if (this.sunk && (this.sunk.left -= realDt) <= 0) this.sunk = null;
    this.circling = Math.max(0, Math.min(1, this.circling + (this.stage === 'circle' ? realDt * 2 : -realDt * 2)));
    if (this.head || this.stage === 'circle') this.deep.tend(world.game);
    else if (this.deep.picture) this.deep.free();
    this.omens.update(realDt, world);
    this.storm.update(realDt, world);
    this.lens.update(realDt, world, this.head?.grip ?? null);
    if (!world.cinematic) this.updateGlimpses(realDt, world);
  }

  get freshSkin() {
    return this.log.beaten;
  }

  dread({ x, y }) {
    const { near, keep, beside, lift, ease, shake } = KIYO_FEEL.snow;
    const { lake } = this;
    const beyond = this.ashore({ x, y });
    if (beyond > near) return null;
    const angle = Math.atan2(y - lake.y, x - lake.x);
    const reach = lake.radiusAt(angle) + Math.max(keep, beyond + beside);
    const pose = { x: lake.x + Math.cos(angle) * reach, y: lake.y + Math.sin(angle) * reach - lift * Math.max(0, -Math.sin(angle)), look: { x: lake.x, y: lake.y }, ease, shake };
    return { close: this.awake || beyond < 0, pose };
  }

  canBeWatched(player) {
    const { near, walked } = KIYO_FEEL.watcher;
    const beyond = this.ashore(player);
    return this.steps.time >= walked && beyond > near[0] && beyond < near[1];
  }

  countSteps(dt, { x, y }) {
    const { steps } = this;
    const moved = Math.hypot(x - steps.x, y - steps.y) >= KIYO_FEEL.watcher.speed * dt;
    Object.assign(steps, { x, y, time: moved ? steps.time + dt : 0 });
  }

  follows(world) {
    if (!this.parting || this.head || this.glimpse || this.ashore(world.player) < KIYO_FEEL.parting.away || !this.inView(world.camera.visibleBounds())) return;
    this.parting = false;
    this.reveal(new KiyoParting(this.lake, world.player), world);
  }

  reveal(glimpse, world) {
    this.glimpse = glimpse;
    world.sound(glimpse.look.sound, { at: glimpse.center });
  }

  updateGlimpses(realDt, world) {
    this.countSteps(realDt, world.player);
    this.follows(world);
    this.glimpse?.update(realDt, world);
    if (this.glimpse && !this.glimpse.alive) this.glimpse = null;
    this.quietFor = Math.max(0, this.quietFor - realDt);
    if (!this.log.seen || this.head || !this.inView(world.camera.visibleBounds())) return;
    const { every, quietFish } = KIYO_LAKE.glimpses;
    this.glimpseIn -= realDt;
    if (this.glimpseIn < quietFish / 2) this.quietFor = quietFish / 2;
    if (this.glimpseIn > 0) return;
    this.glimpseIn = KiyoSystem.between(every);
    if (!this.isBusy) this.show(world);
  }

  show(world) {
    const { kinds } = KIYO_LAKE.glimpses;
    const { player } = world;
    const watches = this.canBeWatched(player) && Math.random() < KIYO_FEEL.watcher.chance;
    this.glimpsesShown++;
    this.reveal(watches ? new KiyoWatcher(this.lake, player) : this.place(kinds[Math.floor(Math.random() * kinds.length)], world.camera.visibleBounds(), player), world);
  }

  get isBusy() {
    return this.glimpse !== null && ['watcher', 'parting'].includes(this.glimpse.kind);
  }

  place(kind, view, player) {
    if (kind === 'eyes') return this.placeEyes(player);
    const { left, right, top, bottom } = view;
    const { lake } = this;
    const { edge } = KIYO_LAKE.glimpses;
    const seen = ({ x, y }) => x > left && x < right && y > top && y < bottom;
    let best = null;
    for (let attempt = 0; attempt < PLACES; attempt++) {
      const angle = Math.random() * TAU;
      const distance = Math.sqrt(Math.random()) * lake.minRadius * 0.8;
      const center = { x: lake.x + Math.cos(angle) * distance, y: lake.y + Math.sin(angle) * distance };
      const glimpse = new KiyoGlimpse(kind, center, Math.random() * TAU, Math.random() < 0.5 ? -1 : 1);
      const reach = Math.max(glimpse.length * 0.36, (glimpse.look.travel ?? 0) / 2);
      const fits = [-reach, 0, reach].filter((along) => lake.contains(glimpse.pointAt(along), -edge)).length + (seen(center) ? 3 : 0);
      if (!best || fits > best.fits) best = { glimpse, fits };
      if (fits === 6) break;
    }
    return best.glimpse;
  }

  placeEyes(player) {
    const { lake } = this;
    const angle = Math.atan2(player.y - lake.y, player.x - lake.x);
    const reach = Math.min(lake.radiusAt(angle), Math.hypot(player.x - lake.x, player.y - lake.y)) - KIYO_LAKE.glimpses.looks.eyes.aside;
    const center = { x: lake.x + Math.cos(angle) * reach, y: lake.y + Math.sin(angle) * reach };
    return new KiyoGlimpse('eyes', center, angle, 1);
  }

  beds(player) {
    if (!this.log.seen) return [];
    const { hum, swim } = KIYO_LAKE;
    const moving = this.head ? [{ name: 'kiyoSwim', level: Math.min(1, swim.least + this.head.speed / swim.full), at: this.head }] : [];
    const away = Math.max(0, Math.hypot(player.x - this.lake.x, player.y - this.lake.y) - this.lake.minRadius);
    const level = hum.level * Math.max(0, 1 - away / hum.range);
    const { rough } = this.storm;
    const waves = rough > 0 ? [{ name: 'kiyoRough', level: rough * Math.max(0, 1 - away / hum.range) }] : [];
    return level > 0 ? [{ name: 'kiyoDeep', level }, ...moving, ...waves] : [...moving, ...waves];
  }

  get circleLead() {
    return (this.soaked - KIYO_LAKE.wake.circle) * KIYO_LAKE.circle.turns * TAU + this.circleFrom;
  }

  circleEyes({ x, y }) {
    const { radius, eyes } = KIYO_LAKE.circle;
    const lead = this.circleLead;
    const open = Math.max(0, Math.min(1, (this.soaked - eyes.from) / eyes.open)) * eyes.most * this.circling;
    return { skull: { x: x + Math.cos(lead) * radius, y: y + Math.sin(lead) * radius, angle: lead + Math.PI / 2, radius: eyes.size }, open };
  }

  circle({ x, y }) {
    const { radius, stations, high, thick } = KIYO_LAKE.circle;
    const { step, girth, gone } = KIYO_BODY;
    const lead = this.circleLead;
    return Array.from({ length: stations }, (_, index) => {
      const angle = lead - (index * step) / radius;
      const part = index / (stations - 1);
      return { x: x + Math.cos(angle) * radius, y: y + Math.sin(angle) * radius, along: index * step, radius: girth.trunk * thick * (0.55 + 0.45 * Math.min(1, part * 4)), z: gone + high * Math.sin(Math.PI * Math.min(1, part * 1.05 + 0.1)) ** 0.6 };
    });
  }

  get stirs() {
    const { head, glimpse, sight } = this;
    if (sight) return sight.stirs;
    if (head) return head.body.parts;
    return glimpse?.crest ? [{ ...glimpse.crest, radius: KIYO_BODY.girth.trunk }] : [];
  }

  render(ctx, view, world) {
    if (this.freshSkin) this.renderFresh(ctx, view);
    if (!this.inView(view)) return;
    this.storm.renderSnags(ctx, world.player.y, false);
    if (this.head) KiyoSigns.over(ctx, this.head);
    this.lure?.render(ctx);
  }

  renderFront(ctx, view, world) {
    if (this.inView(view)) this.storm.renderSnags(ctx, world.player.y, true, 1 - (1 - KIYO_FEEL.snags.clear) * world.cueFocus.amount);
  }

  renderFresh(ctx, { left, top, right, bottom }) {
    const { fresh } = LAKE_DRESSING;
    const spine = this.freshSpine ??= ShedSkin.spine(LakeArt.spot(this.lake, fresh.angle, fresh.out), fresh);
    const [xs, ys] = ['x', 'y'].map((axis) => spine.map((spot) => spot[axis]));
    const from = { x: Math.floor(Math.min(...xs) - fresh.margin), y: Math.floor(Math.min(...ys) - fresh.margin) };
    const [width, height] = [Math.ceil(Math.max(...xs) + fresh.margin - from.x), Math.ceil(Math.max(...ys) + fresh.margin - from.y)];
    if (from.x > right || from.y > bottom || from.x + width < left || from.y + height < top) return;
    ctx.drawImage(this.shelf.take('fresh', () => {
      const canvas = Object.assign(document.createElement('canvas'), { width, height });
      const paint = canvas.getContext('2d');
      paint.translate(-from.x, -from.y);
      ShedSkin.paint(paint, spine[0], fresh);
      return canvas;
    }), from.x, from.y);
  }

  renderDeep(ctx, view, world) {
    LakeArt.veil(ctx, this.lake);
    if (!this.inView(view)) return;
    const { glimpse, sight, head, sunk } = this;
    KiyoWater.within(ctx, this.lake, () => {
      if (this.dark > 0) this.renderDark(ctx);
      this.omens.render(ctx);
      this.storm.renderWater(ctx);
      if (sunk) this.renderSunk(ctx, sunk);
      if (head) this.renderBelow(ctx, head);
      if (sight) sight.renderUnder(ctx);
      else if (glimpse) this.renderGlimpse(ctx, glimpse);
      if (this.circling > 0) this.renderCircle(ctx, world.player);
    });
  }

  renderCircle(ctx, player) {
    const { skull, open } = this.circleEyes(player);
    KiyoSkin.under(ctx, this.circle(player), this.circling);
    KiyoHeadArt.under(ctx, skull, this.circling);
    if (open > 0) KiyoHeadArt.sunkEyes(ctx, skull, open);
  }

  renderSunk(ctx, { lines, skull, left }) {
    const share = left / KIYO_LAKE.sinking;
    lines.forEach((line) => KiyoSkin.under(ctx, line, share));
    KiyoHeadArt.under(ctx, skull, share);
  }

  renderBelow(ctx, head) {
    const { body, skull } = head;
    const { least, open } = KIYO_LAKE.below;
    const seen = 1 - head.faded;
    body.lines.forEach((line) => KiyoSkin.under(ctx, line, seen));
    KiyoWater.wake(ctx, body.wake);
    KiyoSigns.water(ctx, head);
    const deep = Math.max(0, Math.min(1, -skull.rise));
    if (head.moveId === 'erupt' && head.state === 'windup') return;
    KiyoHeadArt.under(ctx, skull, Math.min(1, least + deep) * seen);
    if (deep > 0.4) KiyoHeadArt.sunkEyes(ctx, skull, open * deep * seen);
  }

  renderGlimpse(ctx, glimpse) {
    const { stations, eyes, wake, bubbles } = glimpse;
    if (stations.length) KiyoSkin.under(ctx, stations);
    KiyoWater.wake(ctx, wake);
    if (eyes) {
      KiyoHeadArt.under(ctx, eyes.skull, Math.min(1, eyes.open * 1.5));
      KiyoHeadArt.sunkEyes(ctx, eyes.skull, eyes.open);
    }
    KiyoWater.bubbles(ctx, bubbles);
    if (stations.length) KiyoSkin.draw(ctx, stations, { time: glimpse.age });
  }

  renderDark(ctx) {
    const { color, opacity } = KIYO_LAKE.dark;
    ctx.save();
    ctx.globalAlpha = opacity * this.dark;
    ctx.fillStyle = color;
    this.lake.trace(ctx, 0);
    ctx.fill();
    ctx.restore();
  }
}
