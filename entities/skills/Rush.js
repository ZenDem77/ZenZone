import { BEASTS } from '../../data/beasts.js';
import { CONFIG } from '../../data/config.js';
import { ClassSkill } from './ClassSkill.js';

export class Rush extends ClassSkill {
  constructor(settings, player) {
    super(settings, player);
    this.reset();
  }

  reset() {
    this.charge = null;
  }

  activate(clock, world) {
    const { player, settings } = this;
    const { beasts, aimAngle, aimPoint } = player;
    const direction = { x: Math.cos(aimAngle), y: Math.sin(aimAngle) };
    const wanted = Math.min(settings.castRange, Math.hypot(aimPoint.x - player.x, aimPoint.y - player.y));
    const distance = player.freeDistance(direction, wanted, world);
    const point = { x: player.x + direction.x * distance, y: player.y + direction.y * distance };
    for (let index = 0; index < settings.hounds; index++) {
      const spot = beasts.spotBeside(world, BEASTS.hound.radius, aimAngle + (index % 2 ? 1 : -1) * (1.2 + index * 0.4));
      beasts.call('hound', { ...spot, angle: aimAngle, endsAt: clock + BEASTS.hound.life });
    }
    beasts.note(clock);
    const pack = beasts.list;
    pack.forEach((beast, index) => {
      const turn = (index / pack.length) * Math.PI * 2;
      const spot = beasts.freeSpot(world, beast.radius, point, turn, settings.radius * settings.spread);
      beast.leapTo(spot, clock, settings.leap, () => {});
    });
    this.charge = { point, startedAt: clock, landsAt: clock + settings.leap.time, count: pack.length };
    world.effects.ring(player.x, player.y, settings.color, settings.callRing);
    world.sound('packRush');
  }

  multiplier(count) {
    return this.settings.multiplier + this.settings.perBeast * count;
  }

  update(dt, clock, world) {
    if (!this.charge || clock < this.charge.landsAt - CONFIG.loop.timeEpsilon) return;
    const { point, count } = this.charge;
    const { radius, landing } = this.settings;
    this.charge = null;
    const hit = this.player.strikeCircle(point, radius, { attackType: 'skill', multiplier: this.multiplier(count) }, clock, world);
    this.player.markFrom(hit);
    this.player.playLanding(point, landing, 0.6 + count * 0.07, hit.length > 0, world);
    world.sound('packLand', { at: point });
  }

  renderGround(ctx, clock) {
    if (!this.charge) return;
    const { point, startedAt } = this.charge;
    const { radius, leap, color, zone } = this.settings;
    const share = Math.min(1, (clock - startedAt) / leap.time);
    ctx.save();
    ctx.translate(point.x, point.y);
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = zone.line;
    ctx.globalAlpha = zone.fill;
    ctx.beginPath();
    ctx.arc(0, 0, radius * share, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = zone.opacity;
    ctx.setLineDash(zone.dash);
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}
