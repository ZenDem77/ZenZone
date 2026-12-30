import { CONFIG } from '../../data/config.js';
import { DaggerArt } from '../../effects/dagger/DaggerArt.js';
import { CombatSystem } from '../../systems/CombatSystem.js';
import { Comfort } from '../../systems/Comfort.js';
import { TargetLock } from '../../systems/TargetLock.js';
import { Footwork } from './Footwork.js';

const EPSILON = CONFIG.loop.timeEpsilon;

export class DoubleBolt {
  constructor(passive, target, multiplier, clock) {
    this.passive = passive;
    this.player = passive.player;
    this.settings = passive.settings.echo;
    this.target = target;
    this.multiplier = multiplier * this.settings.share;
    this.startsAt = clock + this.settings.after;
    this.askedAt = clock;
    this.landsAt = null;
    this.steps = null;
    this.runs = [];
    this.staring = false;
    this.done = false;
  }

  update(clock, world) {
    if (this.landsAt === null) {
      this.drawBack(clock, world);
      if (clock >= this.startsAt - EPSILON) this.begin(clock, world);
      return;
    }
    if (clock <= this.landsAt - this.settings.travel + EPSILON) return;
    this.staring = false;
    this.dash(clock);
    if (clock >= this.landsAt - EPSILON) this.land(clock, world);
  }

  able() {
    const { target, passive, settings } = this;
    if (!TargetLock.canTake(target)) return [];
    return passive.clones.filter((clone) => TargetLock.gap(clone, target) <= clone.radius + settings.reach);
  }

  ready(clone, count, world) {
    const { player, target } = this;
    const { back, turns } = this.settings.stand;
    const from = { x: clone.x, y: clone.y };
    const far = Footwork.standoff(clone, target) + back;
    if (Math.hypot(clone.x - target.x, clone.y - target.y) >= far) return { clone, from, to: from };
    const angle = Footwork.front(player, target) + (clone.side * turns[count - 1] * Math.PI) / 180;
    return { clone, from, to: Footwork.along(clone, DaggerArt.ahead(target, angle, far), world, Footwork.wades(clone, target, world)).spot };
  }

  drawBack(clock, world) {
    if (!this.steps) {
      const able = this.able();
      this.steps = able.map((clone) => this.ready(clone, able.length, world));
      able.forEach((clone) => { clone.crossing = true; });
    }
    const share = Math.min(1, Math.max(0, (clock - this.askedAt) / this.settings.after));
    DoubleBolt.move(this.steps, 1 - (1 - share) ** 2);
    this.steps.forEach(({ clone }) => clone.face(this.target));
  }

  static move(steps, share) {
    for (const { clone, from, to } of steps) {
      clone.x = from.x + (to.x - from.x) * share;
      clone.y = from.y + (to.y - from.y) * share;
    }
  }

  begin(clock, world) {
    const { target, player } = this;
    const { travel } = this.settings;
    const able = this.able();
    if (able.length === 0) {
      this.done = true;
      this.stop();
      return;
    }
    this.landsAt = clock + travel;
    this.staring = true;
    this.runs = able.map((clone) => this.route(clone, world));
    for (const { clone, from, to } of this.runs) {
      clone.crossing = true;
      clone.body.rush(clock, DaggerArt.toward(clone, target));
      DaggerArt.puff({ ...from, hushed: player.hushed }, 'vanish', world);
      DaggerArt.trail(player, from, to, travel, world);
    }
    this.stare(clock, world);
  }

  route(clone, world) {
    const { target } = this;
    const from = { x: clone.x, y: clone.y };
    const angle = DaggerArt.toward(from, target);
    const past = DaggerArt.ahead(target, angle, Footwork.standoff(clone, target) + this.settings.stand.past);
    const way = Footwork.along(clone, past, world, Footwork.wades(clone, target, world));
    return { clone, from, angle, past, to: way.whole ? past : Footwork.land(clone, target, angle, world) ?? from };
  }

  stare(clock, world) {
    const { freeze, sound, zoom, room } = this.settings.eye;
    const eyes = this.runs.map(({ clone }) => clone.body.eye(clock));
    const [first, last] = [eyes[0], eyes.at(-1)];
    const apart = Math.hypot(last.x - first.x, last.y - first.y);
    const near = Math.max(1, Math.min(zoom.peak, room / Math.max(1, apart)));
    world.sound(sound);
    world.game.time.play([{ type: 'stop', duration: freeze }]);
    world.camera.zoomPunch({ ...zoom, peak: 1 + (near - 1) * (0.35 + 0.65 * Comfort.shake) }, { x: (first.x + last.x) / 2, y: (first.y + last.y) / 2 });
  }

  dash(clock) {
    const { travel } = this.settings;
    const share = Math.min(1, Math.max(0, 1 - (this.landsAt - clock) / travel));
    DoubleBolt.move(this.runs, share);
  }

  land(clock, world) {
    this.done = true;
    this.stop();
    this.runs.forEach(({ clone }) => clone.arrive(clock));
    world.sound(this.settings.sound, { at: this.target });
    this.runs.forEach((run) => this.strike(run, clock, world));
    DaggerArt.feelEcho(this.player, world);
  }

  strike({ from, past, angle }, clock, world) {
    const { player, target, multiplier } = this;
    const { others, width } = this.settings;
    DaggerArt.crossing(player, { from, to: past }, 'echo', world);
    DaggerArt.cuts(player, 'cross', { target, angle }, world);
    const lane = { length: Math.hypot(past.x - from.x, past.y - from.y), width };
    const direction = { x: Math.cos(angle), y: Math.sin(angle) };
    const passed = world.enemies.filter((enemy) => enemy !== target && enemy.alive && CombatSystem.circleInLane(from, angle, lane, enemy));
    const struck = TargetLock.canTake(target) ? [target] : [];
    for (const enemy of CombatSystem.apart([...struck, ...passed])) {
      const share = enemy === target || enemy.isBody ? 1 : others;
      CombatSystem.resolveHit(player, enemy, { attackType: 'burst', clock, world, multiplier: multiplier * share, direction });
    }
  }

  stop() {
    [...(this.steps ?? []), ...this.runs].forEach(({ clone }) => { clone.crossing = false; });
  }
}
