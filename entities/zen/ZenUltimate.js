import { Easing } from '../../cinematics/Easing.js';
import { CONFIG } from '../../data/config.js';
import { OMEN, ZEN_ULTIMATE_TEXT } from '../../data/zenUltimate.js';
import { OmenArt } from '../../render/zen/OmenArt.js';
import { DamageSystem } from '../../systems/DamageSystem.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { RisingText } from '../../ui/RisingText.js';
import { ZenSkill } from './ZenSkill.js';

export class ZenUltimate extends ZenSkill {
  constructor(boss, settings) {
    super(boss, settings);
    this.charge = 0;
    this.used = false;
    this.ready = false;
    this.waitingSince = null;
    this.tally = null;
    this.heldAt = -Infinity;
  }

  get casting() {
    return this.boss.script?.name === 'worldEnd';
  }

  get full() {
    return this.charge >= 1 - CONFIG.loop.timeEpsilon;
  }

  get due() {
    const { half, last } = this.settings.when;
    const left = this.boss.hp / this.boss.maxHp;
    return !this.used && (left <= last || (left <= half && this.full));
  }

  get pending() {
    return this.ready && this.due && !this.casting;
  }

  gain(hits) {
    this.charge = Math.min(1, this.charge + hits / this.settings.meter.hits);
  }

  drain(hits) {
    this.charge = Math.max(0, this.charge - hits / this.settings.meter.hits);
  }

  watch(world) {
    const { boss, tally, full } = this;
    const { meter } = this.settings;
    const { defends, dodges } = world.player.counters;
    this.ready = world.worldEndReady === true;
    this.wait(world);
    this.tally = { parry: defends, dodge: dodges.red + dodges.gold, surge: boss.surgesBroken, full };
    if (!tally || this.used || this.casting) return;
    ['parry', 'dodge', 'surge'].forEach((kind) => this.drain((this.tally[kind] - tally[kind]) * meter[kind]));
    if (full && !tally.full) world.sound('worldsTouch', { at: boss });
  }

  wait(world) {
    if (this.ready || !this.due || !world.worldEndPromised) {
      this.waitingSince = null;
      return;
    }
    this.waitingSince ??= this.boss.time;
    if (this.boss.time - this.waitingSince >= this.settings.when.patience) world.hurryWorldEnd();
  }

  absorb(amount, clock, world) {
    const { boss, used, settings } = this;
    return used || !world?.worldEndPromised ? amount : Math.min(amount, Math.max(0, boss.hp - boss.maxHp * settings.when.floor));
  }

  hasRoom(world) {
    const { player, game } = world;
    const free = player.alive && !player.captor && !player.forcedMove && !player.isStaggered(game.clock);
    return free && this.boss.isQuiet(world) && Object.values(this.boss.skills).every((skill) => skill === this || !skill.pending);
  }

  begin(world) {
    if (!this.pending || world.skyWaits || !this.hasRoom(world)) return false;
    const { boss } = this;
    boss.brain.interrupted();
    boss.knockback = null;
    boss.moveId = null;
    boss.move = { face: this.settings.warning.face };
    boss.startScript('worldEnd', world);
    world.sound('worldOmen', { at: boss });
    return true;
  }

  run(dt, clock, world) {
    const { boss } = this;
    const { warning, spots } = this.settings;
    boss.glideTo(spots.zen, dt, warning.glide);
    boss.brain.turnFacing(world.player, dt);
    if (world.player.alive && boss.scriptTime < warning.duration) world.warnOfWorldEnd(boss.scriptTime);
    if (boss.scriptTime < warning.duration || world.cinematic || !world.player.alive) return;
    world.player.seize(this);
    world.startWorldEnd(this);
  }

  abandon(world) {
    this.boss.finishScript();
    world.player.letGo(this);
  }

  land(parried, world) {
    const { boss, settings } = this;
    const { player, game: { clock } } = world;
    this.used = true;
    this.charge = 0;
    world.projectiles = [];
    boss.hazards = [];
    boss.finishScript();
    Object.assign(boss, settings.spots.zen);
    player.relocate(settings.spots.player);
    player.letGo(this);
    boss.faceToward(player);
    boss.brain.refocus(player);
    player.aimAt(world.camera.screenToWorld(world.game.input.mouse));
    const spared = parried || player.hp > player.maxHp * settings.mercy;
    const damage = DamageSystem.deal(boss, player, { attackType: 'ultimate', multiplier: (parried ? settings.parry : settings.hit).share, leaves: spared ? 1 : 0, clock, world });
    world.healthBar.impact((player.hp + damage) / player.maxHp, CONFIG.feel.goldImpact.hpBar);
    if (!player.alive) {
      world.startDying();
      return damage;
    }
    if (parried) this.hold(clock, world);
    else boss.catchBreath(settings.hit.opening);
    boss.expression.snap(player);
    return damage;
  }

  hold(clock, world) {
    this.heldAt = this.boss.time;
    world.player.rewardDefense(clock, world);
    this.boss.reel(this.settings.parry.stun);
  }

  render(ctx) {
    if (!this.casting) return;
    const { boss, settings } = this;
    OmenArt.render(ctx, boss, Easing.clamp01(boss.scriptTime / settings.warning.duration), boss.scriptTime);
  }

  renderLabels(ctx, world) {
    const { boss, settings } = this;
    const { simpleMode } = world.game.tutorialProgress;
    const { held, line } = OMEN;
    const { player } = world;
    RisingText.render(ctx, TutorialText.pick(ZEN_ULTIMATE_TEXT.held, simpleMode), player.x, player.y - held.lift, boss.time - this.heldAt, held);
    if (!this.casting) return;
    OmenArt.line(ctx, TutorialText.pick(ZEN_ULTIMATE_TEXT.line, simpleMode), Easing.clamp01(boss.scriptTime / settings.warning.duration), Easing.clamp01(boss.scriptTime / line.fade));
  }
}
