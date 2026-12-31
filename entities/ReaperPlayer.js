import { CONFIG } from '../data/config.js';
import { BLOOD } from '../data/reaper/blood.js';
import { CHAIN_CUTS, CHAIN_INTERVAL, WILD } from '../data/reaper/chains.js';
import { SCYTHE_HOOK } from '../data/reaper/combat.js';
import { COMBO_SIGN } from '../data/reaper/signs.js';
import { TEMPER } from '../data/reaper/temper.js';
import { DrinkVisual } from '../effects/reaper/DrinkVisual.js';
import { ComboSign } from '../effects/reaper/ComboSign.js';
import { ReaperArt } from '../effects/reaper/ReaperArt.js';
import { Comfort } from '../systems/Comfort.js';
import { ClassSystem } from '../systems/ClassSystem.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { TargetLock } from '../systems/TargetLock.js';
import { WoundSystem } from '../systems/WoundSystem.js';
import { Player } from './Player.js';
import { MoonCharge } from './katana/MoonCharge.js';
import { ComboChain } from './reaper/ComboChain.js';
import { Drink } from './reaper/Drink.js';
import { HookSwing } from './reaper/HookSwing.js';
import { ReaperBody } from './reaper/ReaperBody.js';
import { ReaperIcon } from './reaper/ReaperIcon.js';
import { SpilledBlood } from './reaper/SpilledBlood.js';
import { Temper } from './reaper/Temper.js';

const TAU = Math.PI * 2;
const LAST_CUT = 'butchery3';
const EXTRAS = ['scent', 'dread', 'worseAndWorse', 'notDoneYet'];

export class ReaperPlayer extends Player {
  constructor(classDef, x, y) {
    super(classDef, x, y);
    this.blood = new SpilledBlood();
    this.heavy = new MoonCharge(classDef.heavy, this.blood);
    this.heavyVisual = new DrinkVisual();
    this.chain = new ComboChain(classDef.attack);
    this.temper = new Temper(this);
    this.sign = new ComboSign();
    this.body = new ReaperBody(this);
    this.now = -Infinity;
    this.queued = null;
    this.strikes = [];
    this.unlanded = null;
    this.drift = null;
    this.drinking = null;
    this.hooked = null;
    this.perfect = false;
    this.pushed = -1;
    this.previewed = 0;
    this.scroll = null;
    this.scent = null;
    this.dread = null;
    this.worseAndWorse = null;
    this.notDoneYet = null;
  }

  static renderIcon(ctx, id, place) {
    ReaperIcon.render(ctx, id, place);
  }

  get stacks() {
    return { share: this.blood.filled, spends: this.blood.spends, tally: this.worseAndWorse?.count ?? 0 };
  }

  get scythe() {
    return this.body.figure.settings;
  }

  get attackConfig() {
    return this.classDef.attack;
  }

  get woundBonus() {
    return this.pathSkill?.settings.bonus ?? 0;
  }

  setPath(path, minorRank) {
    super.setPath(path, minorRank);
    const [first, second] = ClassSystem.stages(this.classDef, this.path);
    if (first && !second) this.pathSkill = new first.skill.type(ClassSystem.improved(first.skill, first, 'skill', this.minorRank), this);
    if (first) this.pathGlyph = first.skill.glyph;
    if (second?.heavy) this.heavy.settings = { ...this.heavy.settings, ...second.heavy };
    const extras = { ...first?.extras, ...second?.extras };
    for (const id of EXTRAS) {
      if (this[id]?.settings !== extras[id]) this[id] = extras[id] ? new extras[id].type(extras[id], this) : null;
    }
  }

  setLook(id) {
    super.setLook(id);
    this.body?.wear(id);
  }

  midCombo(clock) {
    return super.midCombo(clock) || this.chain.open || this.drinking !== null;
  }

  isWild(clock) {
    return this.ultimate?.isActive?.(clock) ?? false;
  }

  quake(shake, clock) {
    if (!shake || !this.isWild(clock)) return shake;
    return { ...shake, magnitude: Math.min(WILD.most, shake.magnitude * WILD.shake) };
  }

  get lockFull() {
    return this.blood.full;
  }

  update(dt, clock, input, aimPoint, world) {
    if (this.heavy.charging) this.chain.hold(clock);
    if (this.chain.expired(clock)) this.loseChain(clock, world);
    this.now = clock;
    this.temper.update(clock);
    this.worseAndWorse?.update(clock);
    super.update(dt, clock, input, aimPoint, world);
  }

  updateActions(dt, clock, input, aimPoint, world) {
    if (this.drinking) {
      this.moveInput = this.readMoveDirection(input);
      if (input.wasPressed('Mouse0') && !world.pointerOverUi) this.queue('click', clock);
      if (this.pathSkill && input.wasPressed(CONFIG.classUpgrades.key)) this.queue('cut', clock);
      return;
    }
    super.updateActions(dt, clock, input, aimPoint, world);
    if (this.inStance(clock)) this.chain.hold(clock);
  }

  queue(kind, clock) {
    this.queued = { kind, at: clock };
  }

  updateAttackInput(clock, input, world) {
    if (this.sheltered) return;
    const press = input.wasPressed('Mouse0');
    if (press && !world.pointerOverUi && !this.heavy.holding) this.heavy.press(press.time);
    else if (this.canChargeFromHold(clock, input, world)) this.heavy.beginCharge(clock);
    if (this.heavy.holding) {
      const result = this.heavy.update(clock, input.isDown('Mouse0'), !this.inStance(clock));
      if (result?.tap) this.queue('click', clock);
      if (result?.released) {
        this.recordHeavyRelease(clock, world);
        this.onHeavyRelease(clock, world, result);
      }
    }
    this.useQueued(clock, world);
  }

  useQueued(clock, world) {
    const { queued } = this;
    if (!queued) return;
    if (clock - queued.at > this.attackConfig.buffer + CONFIG.loop.timeEpsilon) {
      this.queued = null;
      return;
    }
    if (this.heavy.charging || this.forcedMove || this.captor || !this.canAttack(clock)) return;
    this.queued = null;
    if (queued.kind === 'click') this.fireAttack(clock, world);
    else this.fireCut(clock, world);
  }

  attack(clock, world) {
    this.unlanded = this.chain.save();
    const { index, dropped, tired } = this.chain.click(clock);
    if (dropped) this.drop(clock, world);
    const { cuts, tired: rest } = this.attackConfig;
    const cut = tired && this.path.length > 0 ? { ...cuts[index], multiplier: cuts[index].multiplier * rest.share } : cuts[index];
    this.strike(cut, { attackType: 'normal', finishes: this.path.length === 0 && cut.bleeds, bleeds: cut.bleeds, steps: tired ? null : [...this.chain.steps] }, clock, world);
  }

  fireCut(clock, world) {
    this.unlanded = this.chain.save();
    const { id, carries = null, route, last, earns, title } = this.chain.cut(clock);
    const steps = id === 'pounce' ? null : [...this.chain.steps];
    const scale = this.stat('attackSpeed') / this.attackConfigBase;
    this.nextAttackAt = clock + CHAIN_INTERVAL * scale;
    this.counters.skills++;
    const own = id === LAST_CUT ? this.pathSkill.settings.lastCut : CHAIN_CUTS[id].multiplier;
    const bonus = last ? this.worseAndWorse?.bonus ?? 0 : 0;
    const { shake } = CHAIN_CUTS[id];
    const harder = { ...shake, magnitude: shake.magnitude * (1 + bonus * (this.worseAndWorse?.settings.shake ?? 0)) };
    const cut = { ...CHAIN_CUTS[id], shake: harder, multiplier: own * (1 + bonus) + (carries ? CHAIN_CUTS[carries].multiplier : 0) };
    if (last) this.chain.finishRoute();
    this.strike(cut, { attackType: 'skill', route, finishes: last, earns, title, steps, bleeds: true, carries, id, countsAs: 'normal' }, clock, world);
  }

  get attackConfigBase() {
    return this.classDef.stats.attackSpeed;
  }

  shaped(cut, clock) {
    return this.isWild(clock) ? { ...cut, ...cut.wild, wild: true } : { ...cut, wild: false };
  }

  strike(base, plan, clock, world) {
    const cut = this.shaped(base, clock);
    const angle = this.aimAngle;
    const pace = this.stat('attackSpeed') / this.attackConfigBase;
    this.body.play(cut.move, clock, angle);
    world.sound(cut.sound);
    if (cut.wild) world.sound(WILD.sound);
    if (cut.leap) this.leap(cut.leap, angle, clock, world);
    else this.startStep(clock, angle, cut.reach);
    const hit = cut.leap ? cut.hit : cut.hit * Math.min(1, pace);
    this.strikes.push({ at: clock + hit - ReaperArt.lead(cut.move), run: () => ReaperArt.slash(this, cut, this.aimAngle, world) });
    this.strikes.push({ at: clock + hit, run: (now) => this.landStrike(cut, plan, this.aimAngle, now, world) });
  }

  leap({ distance, travel, gap, easePower }, angle, clock, world) {
    const direction = { x: Math.cos(angle), y: Math.sin(angle) };
    const near = world.enemies.filter((enemy) => enemy.alive && !enemy.intangible).map((enemy) => this.roomBefore(enemy, direction) - gap);
    const reach = this.freeDistance(direction, Math.max(0, Math.min(distance, ...near)), world);
    ReaperArt.rush(this, { x: this.x, y: this.y }, { x: this.x + direction.x * reach, y: this.y + direction.y * reach }, world);
    if (reach > 0) this.startForcedMove(clock, direction, { distance: reach, duration: travel, easePower }, { heavyDash: true });
  }

  takeBack(clock) {
    if (!this.unlanded) return;
    this.chain.restore(this.unlanded);
    this.chain.stretch(clock, clock);
    this.unlanded = null;
  }

  counterStep(world) {
    if (this.path.length === 0 || !this.chain.counter()) return;
    this.sign.step(this.chain.steps);
    world.sound(COMBO_SIGN.counter);
  }

  landStrike(cut, plan, angle, clock, world) {
    this.unlanded = null;
    const reach = this.radius + cut.reach;
    const targets = world.enemies.filter((enemy) => enemy.alive && CombatSystem.circleInArc(this, angle, reach, cut.arcDegrees, enemy));
    const hit = this.slice(targets, { ...plan, multiplier: cut.multiplier, angle, mark: cut.mark }, clock, world);
    const always = cut.wild && plan.finishes;
    if (hit.length > 0 || always) world.playHeavyImpact({ hitStop: hit.length > 0 ? cut.stop : 0, shake: this.quake(cut.shake, clock) });
    if (hit.length === 0) return;
    const zoom = cut.zoom ?? (cut.wild && plan.finishes ? WILD.zoom : null);
    if (zoom) world.camera.zoomPunch(zoom);
    if (cut.opens) for (const enemy of hit.filter(({ alive }) => alive)) this.wound(enemy, world);
    if (plan.steps && this.path.length > 0) this.tellStep(plan.steps, world);
    if (plan.bleeds) this.spill(clock, world);
    if (plan.carries) this.spill(clock, world);
    if (plan.route === undefined) this.scroll?.onSwing(plan);
    if (plan.finishes) this.finish(plan, clock, world);
  }

  slice(targets, { attackType, multiplier, angle, mark = 0, others = this.attackConfig.others, countsAs }, clock, world) {
    const main = targets.includes(this.lock.target) ? this.lock.target : CombatSystem.leaders(targets).reduce((best, enemy) => (best === null || TargetLock.gap(this, enemy) < TargetLock.gap(this, best) ? enemy : best), null);
    return targets.filter((enemy) => {
      const direction = CombatSystem.directionBetween(this, enemy);
      const line = angle + Math.PI / 2 + mark;
      const { outcome } = CombatSystem.resolveHit(this, enemy, { attackType, clock, world, multiplier: multiplier * (enemy === main ? 1 : others), direction, countsAs });
      if (outcome === 'hit') ReaperArt.sliced(this, enemy, line, { main: enemy === main, heavy: attackType !== 'normal' }, world);
      return outcome === 'hit';
    });
  }

  wound(enemy, world) {
    WoundSystem.open(enemy, this.pathSkill.settings.lasts, this.scent !== null);
    ReaperArt.openWound(this, enemy, world);
    world.sound('woundOpen', { at: enemy });
  }

  spill(clock, world) {
    const before = this.blood.share;
    const free = this.hp / this.maxHp <= BLOOD.floor + CONFIG.loop.timeEpsilon;
    const mark = this.blood.spill(this);
    this.chain.spent = true;
    if (this.blood.share === before) return;
    if (free) this.scroll?.onFloor();
    this.tellBlood(mark, world);
  }

  tellBlood(mark, world) {
    this.body.drops.pop(this.blood.filled);
    if (mark !== null) {
      world.sound(BLOOD.marks[mark - 1].sound);
      this.scroll?.onBlood(mark);
    } else world.sound('bloodSpill');
  }

  tellStep(steps, world) {
    const { sound, pitch, click, cut } = COMBO_SIGN.steps;
    this.sign.step(steps);
    world.sound(sound, { pitch: pitch ** (steps.length - 1), gain: steps.at(-1) === 'cut' ? cut : click });
  }

  finish({ route = 'swings', earns = false, title = null }, clock, world) {
    this.chain.finished(earns);
    if (this.path.length === 0) this.chain.end();
    this.passive?.onFinish(clock, world);
    this.temper.onFinish(clock, world);
    this.worseAndWorse?.onFinish(clock, world);
    if (title) {
      const { names, finish } = COMBO_SIGN;
      this.sign.finish(names[title], this.worseAndWorse?.count ?? this.temper.streak);
      world.sound(finish[Math.min(finish.length, this.temper.streak) - 1]);
    }
    this.scroll?.onCombo(route);
  }

  loseChain(clock, world) {
    const { unfinished } = this.chain;
    this.chain.end();
    if (unfinished && this.path.length > 0 && this.foesNear(world)) this.drop(clock, world);
    else this.sign.fade();
  }

  foesNear(world) {
    return world.enemies.some((enemy) => enemy.alive && !enemy.cowering && enemy.state !== 'idle' && TargetLock.gap(this, enemy) < TEMPER.near);
  }

  drop(clock, world) {
    this.sign.drop(this.worseAndWorse?.lose(world));
    world.sound(COMBO_SIGN.drop);
    this.passive?.onDrop(clock);
    this.temper.onDrop(clock, world);
  }

  startStep(clock, angle, reach) {
    const { step, againstAim } = this.attackConfig;
    const along = this.moveInput.x * Math.cos(angle) + this.moveInput.y * Math.sin(angle);
    const { target } = this.lock;
    const wanted = target ? TargetLock.gap(this, target) - this.radius - reach * step.keep : step.least;
    const distance = Math.min(step.most, Math.max(step.least, wanted));
    this.drift = this.captor || along < againstAim ? null : { x: Math.cos(angle), y: Math.sin(angle), at: clock + step.start, done: 0, distance };
  }

  updateStep(clock, world) {
    const { drift } = this;
    if (!drift || clock < drift.at) return;
    const share = Math.min(1, (clock - drift.at) / this.attackConfig.step.duration);
    const wanted = drift.distance * (1 - (1 - share) ** 2);
    const room = world.enemies.filter((enemy) => enemy.alive && !enemy.intangible).reduce((least, enemy) => Math.min(least, this.roomBefore(enemy, drift)), drift.distance);
    this.move(drift, Math.max(0, Math.min(wanted - drift.done, room)));
    drift.done = wanted;
    if (share >= 1) this.drift = null;
  }

  roomBefore(enemy, { x, y }) {
    const along = (enemy.x - this.x) * x + (enemy.y - this.y) * y;
    const across = Math.abs((enemy.y - this.y) * x - (enemy.x - this.x) * y);
    const reach = enemy.radius + this.radius;
    if (along <= 0 || across >= reach) return Infinity;
    return Math.max(0, along - Math.sqrt(reach ** 2 - across ** 2));
  }

  moveSpeed(clock) {
    return super.moveSpeed(clock) * (this.heavy.charging ? this.heavy.settings.moveShare / CONFIG.heavyAttack.heavyChargeMoveMultiplier : 1);
  }

  heavyShape() {
    const { reach, arcDegrees, area } = this.heavy.settings.phases[this.heavy.best];
    return { length: 0, halfWidth: this.radius, fan: { reach: area ?? this.radius + reach, arcDegrees: arcDegrees ?? 360 } };
  }

  onHeavyRelease(clock, world, { phase, multiplier }) {
    const { settings } = this.heavy;
    const shape = settings.phases[phase];
    this.nextAttackAt = Math.max(this.nextAttackAt, clock + (shape.gone ?? 0) + settings.recovery);
    if (phase === 0) {
      this.strike({ ...this.attackConfig.cuts[0], multiplier, wild: this.attackConfig.cuts[0].wild }, { attackType: 'normal', countsAs: 'heavy' }, clock, world);
      return;
    }
    this.strikes = [];
    this.drift = null;
    this.chain.end();
    this.sign.fade();
    const full = phase === settings.phases.length - 1;
    this.drinking = new Drink(this, phase, { hits: full ? settings.hits : shape.hits, multiplier }, clock, world);
    const { landing } = this.drinking;
    const to = landing ?? this;
    const distance = Math.hypot(to.x - this.x, to.y - this.y);
    const direction = distance > 0 ? { x: (to.x - this.x) / distance, y: (to.y - this.y) / distance } : { x: Math.cos(this.aimAngle), y: Math.sin(this.aimAngle) };
    this.guard(clock, shape.gone + settings.recovery * 0.5);
    if (shape.eye) this.stare(shape.eye, world);
    this.startForcedMove(clock, direction, { distance, duration: shape.gone, easePower: 1.6 }, { heavyDash: true });
  }

  stare({ freeze, sound, zoom }, world) {
    const peak = 1 + (zoom.peak - 1) * (0.35 + 0.65 * Comfort.shake);
    world.sound(sound);
    world.game.time.play([{ type: 'stop', duration: freeze }]);
    world.camera.zoomPunch({ ...zoom, peak }, this.body.eye(this.now));
  }

  landDrink(drink, clock, world) {
    const { shape, full, phase, struck } = drink;
    const { settings } = this.heavy;
    const { burst, encore } = settings;
    this.drinking = null;
    const { x, y } = drink.center;
    this.body.arrive('drinkLand', Math.atan2(this.y - y, this.x - x));
    world.sound(shape.end);
    if (full && burst) this.burst(drink, burst, clock, world);
    ReaperArt.drinkEnd(this, drink, world);
    if (struck) {
      this.sign.say(shape.name, { big: full, spot: { x, y: y - (drink.target?.radius ?? 0) } });
      world.playHeavyImpact({ hitStop: shape.stop, shake: this.quake(shape.shake, clock) });
      world.camera.zoomPunch(shape.zoom);
    }
    if (full && encore && struck) this.chain.encore(clock, encore);
    if (struck) this.scroll?.onDrink(phase, clock);
  }

  burst(drink, burst, clock, world) {
    const enemies = drink.victims(world);
    if (enemies.length === 0) return;
    world.sound('drinkBurst');
    for (const enemy of enemies) CombatSystem.resolveHit(this, enemy, { attackType: 'heavy', clock, world, multiplier: burst });
  }

  rewardDefense(clock, world) {
    const { defend } = this;
    this.perfect = defend?.stance === true && defend.elapsed <= SCYTHE_HOOK.perfect + CONFIG.loop.timeEpsilon;
    super.rewardDefense(clock, world);
    this.takeBack(clock);
    this.chain.hold(clock);
    this.chain.pay(clock);
    this.counterStep(world);
    this.scroll?.onHook(this.perfect);
  }

  onDefendSuccess(attacker, clock, world, source = attacker) {
    const { invincibility, multiplier, stun, swing, around, text } = SCYTHE_HOOK;
    const kind = this.perfect ? 'perfect' : 'normal';
    this.showFeedback(text[kind], CONFIG.theme.telegraph.gold, clock);
    this.strikes = [];
    this.queued = null;
    this.guard(clock, invincibility);
    const angle = Math.atan2(attacker.y - this.y, attacker.x - this.x);
    if (attacker.alive) {
      CombatSystem.resolveHit(this, attacker.caller ?? attacker, { attackType: 'parry', clock, world, multiplier });
      attacker.applyParryStagger?.(stun[kind]);
      this.body.play('hook', clock, angle);
      if (attacker.fearless || attacker.controlShare === undefined || attacker.controlShare < 1) this.circle(attacker, around, clock, world);
      else if (attacker.alive) this.hooked = new HookSwing(this, attacker, swing, clock, this.moveInput.y * Math.cos(angle) - this.moveInput.x * Math.sin(angle) > 0 ? 1 : -1);
    }
    ReaperArt.hook(this, { attacker, source, angle, perfect: this.perfect }, world);
  }

  circle(attacker, around, clock, world) {
    if (this.captor) return;
    const landing = this.landingBehind(attacker, world, around);
    if (!landing) return;
    const direction = CombatSystem.directionBetween(this, landing);
    this.startForcedMove(clock, direction, { distance: Math.hypot(landing.x - this.x, landing.y - this.y), duration: around.duration, easePower: around.easePower }, { heavyDash: true });
  }

  onDashAvoid(attackType, clock, world) {
    const before = this.counters.dodges[attackType];
    super.onDashAvoid(attackType, clock, world);
    if (attackType === 'normal' || this.counters.dodges[attackType] === before) return;
    this.chain.pay(clock);
    this.counterStep(world);
    this.scroll?.onDodge(attackType);
  }

  startDash(time, direction, timeScale) {
    super.startDash(time, direction, timeScale);
    this.strikes = [];
    this.drift = null;
    this.takeBack(time);
    this.chain.hold(time + CONFIG.dash.duration);
    if (!this.heavy.charging) this.body.dash(time, Math.atan2(direction.y, direction.x));
  }

  dropDashGhost() {}

  onHurt(type, clock, world) {
    const lost = this.blood.lose(type);
    if (lost > 0) {
      this.body.drops.fall();
      world.sound('bloodLost');
    }
    this.scroll?.onHurt(type, lost);
    const streak = this.worseAndWorse?.onHurt(type, world) ?? 0;
    if (streak > 1) this.sign.lose(streak);
    const usual = this.attackConfig.slips[type];
    const slips = this.ultimate?.slips?.(type, usual, clock) ?? usual;
    if (slips < usual) this.takeBack(clock);
    this.unlanded = slips ? null : this.unlanded;
    if (!slips || !this.chain.open) return;
    if (this.chain.slip(slips, clock)) {
      if (this.path.length === 0) return;
      this.sign.slip(this.chain.steps);
      world.sound(COMBO_SIGN.slip);
      return;
    }
    if (this.path.length > 0) {
      this.sign.drop(streak);
      world.sound(COMBO_SIGN.drop);
      this.passive?.onDrop(clock);
      this.temper.onHurt(clock, world);
    }
  }

  applyStagger(clock, duration, options) {
    const stun = this.ultimate?.shortenStun?.(duration, clock) ?? duration;
    super.applyStagger(clock, stun, options);
    this.chain.hold(clock + stun);
    this.chain.stretch(clock, clock + stun);
  }

  updateWeapon(clock, world) {
    if (this.isStaggered(clock) && !this.drinking) {
      this.dropAttack();
      return;
    }
    if (this.drinking) {
      this.drinking.update(clock, world);
      if (!this.drinking.isGone(clock)) this.drinking.end(clock, world);
    }
    if (this.hooked) {
      this.hooked.update(clock, world);
      if (this.hooked.finished) this.hooked = null;
    }
    this.updateStep(clock, world);
    const due = this.strikes.filter(({ at }) => clock >= at - CONFIG.loop.timeEpsilon);
    if (due.length === 0) return;
    this.strikes = this.strikes.filter((strike) => !due.includes(strike));
    due.forEach(({ run }) => run(clock));
  }

  dropAttack() {
    super.dropAttack();
    this.strikes = [];
    this.unlanded = null;
    this.drift = null;
    this.queued = null;
    if (this.forcedMove?.heavyDash && !this.drinking) this.forcedMove = null;
  }

  resetMotion() {
    super.resetMotion();
    this.strikes = [];
    this.unlanded = null;
    this.drift = null;
    this.queued = null;
    this.drinking = null;
    this.hooked = null;
    this.chain.reset();
    this.temper.reset();
    this.worseAndWorse?.reset();
    this.sign.reset();
    this.notDoneYet?.reset();
    this.body.reset();
  }

  meetBoss() {
    this.notDoneYet?.reset();
    this.ultimate?.meetBoss();
  }

  saveOwn(clock) {
    return { blood: this.blood.share, scenes: this.ultimate?.saveScenes(clock) ?? null, streak: this.worseAndWorse?.save(clock) ?? null, notDoneYet: this.notDoneYet?.save(clock) ?? null };
  }

  restoreOwn(data, clock) {
    this.blood.set(data?.blood);
    this.ultimate?.restoreScenes(data?.scenes, clock);
    this.worseAndWorse?.load(data?.streak, clock);
    this.notDoneYet?.load(data?.notDoneYet, clock);
  }

  swat(clock, angle) {
    this.body.play('swing2', clock, angle);
  }

  updateChargeSound(clock, world) {
    const phase = this.heavy.charging ? this.heavy.phase(clock) : -1;
    if (phase > this.pushed) {
      const { sound, shake } = this.heavy.settings.phases[phase].push;
      world.sound(sound);
      if (shake) world.camera.shake(shake);
    }
    this.pushed = phase;
  }

  heldSound(clock) {
    if (!this.heavy.charging) return null;
    const { name, first, levels } = this.heavy.settings.hum;
    return { name, level: levels[this.heavy.phase(clock)] ?? first };
  }

  hush(clock) {
    if (!this.heavy.charging) return 0;
    const { first, levels } = this.heavy.settings.hum.hush;
    return levels[this.heavy.phase(clock)] ?? first;
  }

  updateRealtime(realDt, clock, world) {
    super.updateRealtime(realDt, clock, world);
    this.sign.update(realDt, this, world.enemies);
    this.temper.updateRealtime(realDt);
    this.scent?.updateRealtime(realDt, world);
    this.body.live(realDt, clock, world.map?.wind);
  }

  previewAttack(clock) {
    const { cuts } = this.attackConfig;
    this.body.play(cuts[this.previewed].move, clock, this.aimAngle);
    this.previewed = (this.previewed + 1) % cuts.length;
  }

  renderHeavyPreview(ctx, clock, world) {
    this.heavyVisual.renderGround(ctx, this, clock, world);
    super.renderHeavyPreview(ctx, clock, world);
    this.scent?.render(ctx, world.camera.visibleBounds(), world);
  }

  renderFigure(ctx, clock, stunned) {
    if (this.drinking && !this.drinking.waits) return;
    this.applyStunTransform(ctx, clock, stunned);
    this.body.render(ctx, clock, { flash: clock < this.hitFlashUntil ? CONFIG.theme.hitFlash : null, unarmed: this.unarmed, wild: this.isWild(clock) });
    if (stunned) {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius, 0, TAU);
      this.shadeBody(ctx, clock);
    }
    if (this.inStance(clock)) this.body.renderGuard(ctx, clock);
  }

  renderSigns(ctx, clock, world) {
    if (this.pathSkill) ReaperArt.renderWounds(ctx, WoundSystem.among(world.enemies), this.pathSkill.settings.lasts);
  }

  renderSilhouette(ctx, clock) {
    this.body.render(ctx, clock, { still: true });
  }

  renderFeedback(ctx, clock) {
    super.renderFeedback(ctx, clock);
    if (!this.drinking) this.sign.render(ctx, this);
    this.temper.render(ctx);
  }
}
