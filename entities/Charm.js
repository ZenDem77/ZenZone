import { CHARM_SPOT, COMPANION } from '../data/companion.js';
import { GroundLight } from '../render/GroundLight.js';
import { CompanionRenderer } from '../render/CompanionRenderer.js';
import { SeededRandom } from '../render/SeededRandom.js';

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export class Charm {
  constructor({ x, y }) {
    this.x = x;
    this.y = y;
    this.chimeIn = 0;
    this.drifting = false;
  }

  static find(state) {
    const { map, water, settlements, landmarks } = state;
    const { distance: reach, clearance, tries } = CHARM_SPOT;
    const random = new SeededRandom(COMPANION.seed);
    const { center } = map;
    for (let attempt = 0; attempt < tries; attempt++) {
      const angle = random.range(0, Math.PI * 2);
      const away = random.range(...reach);
      const point = { x: center.x + Math.cos(angle) * away, y: center.y + Math.sin(angle) * away, radius: clearance };
      const blocked = map.blocksEntity(point) || water.inWater(point) || settlements?.at(point) || landmarks.camps.some((camp) => distance(camp, point) < reach[0]);
      if (!blocked) return point;
    }
    return { x: center.x + reach[0], y: center.y };
  }

  update(dt, world) {
    const { player, entrance } = world;
    const { chime, entrance: door, touch } = CHARM_SPOT;
    const gap = distance(this, player);
    this.chimeIn -= dt;
    if (gap < chime.reach && this.chimeIn <= 0) {
      this.chimeIn = chime.every;
      world.sound('charmChime', { at: this });
    }
    if (!world.charmWaits && distance(entrance, player) < door.reach) {
      if (!this.drifting) Object.assign(this, { drifting: true, ...this.nearby(player) });
      const left = distance(this, player);
      const step = Math.min(left, door.speed * dt);
      if (left > 0) Object.assign(this, { x: this.x + ((player.x - this.x) / left) * step, y: this.y + ((player.y - this.y) / left) * step });
    }
    return distance(this, player) <= touch || (!world.charmWaits && entrance.touches(player));
  }

  nearby(player) {
    const { reach } = CHARM_SPOT.entrance;
    if (distance(this, player) <= reach) return {};
    return { x: player.x - reach, y: player.y + reach / 3 };
  }

  render(ctx, time) {
    const { light, size } = CHARM_SPOT;
    GroundLight.render(ctx, this.x, this.y, light.radius * (1 + Math.sin(time * 2) * 0.12), light);
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.drifting ? Math.sin(time * 6) * 0.3 : 0.42);
    CompanionRenderer.charm(ctx, 0, 0, size, { open: 0.3 + 0.3 * Math.sin(time * 2) });
    ctx.restore();
  }
}
