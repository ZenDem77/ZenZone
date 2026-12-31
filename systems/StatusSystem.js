import { CONFIG } from '../data/config.js';
import { STATUS_EFFECTS } from '../data/statusEffects.js';

export class StatusSystem {
  static collect(player, world, clock) {
    if (!player.alive) return [];
    const { passive, pathSkill, ultimate } = player;
    const active = [
      world?.game?.run?.lucky ? { id: 'lucky' } : null,
      StatusSystem.heal(player, clock),
      passive?.status(clock),
      StatusSystem.withGlyph(pathSkill?.status(clock), player.pathGlyph),
      StatusSystem.withGlyph(ultimate?.status(clock), player.ultimateGlyph),
      player.worseAndWorse?.status(clock),
      player.notDoneYet?.status(clock, world),
      player.liveWire?.status(clock),
      ...(player.title?.statuses(clock) ?? []),
      player.totem?.status(clock, world),
      StatusSystem.stun(player, clock),
      player.poison.status(clock),
      StatusSystem.wading(player, world),
      StatusSystem.chilled(player, world),
    ];
    return active.filter(Boolean).map((status) => ({ ...STATUS_EFFECTS[status.id], ...status }));
  }

  static withGlyph(status, glyph) {
    return status ? { ...status, glyph } : null;
  }

  static timed(id, until, duration, clock, values = {}) {
    if (clock >= until - CONFIG.loop.timeEpsilon) return null;
    return { id, remaining: until - clock, duration, values };
  }

  static percent(value) {
    return Math.round(value * 100);
  }

  static heal({ healSkill }, clock) {
    const { duration, totalFraction } = healSkill.settings;
    return StatusSystem.timed('heal', healSkill.endsAt, duration, clock, { duration, totalFractionPct: StatusSystem.percent(totalFraction) });
  }

  static stun(player, clock) {
    return StatusSystem.timed('stun', player.staggeredUntil, player.staggerDuration, clock);
  }

  static chilled(player, world) {
    const speed = world?.groundSpeed?.(player) ?? 1;
    return speed < 1 ? { id: 'chilled', values: { slowPct: StatusSystem.percent(1 - speed) } } : null;
  }

  static wading(player, world) {
    if (!world?.water?.inWater(player) || player.title?.waterEase() >= 1) return null;
    return { id: 'wading', values: { slowPct: StatusSystem.percent(1 - world.water.settings.waterSpeedMultiplier) } };
  }
}
