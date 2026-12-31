import { CONFIG } from '../../data/config.js';
import { CueRing } from '../../ui/CueRing.js';
import { CombatSystem } from '../../systems/CombatSystem.js';
import { SunArt } from '../../render/bosses/SunArt.js';
import { DungeonBoss } from './DungeonBoss.js';

export class Frank extends DungeonBoss {
  constructor(...parameters) {
    super(...parameters);
    this.beamAngle = 0;
    this.beamTurn = 1;
    this.beamLengths = [0, 0];
    this.beamHitAt = -Infinity;
    this.nextFlareAt = Infinity;
  }

  get burrowed() {
    return this.script?.name === 'dive' || (this.state === 'windup' && this.move === this.moves.erupt);
  }

  get intangible() {
    return this.burrowed;
  }

  isInvincible(clock) {
    return this.burrowed || super.isInvincible(clock);
  }

  get beamsLive() {
    const { glide, warn } = this.kit.hands;
    return this.script?.name === 'hands' && this.scriptTime >= glide + warn;
  }

  get soundBeds() {
    const beds = super.soundBeds;
    if (this.beamsLive) beds.push('sunBeamBurn');
    if (this.script?.name === 'dive') beds.push('sandDig');
    return beds;
  }

  onScriptStart(name, world) {
    if (name === 'dive') world.sound('sunDive', { at: this });
    if (name !== 'hands') return;
    const { glide, warn, flareEvery } = this.kit.hands;
    const { center } = world.map;
    const { x, y } = this.quarry(world);
    this.beamAngle = Math.atan2(y - center.y, x - center.x) + Math.PI / 2;
    this.beamTurn = Math.random() < 0.5 ? 1 : -1;
    this.nextFlareAt = this.combined ? this.time + glide + warn + flareEvery : Infinity;
    this.beamsHeard = false;
    this.turnHeard = false;
    world.sound('sunCharge', { at: this });
  }

  runScript(dt, clock, world) {
    if (this.script.name === 'dive') this.updateDive(dt, world);
    else this.updateHands(dt, clock, world);
  }

  updateDive(dt, world) {
    const { sink, speed, maxTime, close } = this.kit.dive;
    if (this.scriptTime < sink) return;
    const quarry = this.quarry(world);
    const distance = Math.hypot(quarry.x - this.x, quarry.y - this.y);
    if (distance > close && this.scriptTime < sink + maxTime) {
      const share = Math.min(distance, speed * dt) / distance;
      this.x += (quarry.x - this.x) * share;
      this.y += (quarry.y - this.y) * share;
      return;
    }
    this.script = null;
    this.perform('erupt', 0, world);
  }

  strike(clock, world) {
    const erupts = this.move === this.moves.erupt;
    super.strike(clock, world);
    if (!erupts) return;
    const { eruption, sparks, shake, dust } = this.kit.dive;
    world.effects.ring(this.x, this.y, dust, eruption);
    world.effects.sparks(this.x, this.y, dust, sparks);
    world.camera.shake(shake);
  }

  trackTarget(player, dt, world) {
    if (!this.burrowed) super.trackTarget(player, dt, world);
  }

  beamSpeed() {
    const { glide, warn, time, speed, enragedSpeed, turnAt, turnPause } = this.kit.hands;
    if (this.phase < 2) return speed;
    const half = glide + warn + time * turnAt;
    const past = this.scriptTime - half;
    if (past >= 0 && past < turnPause) return 0;
    return past < 0 ? enragedSpeed : -enragedSpeed;
  }

  updateHands(dt, clock, world) {
    const { glide, warn, time, flareEvery } = this.kit.hands;
    if (this.scriptTime < glide) {
      this.glideTo(world.map.center, dt, glide);
      return;
    }
    Object.assign(this, world.map.center);
    this.beamLengths = [0, Math.PI].map((turn) => this.beamReach(this.beamAngle + turn, world));
    if (!this.beamsLive) return;
    if (!this.beamsHeard) {
      this.beamsHeard = true;
      world.sound('sunIgnite', { at: this });
    }
    if (!this.turnHeard && this.beamSpeed() === 0) {
      this.turnHeard = true;
      world.sound('sunTurn', { at: this });
    }
    this.beamAngle += this.beamTurn * this.beamSpeed() * dt;
    this.burn(clock, world);
    if (this.time >= this.nextFlareAt) {
      this.nextFlareAt += flareEvery;
      this.moveId = 'flares';
      this.move = this.moves.flares;
      this.angle = Math.random() * Math.PI * 2;
      this.attackVoice('enemyShot', world);
      this.fireProjectile(world);
    }
    if (this.state === 'busy' && this.scriptTime >= glide + warn + time) this.finishScript();
  }

  beamReach(angle, world) {
    const { length, step } = this.kit.hands;
    for (let reach = this.radius; reach < length; reach += step) {
      if (world.map.blocksCircle({ x: this.x + Math.cos(angle) * reach, y: this.y + Math.sin(angle) * reach, radius: 1 })) return reach;
    }
    return length;
  }

  burn(clock, world) {
    const { width, hitGap, share } = this.kit.hands;
    const { player } = world;
    if (!player.alive || this.time < this.beamHitAt + hitGap) return;
    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const touches = this.beamLengths.some((length, index) => {
      const angle = this.beamAngle + index * Math.PI;
      const along = dx * Math.cos(angle) + dy * Math.sin(angle);
      const across = Math.abs(dy * Math.cos(angle) - dx * Math.sin(angle));
      return along > 0 && along < length + player.radius && across < width / 2 + player.radius;
    });
    if (!touches) return;
    const { outcome } = CombatSystem.resolveHit(this, player, { attackType: 'normal', clock, world, multiplier: share });
    if (outcome === 'hit') this.beamHitAt = this.time;
  }

  render(ctx, clock) {
    if (!this.burrowed) {
      super.render(ctx, clock);
      return;
    }
    const sunk = this.script ? Math.min(1, this.scriptTime / this.kit.dive.sink) : 1;
    if (sunk < 1) {
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.scale(1 - sunk * 0.95, 1 - sunk * 0.95);
      ctx.translate(-this.x, -this.y);
      super.render(ctx, clock);
      ctx.restore();
    }
    SunArt.mound(ctx, this, sunk);
    if (this.isFlashing()) CueRing.render(ctx, this.x, this.y, this.radius, CONFIG.theme.telegraph.gold, this.cueRemaining());
  }

  renderScript(ctx) {
    if (this.script?.name === 'hands' && this.scriptTime >= this.kit.hands.glide) SunArt.beams(ctx, this);
  }
}
