import { KIYO_LAKE } from '../data/kiyo/lake.js';

const CALM = ['idle', 'returning', 'alerted', 'chasing'];
const { fear } = KIYO_LAKE;

export class LakeFear {
  constructor(lair) {
    this.lair = lair;
  }

  get strips() {
    const { x, y, maxRadius } = this.lair.lake;
    const { strip, probe } = fear;
    const strips = [];
    for (let top = -maxRadius; top < maxRadius; top += strip) {
      const across = (way) => {
        const middle = y + top + strip / 2;
        for (let reach = maxRadius; reach > 0; reach -= probe) if (this.lair.lake.contains({ x: x + way * reach, y: middle })) return reach;
        return 0;
      };
      const [left, right] = [across(-1), across(1)];
      if (left + right > 0) strips.push({ x: x - left, y: y + top, width: left + right, height: strip });
    }
    return strips;
  }

  get edge() {
    return this.lair.awake ? fear.awake : fear.edge;
  }

  tempts(player) {
    const { lair } = this;
    return lair.lake.contains(player) || (lair.awake && lair.reaches(player));
  }

  holds(enemy, player, sees) {
    if (enemy.fearless || !CALM.includes(enemy.state)) return false;
    const ashore = this.lair.ashore(enemy);
    if (ashore < 0) return true;
    if (!player.alive || !this.tempts(player) || ashore > this.edge + fear.notice) return false;
    return sees || ((enemy.cowering || enemy.state === 'chasing') && Math.hypot(player.x - enemy.x, player.y - enemy.y) <= enemy.leash);
  }

  cower(enemy, dt, world) {
    const { lake } = this.lair;
    enemy.state = 'idle';
    enemy.foresight?.drop();
    if (enemy.cowering !== true) {
      Object.assign(enemy, { cowering: true, cowersSince: enemy.time, panic: null });
      enemy.voice(fear.sound, world);
    }
    enemy.panic ??= { hp: enemy.hp, until: -Infinity };
    const { panic } = enemy;
    if (enemy.hp < panic.hp) panic.until = enemy.time + fear.panic;
    enemy.regenerate(dt);
    panic.hp = enemy.hp;
    enemy.expression.react(fear.face, fear.hold);
    const fleeing = enemy.time < panic.until;
    const ashore = this.lair.ashore(enemy);
    const wanted = fleeing ? fear.flee : this.edge;
    const out = Math.atan2(enemy.y - lake.y, enemy.x - lake.x);
    const running = ashore < 0 || (fleeing && ashore < wanted);
    enemy.faceToward(running ? { x: enemy.x + Math.cos(out), y: enemy.y + Math.sin(out) } : world.player);
    if (ashore >= wanted) return;
    const speed = enemy.tier.moveSpeed * (running ? fear.run : fear.step);
    if (ashore > 0 && enemy.brain) enemy.brain.steer(out, speed, dt, world);
    else Object.assign(enemy, { x: enemy.x + Math.cos(out) * speed * dt, y: enemy.y + Math.sin(out) * speed * dt });
  }

  keepOut(enemy) {
    if (enemy.fearless) return;
    const { lake } = this.lair;
    const inside = enemy.radius * fear.toes - this.lair.ashore(enemy);
    if (inside <= 0) {
      enemy.dry = true;
      return;
    }
    if (enemy.knockback || !enemy.dry) {
      enemy.dry = false;
      return;
    }
    const angle = Math.atan2(enemy.y - lake.y, enemy.x - lake.x);
    const reach = lake.radiusAt(angle) + enemy.radius * fear.toes;
    Object.assign(enemy, { x: lake.x + Math.cos(angle) * reach, y: lake.y + Math.sin(angle) * reach });
    if (enemy.state === 'returning') enemy.home = { ...enemy.home, x: enemy.x, y: enemy.y };
  }
}
