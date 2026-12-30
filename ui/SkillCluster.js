import { CONFIG } from '../data/config.js';
import { TOUCH } from '../data/touch.js';
import { TouchMode } from '../systems/TouchMode.js';
import { SkillIcon } from './SkillIcon.js';
import { ScreenFit } from '../systems/ScreenFit.js';

export class SkillCluster {
  constructor() {
    this.icons = Object.fromEntries(Object.keys(CONFIG.skillCluster.icons).map((slot) => [slot, new SkillIcon(slot)]));
    this.wasCharging = false;
  }

  static place(slot) {
    const { height } = CONFIG.canvas;
    const { offsetX, offsetY, size } = CONFIG.skillCluster.icons[slot];
    const scale = TouchMode.on ? TOUCH.cluster : 1;
    return { x: ScreenFit.right + offsetX * scale, y: height + offsetY * scale, radius: (size / 2) * scale, scale };
  }

  static keyName(slot) {
    return TouchMode.on ? TOUCH.keys[slot] : CONFIG.skillCluster.icons[slot].key;
  }

  buttons(player) {
    return this.slots(player).map(([slot]) => ({ slot, ...SkillCluster.place(slot), code: slot === 'attack' ? TOUCH.attack : CONFIG.skillCluster.icons[slot].input, drags: ['attack', 'skill', 'ultimate'].includes(slot) }));
  }

  notePresses(input, player) {
    for (const [slot, icon] of this.slots(player)) {
      const code = CONFIG.skillCluster.icons[slot].input;
      if (code && input.wasPressed(code)) icon.press();
    }
    const charging = player.heavy.charging;
    if (charging && !this.wasCharging) this.icons.attack.press();
    this.wasCharging = charging;
  }

  glyph(slot, player) {
    if (slot === 'skill') return player.pathGlyph;
    if (slot === 'ultimate') return player.ultimate?.glyph ?? player.ultimateGlyph;
    const name = slot === 'attack' && player.heavy.charging ? 'heavy' : slot;
    return player.classDef.skillGlyphs?.[name] ?? CONFIG.skillCluster.icons[slot].glyph;
  }

  slots(player) {
    return Object.entries(this.icons).filter(([slot]) => (slot !== 'skill' || player.pathSkill) && (slot !== 'ultimate' || player.ultimate));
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

  skillCooldown(skill, clock) {
    if (!skill || skill.cooldownRemaining(clock) <= 0) return null;
    return { remaining: skill.cooldownRemaining(clock), progress: skill.cooldownProgress(clock) };
  }

  extraUses(skill, clock) {
    const extra = skill?.extraUses(clock);
    if (!extra) return {};
    const { count, left, share, closing } = extra;
    return { pips: { count, filled: left, gap: CONFIG.skillCluster.heavy.ring.gap }, ring: { ready: true, color: skill.settings.color, progress: share }, ...(closing ? { closing } : {}) };
  }

  ultimateCharge({ ultimate }) {
    return ultimate ? { fraction: ultimate.charge, full: ultimate.charged, color: ultimate.settings.colors.deep } : null;
  }

  heavyRing({ heavy, classDef }, clock) {
    const ready = heavy.isReady(clock);
    return { ready, color: heavy.settings.color, remaining: ready ? 0 : heavy.cooldownRemaining(clock), progress: ready ? 1 : heavy.cooldownProgress(clock) };
  }

  update(realDt, player, clock, onReady = () => {}) {
    if (!player) return;
    if (this.icons.attack.update(realDt, player.heavy.isReady(clock))) onReady('heavy');
    this.icons.dash.update(realDt, player.dashCooldownEndsAt === null);
    this.icons.defend.update(realDt, true);
    if (this.icons.heal.update(realDt, player.healSkill.isReady(clock))) onReady('heal');
    if (player.pathSkill && this.icons.skill.update(realDt, player.pathSkill.isReady(clock))) onReady('skill');
    if (player.ultimate && this.icons.ultimate.update(realDt, player.ultimate.isReady(clock))) onReady('ultimate');
  }

  render(ctx, player, clock) {
    const states = this.states(player, clock);
    for (const [slot, icon] of this.slots(player)) icon.render(ctx, SkillCluster.place(slot), this.glyph(slot, player), states[slot]);
  }

  states(player, clock) {
    const stunned = player.isStaggered(clock) ? player.stunColor : null;
    const charge = player.heavy.charging ? { fraction: player.heavy.fraction(clock), full: player.heavy.isFull(clock), color: player.heavy.settings.color } : null;
    const row = player.rowMarks;
    const gray = row !== null;
    return {
      attack: { stunned, mark: row?.attack, charge, ring: this.heavyRing(player, clock) },
      dash: { stunned, gray, charge: player.dashFill?.(clock) ?? null, cooldown: this.dashCooldown(player, clock), pips: { count: CONFIG.dash.charges, filled: player.dashCharges } },
      defend: { stunned, gray, stance: CONFIG.defend.stanceLockEnabled && player.inStance(clock) },
      skill: row ? { stunned, mark: row.skill } : { stunned, cooldown: this.skillCooldown(player.pathSkill, clock), ...this.extraUses(player.pathSkill, clock) },
      ultimate: player.ultimate?.lastState?.(clock) ?? { stunned, locked: player.ultimate ? !player.ultimate.isReady(clock) : false, charge: this.ultimateCharge(player), cooldown: this.skillCooldown(player.ultimate, clock) },
      heal: { stunned, cooldown: this.healCooldown(player, clock) },
    };
  }
}
