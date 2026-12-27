import { BLOOD_GROUND, BLOOD_SPRAY } from '../../data/reaper/slashes.js';
import { BloodGround } from './BloodGround.js';

const between = ([from, to], share = Math.random()) => from + (to - from) * share;

export class BloodSpray {
  constructor({ x, y, angle, settings, ground, radius = 0 }) {
    const { size, fly } = BLOOD_SPRAY;
    this.ground = ground;
    this.age = 0;
    this.drops = Array.from({ length: settings.count }, () => {
      const turn = angle + (Math.random() + Math.random() - 1) * settings.fan;
      const share = Math.random();
      return { x: x + Math.cos(turn) * radius, y: y + Math.sin(turn) * radius, turn, speed: between(settings.speed, share), size: between(size, 1 - share * 0.7 * Math.random()), life: between(fly), landed: false };
    });
  }

  static count(effects) {
    return effects.worldEffects.reduce((sum, effect) => sum + (effect instanceof BloodSpray ? effect.drops.length : 0), 0);
  }

  static throw(world, place, settings) {
    const { most } = BLOOD_SPRAY;
    if (BloodSpray.count(world.effects) + settings.count > most) return;
    world.effects.add(new BloodSpray({ ...place, settings, ground: BloodGround.of(world.effects) }));
  }

  get alive() {
    return this.drops.some(({ landed }) => !landed);
  }

  far({ speed }, age) {
    const { drag } = BLOOD_SPRAY;
    return (speed * (1 - Math.exp(-drag * age))) / drag;
  }

  update(realDt) {
    this.age += realDt;
    for (const drop of this.drops) {
      if (drop.landed || this.age < drop.life) continue;
      drop.landed = true;
      if (Math.random() > BLOOD_SPRAY.land) continue;
      const far = this.far(drop, drop.life);
      this.ground.land(drop.x + Math.cos(drop.turn) * far, drop.y + Math.sin(drop.turn) * far, between(BLOOD_GROUND.size, drop.size / BLOOD_SPRAY.size[1] * Math.random()), drop.turn, 1 + drop.speed / 420);
    }
  }

  render(ctx) {
    const { ink, color, light, drag, stretch } = BLOOD_SPRAY;
    ctx.save();
    ctx.lineCap = 'round';
    const flying = this.drops.filter(({ landed }) => !landed).map((drop) => {
      const far = this.far(drop, this.age);
      const long = Math.max(1.5, drop.speed * Math.exp(-drag * this.age) * stretch);
      const share = this.age / drop.life;
      const x = drop.x + Math.cos(drop.turn) * far;
      const y = drop.y + Math.sin(drop.turn) * far - Math.sin(Math.PI * share) * 9;
      return { x, y, dx: Math.cos(drop.turn) * long, dy: Math.sin(drop.turn) * long, size: drop.size * (1 - share * 0.35) };
    });
    for (const [style, extra, shift] of [[ink, 2.6, 0], [color, 0, 0], [light, null, 0.2]]) {
      ctx.strokeStyle = style;
      for (const { x, y, dx, dy, size } of flying) {
        if (extra === null && size < 3) continue;
        ctx.lineWidth = extra === null ? size * 0.32 : size + extra;
        ctx.beginPath();
        ctx.moveTo(x - dx * (extra === null ? 0.3 : 1), y - dy * (extra === null ? 0.3 : 1) - size * shift);
        ctx.lineTo(x, y - size * shift);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}
