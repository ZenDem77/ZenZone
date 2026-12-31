import { CONFIG } from '../../data/config.js';
import { FrostArt } from '../../render/bosses/FrostArt.js';
import { CombatSystem } from '../../systems/CombatSystem.js';
import { DungeonBoss } from './DungeonBoss.js';
import { FrostPatch } from './FrostPatch.js';
import { GroundHazard } from './GroundHazard.js';
import { IcePillar } from './IcePillar.js';

export class Terence extends DungeonBoss {
  constructor(...parameters) {
    super(...parameters);
    this.pillars = null;
    this.nextIcicleAt = Infinity;
    this.cued = false;
  }

  update(dt, clock, world) {
    if (!this.pillars) this.raisePillars(world, this.caller ? 0 : this.kit.pillars.spots.length);
    this.pillars.forEach((pillar) => { pillar.age += dt; });
    super.update(dt, clock, world);
  }

  raisePillars(world, wanted) {
    const standing = this.pillars ?? [];
    const free = this.kit.pillars.spots.filter(([x, y]) => !standing.some(({ center }) => center.x === x && center.y === y));
    const { player } = world;
    free.sort((a, b) => Math.hypot(b[0] - player.x, b[1] - player.y) - Math.hypot(a[0] - player.x, a[1] - player.y));
    const raised = free.slice(0, Math.max(0, wanted - standing.length)).map(([x, y]) => new IcePillar(x, y));
    if (this.pillars) raised.forEach(({ center }) => world.sound('pillarRise', { at: center }));
    this.setPillars(world, [...standing, ...raised]);
  }

  setPillars(world, pillars) {
    const previous = this.pillars ?? [];
    this.pillars = pillars;
    world.map.obstacles = [...world.map.obstacles.filter((rect) => !previous.includes(rect)), ...pillars];
    world.pathfinding.refresh();
  }

  onDefeated(world) {
    this.setPillars(world, []);
  }

  addFrost(x, y) {
    if (this.caller) return;
    const { max } = this.kit.frost;
    const patches = this.hazards.filter((hazard) => hazard instanceof FrostPatch);
    if (patches.length >= max) this.hazards = this.hazards.filter((hazard) => hazard !== patches[0]);
    this.hazards.push(new FrostPatch(x, y));
  }

  strike(clock, world) {
    const breathes = this.move === this.moves.breath;
    super.strike(clock, world);
    if (!breathes) return;
    this.kit.frost.breath.forEach(([reach, turn]) => {
      const angle = this.angle + (turn * Math.PI) / 180;
      this.addFrost(this.x + Math.cos(angle) * (this.radius + reach), this.y + Math.sin(angle) * (this.radius + reach));
    });
  }

  icicles(world) {
    const { count, ring, gap } = this.kit.icicles;
    const { x, y } = this.quarry(world);
    const from = Math.random() * Math.PI * 2;
    const volley = {};
    for (let index = 0; index < count; index++) {
      const angle = from + (index / (count - 1)) * Math.PI * 2;
      const reach = index === 0 ? 0 : ring;
      this.dropIcicle(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach, index * gap, volley);
    }
  }

  dropIcicle(x, y, wait, volley = {}) {
    const { radius, delay } = this.kit.icicles;
    this.hazards.push(new GroundHazard(this, { x, y, radius, delay: delay + wait, type: 'normal', volley, sound: 'iceCrash', drawLanded: FrostArt.icicle, onLand: () => this.addFrost(x, y) }));
  }

  get freezeProgress() {
    const { glide, channel } = this.kit.freeze;
    return this.script?.name === 'freeze' ? Math.min(1, Math.max(0, (this.scriptTime - glide) / channel)) : 0;
  }

  onScriptStart(name, world) {
    if (name !== 'freeze') return;
    this.cued = false;
    this.nextIcicleAt = this.combined ? this.time + this.kit.freeze.glide + this.kit.freeze.icicleEvery : Infinity;
    this.raisePillars(world, this.kit.pillars.least);
    world.sound('freezeGather', { at: this });
  }

  runScript(dt, clock, world) {
    const { glide, channel, icicleEvery } = this.kit.freeze;
    const { center } = world.map;
    if (this.scriptTime < glide) {
      this.glideTo(center, dt, glide);
      return;
    }
    Object.assign(this, center);
    const remaining = glide + channel - this.scriptTime;
    if (this.time >= this.nextIcicleAt && remaining > icicleEvery) {
      this.nextIcicleAt += icicleEvery;
      const { x, y } = this.quarry(world);
      this.dropIcicle(x, y, 0);
    }
    if (!this.cued && remaining <= CONFIG.combat.flashDuration) {
      this.cued = true;
      world.sound('redCue', { at: this });
    }
    if (remaining > 0) return;
    this.release(clock, world);
    if (this.state === 'busy') this.finishScript();
  }

  shelterFor(player, world) {
    return this.pillars.find((pillar) => world.pathfinding.segmentHitsRect(this, player, pillar, 0)) ?? null;
  }

  release(clock, world) {
    const { player } = world;
    const { shake } = CONFIG.combat.blue.blast;
    const pillar = this.shelterFor(player, world);
    world.sound('freezeBlast', { at: this });
    world.camera.shake(shake);
    world.effects.ring(this.x, this.y, '#ffffff', CONFIG.combat.blue.blast.ring);
    if (pillar) {
      const { center } = pillar;
      world.sound('pillarShatter', { at: center });
      world.effects.sparks(center.x, center.y, this.kit.pillars.top, this.kit.pillars.burst);
      this.setPillars(world, this.pillars.filter((other) => other !== pillar));
      return;
    }
    if (player.alive) CombatSystem.resolveHit(this, player, { attackType: 'red', clock, world });
  }

  renderScript(ctx) {
    this.pillars?.forEach((pillar) => pillar.render(ctx));
    if (this.freezeProgress > 0) FrostArt.freeze(ctx, this);
  }

  renderLabels(ctx, simple, camera) {
    super.renderLabels(ctx, simple);
    if (this.freezeProgress > 0) FrostArt.shelterLabels(ctx, this, simple, camera);
  }
}
