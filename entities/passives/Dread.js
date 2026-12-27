import { ClassPassive } from './ClassPassive.js';

const CALM = ['idle', 'returning', 'alerted', 'chasing'];

export class Dread extends ClassPassive {
  holds(enemy) {
    return this.player.alive && !enemy.provoked && !enemy.hunts && !enemy.fearless && CALM.includes(enemy.state);
  }

  provoke(target, world, calm) {
    if (calm && this.holds(target)) this.player.scroll?.onDread();
    target.provoked = true;
  }

  settle(enemy) {
    if (!enemy.provoked && !enemy.hunts && !enemy.fearless) enemy.state = 'idle';
  }

  cower(enemy, dt, world) {
    const { near, step, stare, shiver } = this.settings;
    const { player } = this;
    const gap = Math.hypot(player.x - enemy.x, player.y - enemy.y) - player.radius - enemy.radius;
    if (enemy.state !== 'idle') enemy.state = 'idle';
    enemy.foresight?.drop();
    if (enemy.cowering !== true) {
      enemy.cowering = true;
      enemy.cowersSince = enemy.time;
      enemy.voice(shiver, world);
    }
    enemy.faceToward(player);
    enemy.expression.react(stare.face, stare.hold);
    if (gap >= near) return;
    const share = 1 - Math.max(0, gap) / near;
    const pace = enemy.tier.moveSpeed * step * share * dt * enemy.terrainSpeed(world);
    const x = enemy.x - Math.cos(enemy.angle) * pace;
    const y = enemy.y - Math.sin(enemy.angle) * pace;
    if (!world.map.blocksEntity({ x, y, radius: enemy.radius })) Object.assign(enemy, { x, y });
  }
}
