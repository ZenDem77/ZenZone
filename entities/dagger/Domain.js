import { CONFIG } from '../../data/config.js';
import { CombatSystem } from '../../systems/CombatSystem.js';

const EPSILON = CONFIG.loop.timeEpsilon;

export class Domain {
  constructor(settings, player) {
    this.settings = settings;
    this.player = player;
    this.shut();
  }

  shut() {
    this.center = null;
    this.from = -Infinity;
    this.until = -Infinity;
    this.inside = new Set();
    this.outside = new Set();
  }

  get isOpen() {
    return this.center !== null;
  }

  left(clock) {
    return this.isOpen ? Math.max(0, this.until - clock) : 0;
  }

  age(clock) {
    return this.isOpen ? clock - this.from : 0;
  }

  warns(clock) {
    return this.isOpen && this.left(clock) <= this.settings.warning + EPSILON;
  }

  covers(entity, slack = 0) {
    return this.isOpen && CombatSystem.circlesOverlap({ ...this.center, radius: this.settings.radius + slack }, entity);
  }

  static canHold(enemy) {
    return enemy.alive && !enemy.intangible && !enemy.isBody;
  }

  static stands(enemy) {
    return enemy.alive && (enemy.immune || !(enemy.leastHp > 0 && enemy.hp <= enemy.leastHp));
  }

  reopen(place, clock, world, left) {
    this.open(place, clock, world, left, this.settings.reloadSlack);
  }

  open({ x, y }, clock, world, left = this.settings.lasts, slack = 0) {
    this.close();
    this.center = { x, y };
    this.from = clock - (this.settings.lasts - left);
    this.until = clock + left;
    this.player.seize(this);
    this.player.enterDomain(clock);
    this.gather(clock, world, slack);
  }

  extend(seconds) {
    this.until += seconds;
  }

  hold(enemy, clock, world) {
    enemy.pin(this, clock, world);
    this.inside.add(enemy);
  }

  gather(clock, world, slack = 0) {
    world.projectiles = world.projectiles.filter((shot) => shot.hits !== 'player' || !this.covers(shot));
    for (const enemy of world.enemies) {
      if (!Domain.canHold(enemy)) this.outside.delete(enemy);
      else if (!enemy.held) this.sort(enemy, clock, world, slack);
    }
  }

  sort(enemy, clock, world, slack) {
    if (!this.covers(enemy, slack)) this.outside.add(enemy);
    else if (this.outside.has(enemy)) this.keepOut(enemy, world);
    else this.hold(enemy, clock, world);
  }

  keepOut(enemy, world) {
    const { center, settings } = this;
    const { x, y } = CombatSystem.directionBetween(center, enemy);
    const reach = settings.radius + enemy.radius;
    enemy.x = center.x + x * reach;
    enemy.y = center.y + y * reach;
    world.map.resolveCircle(enemy);
  }

  settle(clock, world) {
    if (!this.isOpen) return false;
    if (!this.player.captor) this.player.seize(this);
    this.gather(clock, world);
    const someone = [...this.inside].some((enemy) => Domain.stands(enemy) && world.enemies.includes(enemy));
    return !someone || !this.covers(this.player) || clock >= this.until - EPSILON;
  }

  close() {
    if (!this.isOpen) return;
    this.inside.forEach((enemy) => enemy.unpin(this));
    this.shut();
    this.player.letGo(this);
    this.player.leaveDomain();
  }
}
