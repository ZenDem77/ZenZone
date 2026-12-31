import { CONFIG } from '../../data/config.js';
import { DAGGER_WIRE_ART } from '../../data/dagger/wire.js';
import { SpeedSense } from '../dagger/SpeedSense.js';
import { DaggerArt } from '../../effects/dagger/DaggerArt.js';
import { SkyStrike } from '../../effects/dagger/SkyStrike.js';
import { WireAura } from '../../effects/dagger/WireAura.js';
import { WireTrail } from '../../effects/dagger/WireTrail.js';
import { SeededRandom } from '../../render/SeededRandom.js';
import { LevelSystem } from '../../systems/LevelSystem.js';
import { StatusSystem } from '../../systems/StatusSystem.js';
import { ClassPassive } from './ClassPassive.js';

const { strike: STRIKE, trail: TRAIL, view: VIEW, fade: FADE, end: END, crackle: CRACKLE, color: COLOR } = DAGGER_WIRE_ART;
const EPSILON = CONFIG.loop.timeEpsilon;

export class LiveWire extends ClassPassive {
  constructor(settings, player) {
    super(settings, player);
    this.aura = new WireAura(player);
    this.trail = new WireTrail(player);
    this.speed = new SpeedSense(player);
    this.random = new SeededRandom(811);
    this.reset();
  }

  reset() {
    this.active = false;
    this.heldSince = null;
    this.gathered = 0;
    this.beganAt = -Infinity;
    this.endsAt = -Infinity;
    this.fadesAt = -Infinity;
    this.wide = 0;
    this.crackleAt = Infinity;
    this.aura.reset();
    this.trail.clear();
    this.speed.reset();
  }

  get bonus() {
    return this.active ? this.settings.bonus : 0;
  }

  get gone() {
    return this.active || this.fadesAt > -Infinity;
  }

  get viewScale() {
    return 1 - (1 - VIEW.zoom) * this.wide * this.wide * (3 - 2 * this.wide);
  }

  bodyShare(clock) {
    const left = this.fadesAt - clock;
    return left > 0 ? 1 - (1 - FADE.body) * Math.min(1, left / FADE.back) : 1;
  }

  hides(enemy) {
    return this.gone && !enemy.hunts && !enemy.fearless;
  }

  press(clock) {
    if (!this.active) this.heldSince = clock;
  }

  busy(clock, world) {
    const { player } = this;
    if (player.captor || player.domain || player.heavy.charging || player.inStance(clock)) return true;
    return clock < player.nextAttackAt - EPSILON || LevelSystem.battleLock(player, world, clock) !== null;
  }

  listen(clock, input, world) {
    if (this.active || this.heldSince === null) return;
    if (!input.isDown('Mouse2')) this.heldSince = null;
    else if (this.busy(clock, world)) this.heldSince = clock;
    this.gathered = this.heldSince === null ? 0 : Math.min(1, (clock - this.heldSince) / this.settings.hold);
    if (this.gathered >= 1 - EPSILON) this.call(clock, world);
  }

  call(clock, world) {
    const { player, settings } = this;
    Object.assign(this, { active: true, heldSince: null, gathered: 0, beganAt: clock, endsAt: clock + settings.lasts, fadesAt: -Infinity, crackleAt: clock + settings.hold });
    this.aura.strike();
    world.effects.add(new SkyStrike(player, world.camera.visibleBounds().top, { seed: DaggerArt.seed() }));
    world.effects.sparks(player.x, player.y, COLOR, STRIKE.sparks);
    world.playHeavyImpact(STRIKE.feel);
    world.camera.zoomPunch(STRIKE.zoom);
    world.sound(settings.call.sound);
    player.body.play('call', clock, player.body.facing);
    player.scroll?.onWireRun();
  }

  exposed(clock) {
    const { player } = this;
    return player.lastCombatAt > this.beganAt || player.heavy.charging || player.isStaggered(clock) || Boolean(player.captor || player.domain);
  }

  tick(clock, world) {
    this.speed.step(this.active, world, this.settings.run);
    if (this.player.isStaggered(clock)) Object.assign(this, { heldSince: null, gathered: 0 });
    if (!this.active) {
      if (clock >= this.fadesAt - EPSILON || this.exposed(clock)) this.fadesAt = -Infinity;
      return;
    }
    if (this.exposed(clock)) this.end(clock, world);
    else if (clock >= this.endsAt - EPSILON) this.fade(clock, world);
    else if (clock >= this.crackleAt) this.snap(clock, world);
  }

  snap(clock, world) {
    this.crackleAt = clock + this.random.range(...CRACKLE.every) / (this.trail.moving ? CRACKLE.moving : 1);
    world.sound(this.settings.crackle.sound);
  }

  stop(clock, world) {
    this.fadesAt = -Infinity;
    if (this.active) this.end(clock, world);
  }

  fade(clock, world) {
    this.end(clock, world);
    this.fadesAt = clock + this.settings.fade.lasts;
  }

  end(clock, world) {
    const { player, settings } = this;
    this.active = false;
    this.endsAt = -Infinity;
    player.drainDashes(clock);
    world.sound(settings.end.sound);
    world.effects.sparks(player.x, player.y, COLOR, END.sparks);
  }

  live(realDt, clock, world) {
    this.aura.update(realDt, this.active, this.gathered);
    this.wide = this.active ? Math.min(1, this.wide + realDt / VIEW.out) : Math.max(0, this.wide - realDt / VIEW.back);
    this.speed.live(realDt, this.active);
    const turned = this.trail.update(realDt, clock, this.active);
    if (turned) world.effects.fanSparks(this.player.x, this.player.y, this.trail.heading, COLOR, TRAIL.sparks);
  }

  heldSound() {
    const { gather, aura } = this.settings;
    if (this.active) return { name: aura.name, level: 1 };
    return this.aura.gathering ? { name: gather.name, level: gather.least + (1 - gather.least) * this.gathered } : null;
  }

  fill(clock) {
    if (this.active) return { fraction: Math.max(0, (this.endsAt - clock) / this.settings.lasts), full: false, color: COLOR };
    return this.gathered > 0 ? { fraction: this.gathered, full: false, color: COLOR } : null;
  }

  renderUnder(ctx, clock) {
    this.trail.render(ctx, clock);
    this.speed.renderBody(ctx, clock);
    this.aura.renderUnder(ctx, clock);
  }

  renderOver(ctx, clock) {
    this.aura.renderOver(ctx, clock);
  }

  status(clock) {
    const { bonus, lasts, fade } = this.settings;
    if (this.active) return StatusSystem.timed('liveWire', this.endsAt, lasts, clock, { bonus });
    return StatusSystem.timed('liveWireFade', this.fadesAt, fade.lasts, clock);
  }
}
