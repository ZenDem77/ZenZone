import { BEASTS } from '../../data/beasts.js';
import { BeastUltimate } from './BeastUltimate.js';

export class GreatHunt extends BeastUltimate {
  aim(world) {
    super.aim(world);
    const { length } = this.settings;
    this.center = { x: this.origin.x + Math.cos(this.angle) * length * 0.5, y: this.origin.y + Math.sin(this.angle) * length * 0.5 };
  }

  covers(enemy) {
    const dx = enemy.x - this.origin.x;
    const dy = enemy.y - this.origin.y;
    const along = dx * Math.cos(this.angle) + dy * Math.sin(this.angle);
    const across = Math.abs(dy * Math.cos(this.angle) - dx * Math.sin(this.angle));
    return along > -enemy.radius && along < this.settings.length + enemy.radius && across < this.settings.width / 2 + enemy.radius;
  }

  land(clock, world) {
    super.land(clock, world);
    this.fillPack(clock, world);
  }

  fillPack(clock, world) {
    const { beasts, aimAngle } = this.player;
    beasts.clear();
    beasts.note(clock);
    const pack = ['wolf', 'hound'].flatMap((kind) => Array.from({ length: BEASTS[kind].most }, () => kind));
    pack.forEach((kind, index) => {
      const spot = beasts.spotBeside(world, BEASTS[kind].radius, aimAngle + (index / pack.length) * Math.PI * 2);
      beasts.call(kind, { ...spot, angle: aimAngle, endsAt: clock + BEASTS[kind].life });
    });
  }
}
