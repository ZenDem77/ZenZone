import { MOON } from '../../data/katana/moon.js';
import { CombatSystem } from '../../systems/CombatSystem.js';
import { ClassSkill } from './ClassSkill.js';

export class Flicker extends ClassSkill {
  constructor(settings, player) {
    super(settings, player);
    this.reset();
  }

  reset() {
    this.blinkedAt = -Infinity;
    this.usedAt = -Infinity;
    this.again = false;
  }

  use(clock, world, moveDirection) {
    this.again = clock - this.usedAt <= this.settings.scene.again;
    if (!super.use(clock, world, moveDirection)) return false;
    this.usedAt = clock;
    return true;
  }

  reach(world) {
    const { player, settings } = this;
    const { x, y } = player.aimPoint;
    const direction = { x: Math.cos(player.aimAngle), y: Math.sin(player.aimAngle) };
    const wanted = Math.max(settings.least, Math.hypot(x - player.x, y - player.y));
    return player.freeDistance(direction, Math.min(settings.distance, this.behind(direction, wanted, world)), world);
  }

  behind({ x, y }, wanted, world) {
    const { player, settings } = this;
    const inTheWay = world.enemies.filter(({ alive }) => alive).map((enemy) => {
      const dx = enemy.x - player.x;
      const dy = enemy.y - player.y;
      return { at: dx * x + dy * y, aside: Math.abs(dy * x - dx * y), room: enemy.radius + player.radius + settings.past };
    }).filter(({ aside, room }) => aside < room).sort((a, b) => a.at - b.at);
    return inTheWay.reduce((far, { at, room }) => (Math.abs(far - at) < room ? at + room : far), wanted);
  }

  plan(world) {
    const { player, settings } = this;
    const angle = player.aimAngle;
    const along = { x: Math.cos(angle), y: Math.sin(angle) };
    const from = { x: player.x, y: player.y };
    const distance = this.reach(world);
    const lane = { length: distance, width: settings.width };
    const targets = world.enemies.filter((enemy) => enemy.alive && CombatSystem.circleInLane(from, angle, lane, enemy));
    return { angle, along, from, to: { x: from.x + along.x * distance, y: from.y + along.y * distance }, distance, targets };
  }

  cross({ from, along, distance }, clock) {
    const { player, settings } = this;
    player.forcedMove = null;
    player.dashEndsAt = clock;
    player.dashOrigin = from;
    player.move(along, distance);
    player.slip(clock, settings.invincibility);
    this.blinkedAt = clock;
  }

  finish({ angle, targets }, clock, world) {
    const { player, settings } = this;
    this.complete();
    const hit = player.slice(targets, { attackType: 'skill', multiplier: settings.multiplier, angle, line: angle, heavy: true, others: 1 }, clock, world);
    if (hit.length === 0) return;
    world.playHeavyImpact({ shake: settings.shake });
    player.gainMoon(MOON.gains.flicker, clock, world);
  }

  activate(clock, world) {
    const path = this.plan(world);
    this.cross(path, clock);
    this.finish(path, clock, world);
  }

  onSlip(clock, world) {
    if (this.player.lastDashAt !== this.blinkedAt || this.isReady(clock)) return;
    this.readyAt = clock;
    this.player.scroll?.onSlip();
    world.effects.ring(this.player.x, this.player.y, this.settings.color, this.settings.ring);
    world.sound('flickerReady');
  }
}
