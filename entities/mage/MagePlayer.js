import { CONFIG } from '../../data/config.js';
import { ELEMENTS } from '../../data/mage/elements.js';
import { PageSwirl } from '../../effects/mage/PageSwirl.js';
import { ElementSigns } from '../../render/ElementSigns.js';
import { CombatSystem } from '../../systems/CombatSystem.js';
import { ElementSystem } from '../../systems/ElementSystem.js';
import { CasterPlayer } from '../CasterPlayer.js';
import { ArcaneBurst } from './ArcaneBurst.js';
import { Book } from './Book.js';
import { ChainLightning } from './ChainLightning.js';
import { DeepFreeze } from './DeepFreeze.js';
import { ElementBolt } from './ElementBolt.js';

const HEAVIES = { arcane: ArcaneBurst, fire: ChainLightning, water: DeepFreeze };

export class MagePlayer extends CasterPlayer {
  constructor(classDef, x, y) {
    super(classDef, x, y);
    this.book = new Book();
    this.elements = new ElementSystem(this);
    this.spell = new ArcaneBurst(this);
    this.setLook();
  }

  setPath(path, minorRank) {
    super.setPath(path, minorRank);
    this.elements.clear();
    this.spell = new HEAVIES[this.heavy.settings.element](this);
    this.heavyVisual.classHeavy = this.heavy.settings;
  }

  wearWeapon(style) {
    this.book.wear(style);
  }

  update(dt, clock, input, aimPoint, world) {
    super.update(dt, clock, input, aimPoint, world);
    this.elements.update(dt, clock, world);
    this.spell.update(clock, world);
  }

  updateWeapon(clock, world) {
    if (this.heavy.charging && this.book.charge === 0) world.sound('pageFlutter');
    this.book.charge = this.heavy.charging ? Math.max(0.02, this.heavy.fraction(clock)) : 0;
  }

  attack(clock, world) {
    const element = this.elements.rules;
    const { bolt } = this.attackConfig;
    this.book.strike(clock);
    world.sound(element.bolt.sound);
    world.projectiles.push(new ElementBolt({ ...this.boltSpawn(), angle: this.aimAngle, owner: this, element, settings: this.captor ? { ...bolt, range: bolt.heldRange } : bolt }));
  }

  onBoltHit(target, world) {
    const { bolt } = this.elements.rules;
    if (bolt.hit) world.sound(bolt.hit, { at: target });
    this.elements.add(target, 1, world);
  }

  hitLanded(target, attackType, clock, world) {
    this.passive?.onHit(target, attackType, clock, world);
  }

  onHeavyRelease(clock, world, release) {
    const heavy = this.heavy.settings;
    this.book.strike(clock);
    this.nextAttackAt = Math.max(this.nextAttackAt, clock + heavy.heavyRecovery);
    world.camera.kick({ x: Math.cos(this.aimAngle), y: Math.sin(this.aimAngle) }, heavy.kick);
    this.spell.release(this.landing, release, clock, world);
  }

  onDefendSuccess(attacker, clock, world) {
    const { distance, invincibility, stacks, ghost, ghosts, ring, pages } = this.skillConfig;
    const from = { x: this.x, y: this.y };
    const direction = this.blinkDirection(attacker);
    this.showFeedback('Blink!', CONFIG.theme.telegraph.gold, clock);
    this.guard(clock, invincibility);
    this.move(direction, this.freeDistance(direction, distance, world));
    this.forcedMove = null;
    this.heavy.cooldownEndsAt = clock;
    if (world.enemies.includes(attacker)) this.elements.add(attacker, stacks, world);
    const { colors } = this.elements.rules;
    world.effects.ghost(from.x, from.y, this.radius, this.accent, ghost);
    for (let index = 1; index <= ghosts.count; index++) {
      const share = index / (ghosts.count + 1);
      world.effects.ghost(from.x + (this.x - from.x) * share, from.y + (this.y - from.y) * share, this.radius, this.accent, ghosts);
    }
    world.effects.add(new PageSwirl(from, 1, { ...pages, edge: colors.mid }));
    world.effects.add(new PageSwirl(this, -1, { ...pages, edge: colors.mid }));
    world.effects.ring(this.x, this.y, colors.mid, ring);
    world.sound('mageBlink');
    world.playDefenseFeedback(this, false);
  }

  onForcedMoveProgress() {}

  blinkDirection(attacker) {
    const { x, y } = this.moveInput;
    return x !== 0 || y !== 0 ? { x, y } : CombatSystem.directionBetween(attacker, this);
  }

  resetMotion(options) {
    super.resetMotion(options);
    this.book.reset();
    this.endSpells();
  }

  endSpells() {
    this.elements.clear();
    this.spell.reset();
    this.pathSkill?.reset();
  }

  previewAttack(clock) {
    this.book.strike(clock);
  }

  renderSigns(ctx, clock, world) {
    ElementSigns.render(ctx, world.nearEnemies(), clock, ELEMENTS);
  }

  renderWeaponFront(ctx, clock) {
    this.book.render(ctx, this, clock);
  }
}
