import { CONFIG } from '../../data/config.js';
import { OrbArt } from '../../render/zen/OrbArt.js';
import { CombatSystem } from '../../systems/CombatSystem.js';
import { RallyOrb } from './RallyOrb.js';
import { ZenSkill } from './ZenSkill.js';

export class Rally extends ZenSkill {
  constructor(boss, settings) {
    super(boss, settings);
    this.orb = null;
    this.returnsLeft = 0;
    this.swungAt = -Infinity;
  }

  get pending() {
    return Boolean(this.orb?.alive) && !this.orb.loose && this.world.projectiles.includes(this.orb);
  }

  strike(clock, world) {
    const { boss, settings } = this;
    this.world = world;
    this.returnsLeft = settings.returns[boss.phase - 1];
    this.orb = new RallyOrb(this, world.player);
    this.swungAt = boss.time;
    world.projectiles.push(this.orb);
    boss.attackVoice('rally', world);
    boss.startScript('rally', world);
  }

  run(dt, clock, world) {
    this.boss.brain.turnFacing(world.player, dt);
    if (!this.pending) this.boss.finishScript();
  }

  meet(clock, world) {
    const { boss, orb } = this;
    if (boss.script?.name !== 'rally' || this.returnsLeft <= 0) {
      this.lose(clock, world);
      return;
    }
    this.returnsLeft--;
    this.swungAt = boss.time;
    boss.startSquash(boss.angle, CONFIG.combat.stun.onset.squash);
    world.sound('orbReturn', { at: boss, pitch: orb.pitch });
    world.effects.sparks(orb.x, orb.y, CONFIG.theme.telegraph.gold, CONFIG.feel.sparks);
    orb.flyTo(world.player);
  }

  lose(clock, world) {
    const { boss, orb } = this;
    const { multiplier, stun } = this.settings.win;
    const { player } = world;
    orb.burst(world);
    world.sound('rallyWon', { at: boss });
    world.playHeavyImpact({ hitStop: CONFIG.feel.hitStop.defend, shake: CONFIG.combat.blue.shatter.shake });
    player.showFeedback('Rally won!', CONFIG.theme.telegraph.gold, clock);
    CombatSystem.resolveHit(player, boss, { attackType: 'parry', clock, world, multiplier });
    if (boss.alive) boss.reel(stun);
  }

  renderWindup(ctx) {
    OrbArt.gather(ctx, this.boss, this.settings);
  }

  render(ctx) {
    OrbArt.swing(ctx, this.boss, this.boss.time - this.swungAt);
  }
}
