import { CONFIG } from '../data/config.js';
import { Enemy } from './Enemy.js';
import { Projectile } from './Projectile.js';
import { DamageSystem } from '../systems/DamageSystem.js';

export class Boss extends Enemy {
  constructor(x, y, scale = 1, defenseScale = 1) {
    const settings = CONFIG.boss;
    const defense = settings.defense * defenseScale;
    const tier = {
      name: settings.name,
      sides: settings.sides,
      radius: settings.radius,
      color: settings.color,
      hp: { base: Math.round(DamageSystem.compensatedHp(settings.hp * scale, settings.defense, defense)), perLevel: 0 },
      damage: { base: settings.damage * scale, perLevel: 0 },
      defense,
      moveSpeed: settings.moveSpeed,
      windups: settings.windups,
      recovery: settings.recovery,
      detectionRange: Infinity,
      exp: 0,
    };
    super('boss', tier, Math.round(settings.level * scale), x, y, settings.behavior);
    this.settings = settings;
    this.showsHpBar = false;
    this.lastAttackKey = null;
    this.normalsSinceRed = 0;
    this.redsSinceGold = 0;
  }

  planAttack() {
    this.attackStyle = null;
    this.attackType = 'normal';
    this.brain?.resetPlan();
  }

  attackSettings() {
    if (this.attackType === 'gold' && this.attackStyle === 'slash') return this.behavior.goldSlash;
    if (this.attackType === 'gold' && this.attackStyle === 'projectile') return this.behavior.goldProjectile;
    return this.behavior[this.attackStyle];
  }

  projectileSpeed() {
    return this.attackSettings().speed;
  }

  tooCloseForColoredProjectile() {
    return false;
  }

  choosePlan(distance) {
    this.selectAttack(distance);
    return this.attackStyle;
  }

  goldStyleFor(distance) {
    return distance < this.settings.goldCloseRange ? 'slash' : 'projectile';
  }

  selectAttack(distance) {
    this.attackType = this.pickType(distance);
    this.attackStyle = this.pickStyle(this.attackType, distance);
  }

  pickType(distance) {
    const { typeWeights, redGuaranteeAfterNormals, goldGuaranteeAfterReds } = this.settings;
    if (this.redsSinceGold >= goldGuaranteeAfterReds) return 'gold';
    const goldRepeats = `gold-${this.goldStyleFor(distance)}` === this.lastAttackKey;
    const options = Object.entries(typeWeights).filter(([type]) => !(type === 'gold' && goldRepeats));
    const rolled = this.weightedPick(options);
    if (this.normalsSinceRed >= redGuaranteeAfterNormals && rolled !== 'gold') return 'red';
    return rolled;
  }

  pickStyle(type, distance) {
    if (type === 'gold') return this.goldStyleFor(distance);
    const pool = this.settings.attackPool[type];
    const fresh = pool.filter((style) => `${type}-${style}` !== this.lastAttackKey);
    const choices = fresh.length ? fresh : pool;
    return choices[Math.floor(Math.random() * choices.length)];
  }

  weightedPick(entries) {
    const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
    let roll = Math.random() * total;
    for (const [value, weight] of entries) {
      roll -= weight;
      if (roll < 0) return value;
    }
    return entries[entries.length - 1][0];
  }

  beginWindup(options = {}) {
    super.beginWindup(options);
    if (options.feint) return;
    this.lastAttackKey = `${this.attackType}-${this.attackStyle}`;
    if (this.attackType === 'normal') this.normalsSinceRed++;
    if (this.attackType === 'red') {
      this.normalsSinceRed = 0;
      this.redsSinceGold++;
    }
    if (this.attackType === 'gold') this.redsSinceGold = 0;
  }

  fireProjectile(world) {
    const settings = this.attackSettings();
    const count = settings.count ?? 1;
    const spread = ((settings.spreadDegrees ?? 0) * Math.PI) / 180;
    for (let i = 0; i < count; i++) {
      const angle = this.angle + (i - (count - 1) / 2) * spread;
      world.projectiles.push(new Projectile({
        x: this.x + Math.cos(angle) * this.radius,
        y: this.y + Math.sin(angle) * this.radius,
        angle,
        speed: settings.speed,
        radius: settings.radius,
        lifetime: settings.range / settings.speed,
        owner: this,
        hits: 'player',
        color: this.tier.color,
        attackType: this.attackType,
      }));
    }
  }
}
