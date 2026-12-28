import { BLOOD } from '../../data/reaper/blood.js';
import { SCYTHE_HEAVY } from '../../data/reaper/combat.js';
import { ReaperArt } from '../../effects/reaper/ReaperArt.js';
import { CombatSystem } from '../../systems/CombatSystem.js';
import { WoundSystem } from '../../systems/WoundSystem.js';
import { TargetLock } from '../../systems/TargetLock.js';

const GOLDEN = 2.399963;

export class Drink {
  constructor(player, phase, { hits, multiplier }, clock, world) {
    const { reachTarget, aimDistance, land } = SCYTHE_HEAVY;
    const shape = player.heavy.settings.phases[phase];
    const wild = player.isWild(clock);
    Object.assign(this, { player, phase, shape, wild, hits });
    this.full = phase === player.heavy.settings.phases.length - 1;
    this.share = multiplier / hits;
    this.area = wild ? shape.wildArea : shape.area;
    this.startedAt = clock;
    this.endsAt = clock + shape.gone;
    this.left = false;
    const { target } = player.lock;
    this.target = target && TargetLock.gap(player, target) <= reachTarget ? target : null;
    const reach = this.target ? 0 : player.freeDistance({ x: Math.cos(player.aimAngle), y: Math.sin(player.aimAngle) }, aimDistance, world);
    this.spot = this.target ? { x: this.target.x, y: this.target.y } : { x: player.x + Math.cos(player.aimAngle) * reach, y: player.y + Math.sin(player.aimAngle) * reach };
    this.landing = this.target ? player.landingBehind(this.target, world, land) : this.spot;
    this.done = 0;
    this.lines = [];
    this.struck = false;
    this.healed = false;
    this.owed = BLOOD.marks[phase - 1].share;
    this.owes = this.owed;
    this.turn = player.aimAngle;
  }

  get waits() {
    return Boolean(this.shape.eye) && !this.left;
  }

  isGone(clock) {
    return clock < this.endsAt;
  }

  get center() {
    if (this.target?.alive) this.spot = { x: this.target.x, y: this.target.y };
    return this.spot;
  }

  update(clock, world) {
    const { gone } = this.shape;
    if (!this.left && (!this.shape.eye || clock > this.startedAt)) this.leave(world);
    while (this.done < this.hits && clock >= this.startedAt + (gone * (this.done + 0.7)) / this.hits) this.cut(clock, world);
  }

  leave(world) {
    this.left = true;
    ReaperArt.vanish(this.player, this, world);
    world.sound(this.shape.sound);
  }

  victims(world) {
    const { x, y } = this.center;
    return world.enemies.filter((enemy) => enemy.alive && CombatSystem.circlesOverlap({ x, y, radius: this.area }, enemy));
  }

  cut(clock, world) {
    const { player, done, hits } = this;
    const { cut, others, heal } = SCYTHE_HEAVY;
    const last = done === hits - 1;
    const angle = this.turn + done * GOLDEN;
    this.done++;
    const enemies = this.victims(world);
    const main = enemies.includes(this.target) ? this.target : CombatSystem.leaders(enemies)[0];
    world.sound('drinkCut', { at: this.spot, pitch: 1 + done * cut.pitch });
    ReaperArt.drinkCut(this, enemies, angle, last, world);
    const wounded = enemies.some((enemy) => WoundSystem.isOpen(enemy));
    let landed = false;
    for (const enemy of enemies) {
      const result = this.fan(world, () => CombatSystem.resolveHit(player, enemy, { attackType: 'heavy', clock, world, multiplier: this.share * (enemy === main ? 1 : others), direction: { x: Math.cos(angle), y: Math.sin(angle) } }));
      landed ||= result.outcome === 'hit';
    }
    this.owes -= player.blood.drink(player, this.owed / hits);
    if (landed) {
      this.struck = true;
      world.playHeavyImpact({ hitStop: cut.stop, shake: player.quake(cut.shake, clock) });
      world.camera.kick?.({ x: Math.cos(angle), y: Math.sin(angle) }, cut.kick);
    }
    if (!landed || !wounded || this.healed) return;
    this.healed = true;
    player.heal(player.maxHp * heal);
  }

  fan(world, strike) {
    const { damageNumbers } = world;
    if (!damageNumbers?.fanned) return strike();
    return damageNumbers.fanned({ index: this.done - 1, count: this.hits }, strike);
  }

  end(clock, world) {
    this.player.blood.drink(this.player, Math.max(0, this.owes));
    this.player.landDrink(this, clock, world);
  }
}
