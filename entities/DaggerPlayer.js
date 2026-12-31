import { CONFIG } from '../data/config.js';
import { DAGGER_FOLLOW, DAGGER_GUARD } from '../data/dagger/combat.js';
import { CURRENT } from '../data/dagger/current.js';
import { DAGGER_DIM } from '../data/dagger/effects.js';
import { DAGGER_SIGN } from '../data/dagger/signs.js';
import { DaggerArt } from '../effects/dagger/DaggerArt.js';
import { DomainArt } from '../effects/dagger/DomainArt.js';
import { HeavyVisual } from '../effects/dagger/HeavyVisual.js';
import { LinkGauge } from '../effects/dagger/LinkGauge.js';
import { RowSign } from '../effects/dagger/RowSign.js';
import { ThrownChain } from '../effects/dagger/ThrownChain.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { ClassSystem } from '../systems/ClassSystem.js';
import { Comfort } from '../systems/Comfort.js';
import { TargetLock } from '../systems/TargetLock.js';
import { Player } from './Player.js';
import { MoonCharge } from './katana/MoonCharge.js';
import { BoltRush } from './dagger/BoltRush.js';
import { BurntShadows } from './dagger/BurntShadows.js';
import { DaggerBody } from './dagger/DaggerBody.js';
import { DaggerIcon } from './dagger/DaggerIcon.js';
import { ClickString } from './dagger/ClickString.js';
import { Current } from './dagger/Current.js';
import { DomainCuts } from './dagger/DomainCuts.js';
import { Footwork } from './dagger/Footwork.js';

const EPSILON = CONFIG.loop.timeEpsilon;
const TAU = Math.PI * 2;
const EXTRAS = ['longChain', 'liveWire', 'neverThere'];

export class DaggerPlayer extends Player {
  constructor(classDef, x, y) {
    super(classDef, x, y);
    this.current = new Current();
    this.heavy = new MoonCharge(classDef.heavy, this.current);
    this.heavyVisual = new HeavyVisual();
    this.gauge = new LinkGauge();
    this.thrown = new ThrownChain();
    this.string = new ClickString(classDef.attack);
    this.shadows = new BurntShadows(this);
    this.sign = new RowSign();
    this.cuts = new DomainCuts(this);
    this.place = new DomainArt(this);
    this.body = new DaggerBody(this);
    this.previewed = 0;
    this.hushed = 1;
    this.linked = 0;
    this.pushed = -1;
    this.rush = null;
    this.leftRush = null;
    this.lateDash = null;
    this.perfect = false;
    this.queued = null;
    this.strikes = [];
    this.side = 1;
    this.front = null;
    this.goneUntil = -Infinity;
    this.view = null;
    this.dashedFrom = null;
    this.longChain = null;
    this.liveWire = null;
    this.neverThere = null;
    this.scroll = null;
  }

  static renderIcon(ctx, id, place) {
    DaggerIcon.render(ctx, id, place);
  }

  setLook(id) {
    super.setLook(id);
    this.body?.wear(id);
  }

  setPath(path, minorRank) {
    const { ultimate } = this;
    super.setPath(path, minorRank);
    if (ultimate?.domain && this.ultimate?.domain !== ultimate.domain) ultimate.reset();
    const [first, second] = ClassSystem.stages(this.classDef, this.path);
    const extras = { ...first?.extras, ...second?.extras };
    for (const id of EXTRAS) this[id] = extras[id] ? new extras[id].type(extras[id], this) : null;
  }

  get stepSound() {
    return this.classDef.sounds.step;
  }

  get dagger() {
    return this.body.figure.settings;
  }

  get attackConfig() {
    return this.classDef.attack;
  }

  get domain() {
    const { domain } = this.ultimate ?? {};
    return domain?.isOpen ? domain : null;
  }

  get farAway() {
    return this.domain !== null;
  }

  get rowMarks() {
    if (!this.domain) return null;
    const next = this.cuts.row.next();
    const mark = (kind) => ({ draw: (ctx, size) => this.sign.mark(ctx, kind, size), next: next.includes(kind) });
    return { attack: mark('L'), skill: mark('E') };
  }

  get beyondHarm() {
    return this.spared || Boolean(this.rush?.safe) || this.domain !== null;
  }

  set beyondHarm(spared) {
    this.spared = spared;
  }

  get lockFull() {
    return this.current.full;
  }

  get extraReach() {
    return this.domain ? this.domain.settings.radius * 2 - this.lock.settings.take : 0;
  }

  canTarget(enemy) {
    return !this.domain || enemy.held;
  }

  decoyFor(enemy) {
    return this.passive?.decoyFor(enemy) ?? null;
  }

  isShackled(enemy) {
    return Boolean(enemy) && this.pathSkill?.target === enemy;
  }

  get viewScale() {
    return this.liveWire?.viewScale ?? 1;
  }

  passesThrough(enemy) {
    return Boolean(this.liveWire?.gone) && !enemy.swims;
  }

  hidesFrom(enemy) {
    return Boolean(this.liveWire?.hides(enemy)) || super.hidesFrom(enemy);
  }

  get floats() {
    return Boolean(this.liveWire?.active);
  }

  driftsPast(attackType, direction, clock, world, attacker) {
    return this.neverThere?.misses(attackType, attacker, clock, world) ?? false;
  }

  leftBehind(clock) {
    return this.dashedFrom && this.dashedRecently(clock) ? this.dashedFrom : { x: this.x, y: this.y };
  }

  isGone(clock) {
    return clock < this.goneUntil - EPSILON;
  }

  updateActions(dt, clock, input, aimPoint, world) {
    if (this.rush && this.breaksOff(clock, input, world)) this.breakOff(world);
    if (this.rush) {
      this.updateRushActions(clock, input, world);
      return;
    }
    const { lateDash } = this;
    this.lateDash = null;
    if (lateDash !== null && clock - lateDash <= this.attackConfig.buffer + EPSILON) this.pressDash({ time: clock }, this.readMoveDirection(input), clock, aimPoint, world);
    this.liveWire?.listen(clock, input, world);
    super.updateActions(dt, clock, input, aimPoint, world);
  }

  breaksOff(clock, input, world) {
    if (this.rush.safe) return false;
    if (input.wasPressed('Mouse2') && this.canDash(clock)) return true;
    return Boolean(input.wasPressed(CONFIG.classUpgrades.key) && this.pathSkill?.canSlip(clock, world));
  }

  breakOff(world) {
    this.leftRush = this.rush;
    this.leftRush.leave(world);
    this.rush = null;
    this.forcedMove = null;
  }

  updateRushActions(clock, input, world) {
    this.moveInput = this.readMoveDirection(input);
    const defendPress = input.wasPressed('Space');
    if (defendPress) this.pressDefend(defendPress, world);
    this.listenHeal(clock, input, world);
    if (input.wasPressed('Mouse2')) {
      if (this.canDash(clock)) this.lateDash = clock;
      else world.sound('skillDenied');
    }
    if (input.wasPressed(CONFIG.ultimate.key)) this.ultimate?.remember(clock);
    if (input.wasPressed('Mouse0') && !world.pointerOverUi) this.queued = { at: clock };
    if (input.wasPressed(CONFIG.classUpgrades.key)) this.pathSkill?.remember(clock);
  }

  dashFill(clock) {
    return this.liveWire?.fill(clock) ?? null;
  }

  moveSpeed(clock) {
    return super.moveSpeed(clock) * (this.heavy.charging ? this.heavy.settings.moveShare / CONFIG.heavyAttack.heavyChargeMoveMultiplier : 1) + (this.inStance(clock) ? 0 : this.liveWire?.bonus ?? 0);
  }

  pressDefend(press, world) {
    if (!this.domain) super.pressDefend(press, world);
  }

  greetStun(clock, world) {
    const { captor } = this;
    super.greetStun(clock, world);
    if (this.domain) this.captor = captor;
  }

  settle(clock, world) {
    this.ultimate?.settle(clock, world);
  }

  enterDomain(clock) {
    this.heavy.cancel();
    this.rush = null;
    this.queued = null;
    this.strikes = [];
    this.nextAttackAt = clock;
    this.cuts.begin(clock);
    this.scroll?.onPlace();
  }

  meetBoss() {
    this.ultimate?.meetBoss();
  }

  leaveDomain() {
    this.strikes = [];
    this.cuts.end();
  }

  endSpells() {
    this.ultimate?.reset();
    this.pathSkill?.reset();
    this.passive?.reset();
    this.liveWire?.reset();
    this.shadows.clear();
  }

  updateAttackInput(clock, input, world) {
    if (this.sheltered) return;
    if (this.domain) {
      this.cuts.listen(clock, input, world);
      return;
    }
    const stale = this.cuts.spoils(input);
    const press = input.wasPressed('Mouse0');
    if (press && !world.pointerOverUi && !this.heavy.holding) this.heavy.press(press.time);
    else if (this.canChargeFromHold(clock, input, world)) this.heavy.beginCharge(clock);
    if (this.heavy.holding) {
      const result = this.heavy.update(clock, input.isDown('Mouse0'), !this.inStance(clock));
      if (result?.tap && !stale) this.queued = { at: clock };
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
    if (clock - queued.at > this.attackConfig.buffer + EPSILON) {
      this.queued = null;
      return;
    }
    if (this.heavy.charging || this.forcedMove || this.rush || !this.canAttack(clock)) return;
    this.queued = null;
    this.fireAttack(clock, world);
  }

  attack(clock, world) {
    const cut = this.string.next(clock, (target, thrown) => this.followed(target, thrown));
    if (cut.target) this.followUp(cut, clock, world);
    else this.slash(cut, clock, world);
  }

  followed(target, thrown) {
    const reach = this.radius + (thrown ? DAGGER_FOLLOW.keep : DAGGER_FOLLOW.reach);
    const fits = (enemy) => Boolean(enemy) && TargetLock.canTake(enemy) && TargetLock.gap(this, enemy) <= reach;
    if (fits(target)) return target;
    return !thrown && fits(this.lock.target) ? this.lock.target : null;
  }

  followUp({ id, target, multiplier, travel, hit, perfect, sound }, clock, world) {
    if (id !== 'throw') this.neverThere?.seen(clock);
    this.body.play(id, clock, Math.atan2(target.y - this.y, target.x - this.x));
    world.sound(sound);
    if (id === 'reel') this.thrown.keep(clock + hit);
    if (id !== 'throw' && !this.captor) {
      const spot = id === 'backstab' ? Footwork.behind(this, target, world) : Footwork.toward(this, target, DAGGER_FOLLOW.keep, world);
      if (id === 'backstab') DaggerArt.puff(this, 'vanish', world);
      if (spot) this.travel(spot, travel, clock, world);
    }
    this.strikes.push({ at: clock + hit, run: (now) => {
      const angle = DaggerArt.toward(this, target);
      if (!this.pierce(target, multiplier, {}, now, world)) return;
      DaggerArt.cuts(this, id, { target, angle }, world);
      if (id === 'throw') return;
      DaggerArt.feel(perfect ? id : 'follow', world);
      this.charge(perfect ? 'perfectFollow' : 'follow', target, now, world);
      this.scroll?.onFollow(perfect);
      if (perfect) this.sign.say(DAGGER_SIGN.names[id]);
    } });
  }

  travel(spot, duration, clock, world) {
    DaggerArt.trail(this, this, spot, duration, world);
    this.glide(spot, duration, clock);
  }

  pierce(target, multiplier, { attackType = 'normal', source }, clock, world) {
    if (!target || !TargetLock.canTake(target)) return false;
    return CombatSystem.resolveHit(this, target, { attackType, clock, world, multiplier, source }).outcome === 'hit';
  }

  slash(cut, clock, world) {
    const { target } = this.lock;
    this.body.play(cut.id, clock, this.aimAngle);
    world.sound(cut.sound);
    if (target && cut.id !== 'rush') this.neverThere?.seen(clock);
    const spot = this.captor ? null : this.stepFor(cut, target, world);
    this.shadows.record(cut.id, cut.hits[0], this, target);
    if (cut.id === 'behind') {
      this.goneUntil = clock + cut.travel;
      this.guard(clock, cut.travel);
      DaggerArt.puff(this, 'vanish', world);
    }
    if (cut.id !== 'rush') DaggerArt.shadow(this, this.shadows.leave(cut, this, target, clock, this.isShackled(target) ? 2 : 1), cut, world);
    if (spot && cut.id === 'rush') this.travel(spot, cut.travel, clock, world);
    else if (spot) this.glide(spot, cut.travel, clock);
    cut.hits.forEach((at, part) => this.strikes.push({ at: clock + at, run: (now) => this.landCut(cut, part, target, now, world) }));
  }

  landCut(cut, part, target, clock, world) {
    const show = (enemy, angle) => this.showCut(cut, part, enemy, angle, world);
    const struck = this.strikeTarget(target, cut.multiplier / cut.parts, { others: this.attackConfig.others, show }, clock, world);
    if (!struck || cut.id !== 'behind') return;
    this.charge('last', target, clock, world);
    this.scroll?.onLast();
  }

  showCut({ id, lands }, part, enemy, angle, world) {
    DaggerArt.cut(this, id, part, { target: enemy, angle }, world);
    if (id !== 'behind') return;
    world.sound(lands);
    DaggerArt.puff(this, 'arrive', world);
    DaggerArt.behind(this, enemy, angle, world);
    if (enemy) DaggerArt.feel('behind', world);
  }

  charge(kind, target) {
    return this.current.gain(kind, { shackled: this.isShackled(target) });
  }

  heavyShape() {
    const { reach } = this.heavy.settings.phases[this.heavy.best];
    return { length: 0, halfWidth: this.radius, fan: { reach: this.radius + reach, arcDegrees: 360 } };
  }

  onHeavyRelease(clock, world, { phase, multiplier }) {
    const { phases, others, recovery } = this.heavy.settings;
    this.current.spend(phase);
    this.strikes = [];
    const shape = phases[phase];
    if (phase === 0) {
      this.body.play('flick', clock, this.aimAngle);
      world.sound(shape.sound);
      this.nextAttackAt = Math.max(this.nextAttackAt, clock + recovery);
      const show = (target, angle) => DaggerArt.cuts(this, 'flick', { target, angle }, world);
      this.strikeTarget(this.lock.target, multiplier, { attackType: 'heavy', others, reach: shape.reach, show }, clock, world);
      return;
    }
    if (shape.eye) this.stare(shape.eye, clock, world);
    DaggerArt.puff(this, 'vanish', world);
    this.rush = new BoltRush(this, phase, multiplier, clock, world);
    this.nextAttackAt = Math.max(this.nextAttackAt, clock + this.rush.length + recovery);
  }

  stare({ freeze, sound, zoom }, clock, world) {
    const peak = 1 + (zoom.peak - 1) * (0.35 + 0.65 * Comfort.shake);
    world.sound(sound);
    world.game.time.play([{ type: 'stop', duration: freeze }]);
    world.camera.zoomPunch({ ...zoom, peak }, this.body.eye(clock));
  }

  stepFor({ id }, target, world) {
    if (!target) return Footwork.ahead(this, this.aimAngle, this.attackConfig.empty.step, world);
    if (id === 'rush') return Footwork.toward(this, target, this.isShackled(target) ? this.pathSkill.settings.clickReach : this.attackConfig.rush, world);
    if (id === 'behind') return Footwork.behind(this, target, world);
    if (id === 'left') {
      this.front = Footwork.front(this, target);
      this.side = this.wantedSide(target) ?? -this.side;
      return Footwork.beside(this, target, this.side, world, this.front);
    }
    this.side = -this.side;
    return Footwork.beside(this, target, this.side, world, this.front ?? undefined);
  }

  wantedSide(target) {
    const { x, y } = CombatSystem.directionBetween(this, target);
    const across = x * this.moveInput.y - y * this.moveInput.x;
    return Math.abs(across) < 0.3 ? null : Math.sign(across);
  }

  glide(spot, duration, clock) {
    const distance = Math.hypot(spot.x - this.x, spot.y - this.y);
    if (distance === 0) return;
    const direction = { x: (spot.x - this.x) / distance, y: (spot.y - this.y) / distance };
    this.startForcedMove(clock, direction, { distance, duration, easePower: 2 }, { heavyDash: true });
  }

  strikeTarget(target, multiplier, { attackType = 'normal', others = 0, reach = this.attackConfig.reach, countsAs, show } = {}, clock, world) {
    const main = target?.alive && !target.intangible ? target : this.lock.target;
    const angle = main ? Math.atan2(main.y - this.y, main.x - this.x) : this.aimAngle;
    const touched = CombatSystem.apart(world.enemies.filter((enemy) => enemy.alive && CombatSystem.circleInArc(this, angle, this.radius + reach, this.attackConfig.arcDegrees, enemy)));
    let struck = false;
    show?.(touched.includes(main) ? main : null, angle);
    for (const enemy of touched) {
      const share = enemy === main || enemy.isBody ? 1 : others;
      if (share === 0) continue;
      const { outcome } = CombatSystem.resolveHit(this, enemy, { attackType, clock, world, multiplier: multiplier * share, countsAs });
      struck ||= enemy === main && outcome === 'hit';
    }
    return struck;
  }

  rewardDefense(clock, world) {
    const { defend } = this;
    this.perfect = defend?.stance === true && defend.elapsed <= DAGGER_GUARD.perfect + EPSILON;
    const kind = this.perfect ? 'perfect' : 'normal';
    world.sound(DAGGER_GUARD.sounds[kind]);
    super.rewardDefense(clock, world);
    if (this.perfect) this.charge('perfectParry', null, clock, world);
  }

  onDefendSuccess(attacker, clock) {
    const { stun, perfectStun, safe, text } = DAGGER_GUARD;
    const { perfect } = this;
    this.showFeedback(perfect ? text.perfect : text.normal, CONFIG.theme.telegraph.gold, clock);
    this.strikes = [];
    this.guard(clock, safe);
    this.body.play('catch', clock, Math.atan2(attacker.y - this.y, attacker.x - this.x));
    if (attacker.alive) attacker.applyParryStagger?.(perfect ? perfectStun : stun);
    this.string.arm('backstab', { perfect, target: attacker.caller ?? attacker }, clock);
  }

  onDashAvoid(attackType, clock, world) {
    this.avoided(attackType, { perfect: attackType !== 'normal', target: this.lock.target }, clock, world);
  }

  avoided(attackType, { perfect, target }, clock, world) {
    const before = this.counters.dodges[attackType];
    super.onDashAvoid(attackType, clock, world);
    if (this.counters.dodges[attackType] === before) return;
    if (attackType === 'normal') this.passive?.onDefense(clock, world);
    this.string.arm('reel', { perfect, target }, clock);
  }

  startDash(time, direction, timeScale) {
    this.dashedFrom = { x: this.x, y: this.y };
    super.startDash(time, direction, timeScale);
    this.liveWire?.press(time);
    this.strikes = [];
    this.string.hold(time + CONFIG.dash.duration);
    if (!this.heavy.charging) this.body.dash(time, Math.atan2(direction.y, direction.x));
  }

  dropDashGhost() {}

  onHurt(type, clock) {
    if (type !== 'normal' || !this.body.motion.action) this.body.play('hurt', clock, this.body.facing);
  }

  swat(clock, angle) {
    this.body.play('left', clock, angle);
  }

  updateWeapon(clock, world) {
    this.liveWire?.tick(clock, world);
    this.shadows.update(clock, world);
    if (this.isStaggered(clock)) {
      this.dropAttack();
      return;
    }
    this.leftRush?.update(clock, world);
    this.rush?.update(clock, world);
    const due = this.strikes.filter(({ at }) => clock >= at - EPSILON);
    if (due.length === 0) return;
    this.strikes = this.strikes.filter((strike) => !due.includes(strike));
    due.forEach(({ run }) => run(clock));
  }

  update(dt, clock, input, aimPoint, world) {
    super.update(dt, clock, input, aimPoint, world);
    this.updateView(world);
    this.hearLinks(world);
  }

  hearLinks(world) {
    const { phase } = this.current;
    if (phase > this.linked) {
      world.sound(CURRENT.sounds[phase - 1]);
      this.scroll?.onLinks(phase);
    }
    this.linked = phase;
  }

  dimmed({ enemies }) {
    return enemies.some(({ alive, surge, state }) => alive && surge && state === 'windup') ? DAGGER_DIM.share : 1;
  }

  updateRealtime(realDt, clock, world) {
    super.updateRealtime(realDt, clock, world);
    this.hushed += (this.dimmed(world) - this.hushed) * (1 - Math.exp(-DAGGER_DIM.rate * realDt));
    this.sign.update(realDt, this, world.enemies, world.camera.visibleBounds());
    this.place.update(realDt, clock, world);
    this.thrown.update(realDt, this, clock);
    this.gauge.update(realDt, this, clock);
    this.body.live(realDt, clock, world.map?.wind);
    this.pathSkill?.live(realDt, clock, world);
    this.liveWire?.live(realDt, clock, world);
  }

  updateChargeSound(clock, world) {
    const { charging, settings } = this.heavy;
    const phase = charging ? this.heavy.phase(clock) : -1;
    if (phase > this.pushed && phase > 0) {
      world.sound(settings.phases[phase].push);
      world.camera.shake(settings.phases[phase].jolt);
    }
    this.pushed = phase;
  }

  heldSound(clock) {
    const wire = this.liveWire?.heldSound();
    if (wire) return wire;
    if (!this.heavy.charging) return this.pathSkill?.heldSound(clock) ?? null;
    const { name, levels } = this.heavy.settings.hum;
    return { name, level: levels[Math.max(0, this.heavy.phase(clock))] };
  }

  hush(clock) {
    return this.heavy.charging ? this.heavy.settings.hum.hush[Math.max(0, this.heavy.phase(clock))] : 0;
  }

  previewAttack(clock) {
    const { cuts } = this.attackConfig;
    this.body.play(cuts[this.previewed].id, clock, this.aimAngle);
    this.previewed = (this.previewed + 1) % cuts.length;
  }

  renderFigure(ctx, clock, stunned) {
    if (this.isGone(clock)) return;
    this.applyStunTransform(ctx, clock, stunned);
    this.liveWire?.renderUnder(ctx, clock);
    ctx.save();
    ctx.globalAlpha *= this.liveWire?.bodyShare(clock) ?? 1;
    this.body.render(ctx, clock, { flash: clock < this.hitFlashUntil ? CONFIG.theme.hitFlash : this.liveWire?.aura.ink ?? null, unarmed: this.unarmed });
    ctx.restore();
    this.liveWire?.renderOver(ctx, clock);
    if (!stunned) return;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, TAU);
    this.shadeBody(ctx, clock);
  }

  renderSilhouette(ctx, clock) {
    this.body.render(ctx, clock, { still: true });
  }

  liftOf(enemy) {
    return this.place.trace.liftOf(enemy);
  }

  renderSpeed(ctx, camera) {
    this.liveWire?.speed.renderGround(ctx, camera);
  }

  renderWind(ctx, view) {
    this.liveWire?.speed.renderWind(ctx, view);
  }

  renderFloor(ctx) {
    this.place.under(ctx);
  }

  renderBeasts(ctx, clock) {
    this.passive?.renderClones(ctx, clock);
  }

  renderHeavyPreview(ctx, clock, world) {
    this.heavyVisual.renderGround(ctx, this, clock, world);
    super.renderHeavyPreview(ctx, clock, world);
  }

  renderSigns(ctx, clock, world) {
    super.renderSigns(ctx, clock, world);
    this.thrown.render(ctx, this, clock);
  }

  renderFeedback(ctx, clock) {
    this.place.over(ctx);
    if (!this.sheltered && !this.isGone(clock)) this.gauge.render(ctx, this);
    super.renderFeedback(ctx, clock);
    this.sign.render(ctx, this);
  }

  get stacks() {
    return { share: this.current.share, spends: this.current.spends };
  }

  get viewPoint() {
    const { lead } = this.liveWire?.speed ?? {};
    const seen = this.view ?? this;
    return lead && (lead.x || lead.y) ? { x: seen.x + lead.x, y: seen.y + lead.y } : seen;
  }

  updateView(world) {
    const { most, lean, reach, lost, room } = this.attackConfig.view;
    const { target } = this.lock;
    if (this.domain && target && this.view) {
      this.view = this.restView(target, room, most);
      return;
    }
    const goal = { x: this.x, y: this.y };
    if (target && !world.looksAhead) {
      const away = Math.hypot(target.x - this.x, target.y - this.y);
      const share = away > 0 ? Math.min(lean, reach / away) : 0;
      goal.x += (target.x - this.x) * share;
      goal.y += (target.y - this.y) * share;
    }
    const from = this.view;
    const gap = from ? Math.hypot(goal.x - from.x, goal.y - from.y) : Infinity;
    if (gap > lost) this.view = goal;
    else if (gap > 0) {
      const step = Math.min(1, (most + (this.liveWire?.bonus ?? 0) / 60) / gap);
      this.view = { x: from.x + (goal.x - from.x) * step, y: from.y + (goal.y - from.y) * step };
    }
  }

  restView(target, room, most) {
    const keep = (axis) => Math.min(target[axis] + room[axis], Math.max(target[axis] - room[axis], this.view[axis]));
    const goal = { x: keep('x'), y: keep('y') };
    const gap = Math.hypot(goal.x - this.view.x, goal.y - this.view.y);
    const step = gap > 0 ? Math.min(1, most / gap) : 0;
    return { x: this.view.x + (goal.x - this.view.x) * step, y: this.view.y + (goal.y - this.view.y) * step };
  }

  dropAttack() {
    super.dropAttack();
    this.rush = null;
    this.leftRush = null;
    this.lateDash = null;
    this.strikes = [];
    this.queued = null;
    if (this.forcedMove?.heavyDash) this.forcedMove = null;
  }

  resetMotion() {
    super.resetMotion();
    this.rush = null;
    this.leftRush = null;
    this.lateDash = null;
    this.shadows.clear();
    this.strikes = [];
    this.queued = null;
    this.goneUntil = -Infinity;
    this.view = null;
    this.dashedFrom = null;
    this.linked = this.current.phase;
    this.thrown.reset();
    this.gauge.reset();
    this.sign.reset();
    this.place.reset();
    this.string.reset();
    this.body.reset();
  }

  saveOwn(clock) {
    return { current: this.current.share, shadow: this.passive?.save(clock) ?? null };
  }

  restoreOwn(data, clock) {
    this.current.set(data?.current);
    this.linked = this.current.phase;
    this.gauge.reset();
    this.passive?.restore(data?.shadow, clock);
  }
}
