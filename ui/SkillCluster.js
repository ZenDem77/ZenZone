import { CONFIG } from '../data/config.js';
import { SkillIcon } from './SkillIcon.js';

export class SkillCluster {
  constructor(width, height) {
    this.cornerX = width;
    this.cornerY = height;
    this.icons = Object.fromEntries(Object.keys(CONFIG.skillCluster.icons).map((slot) => [slot, new SkillIcon(slot)]));
    this.wasCharging = false;
  }

  notePresses(input, player) {
    for (const [slot, icon] of Object.entries(this.icons)) {
      const code = CONFIG.skillCluster.icons[slot].input;
      if (code && input.wasPressed(code)) icon.press();
    }
    const charging = player.heavy.charging;
    if (charging && !this.wasCharging) this.icons.heavy.press();
    this.wasCharging = charging;
  }

  dashCooldown(player, clock) {
    if (player.dashCooldownEndsAt === null) return null;
    const remaining = Math.max(0, player.dashCooldownEndsAt - clock);
    return { remaining, progress: 1 - remaining / CONFIG.dash.cooldown };
  }

  healCooldown(player, clock) {
    if (player.healSkill.isReady(clock)) return null;
    return { remaining: player.healSkill.cooldownRemaining(clock), progress: player.healSkill.cooldownProgress(clock) };
  }

  heavyCooldown(player, clock) {
    if (player.heavy.isReady(clock)) return null;
    return { remaining: player.heavy.cooldownRemaining(clock), progress: player.heavy.cooldownProgress(clock) };
  }

  update(realDt, player, clock) {
    if (!player) return;
    this.icons.attack.update(realDt, true);
    this.icons.heavy.update(realDt, player.heavy.isReady(clock));
    this.icons.dash.update(realDt, player.dashCooldownEndsAt === null);
    this.icons.defend.update(realDt, true);
    this.icons.heal.update(realDt, player.healSkill.isReady(clock));
  }

  render(ctx, player, clock) {
    const stunned = player.isStaggered(clock) ? player.stunColor : null;
    const charge = player.heavy.charging ? { fraction: player.heavy.fraction(clock), full: player.heavy.isFull(clock) } : null;
    const states = {
      attack: { stunned },
      heavy: { stunned, cooldown: this.heavyCooldown(player, clock), charge },
      dash: { stunned, cooldown: this.dashCooldown(player, clock), pips: { count: CONFIG.dash.charges, filled: player.dashCharges } },
      defend: { stunned, stance: CONFIG.defend.stanceLockEnabled && player.inStance(clock) },
      heal: { stunned, cooldown: this.healCooldown(player, clock) },
    };
    for (const [slot, icon] of Object.entries(this.icons)) icon.render(ctx, this.cornerX, this.cornerY, player.classDef.skillGlyphs?.[slot] ?? CONFIG.skillCluster.icons[slot].glyph, states[slot]);
  }
}
