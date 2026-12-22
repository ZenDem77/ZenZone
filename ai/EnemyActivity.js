import { ACTIVITIES } from '../data/camps.js';
import { EnemyBrain } from './EnemyBrain.js';

const TAU = Math.PI * 2;

export class EnemyActivity {
  constructor(id, facing) {
    this.id = id;
    this.facing = facing;
    this.settings = ACTIVITIES[id];
    this.age = Math.random() * 20;
    this.soundIn = this.wait();
  }

  get asleep() {
    return this.settings.asleep === true;
  }

  get awareness() {
    return this.settings.awareness;
  }

  wait() {
    const { every } = this.settings;
    return every ? every[0] + Math.random() * (every[1] - every[0]) : Infinity;
  }

  update(dt, enemy, world) {
    const { scan, turnRate } = this.settings;
    this.age += dt;
    const wanted = this.facing + (scan ? Math.sin(this.age * scan.rate * TAU) * scan.angle : 0);
    enemy.angle = EnemyBrain.rotateToward(enemy.angle, wanted, (turnRate ?? ACTIVITIES.guard.turnRate) * dt);
    this.soundIn -= dt;
    if (this.soundIn > 0) return;
    this.soundIn = this.wait();
    this.spokeAt = this.age;
    enemy.voice(this.settings.sound, world);
  }

  get speaking() {
    return this.spokeAt !== undefined && this.age - this.spokeAt < 1.1;
  }

  pose() {
    const { breathe, nod, hop, jab } = this.settings;
    const pose = { x: 0, y: 0, turn: 0, width: 1, height: 1 };
    if (breathe) {
      const breath = Math.sin(this.age * breathe.rate * TAU) * breathe.amount;
      pose.width = 1 + breath * 0.6;
      pose.height = 1 + breath;
    }
    if (nod) pose.turn = Math.sin(this.age * nod.rate * TAU) * nod.angle;
    if (hop && (this.age / hop.period) % 1 < hop.share) {
      const lift = Math.abs(Math.sin(this.age * hop.rate * Math.PI));
      pose.y = -lift * hop.height;
      pose.width *= 1 + (0.5 - lift) * 0.12;
      pose.height *= 1 - (0.5 - lift) * 0.12;
    }
    if (jab) {
      const thrust = Math.max(0, Math.sin(this.age * jab.rate * TAU)) ** 6 * jab.reach;
      pose.x = Math.cos(this.facing) * thrust;
      pose.y += Math.sin(this.facing) * thrust;
    }
    return pose;
  }
}
