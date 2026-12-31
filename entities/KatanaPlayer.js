import { CONFIG } from '../data/config.js';
import { KATANA_GUARD, KATANA_PARRY } from '../data/katana/combat.js';
import { MOON } from '../data/katana/moon.js';
import { KATANA_SIGN } from '../data/katana/signs.js';
import { KATANA_SLASHES, LINE_CUTS } from '../data/katana/slashes.js';
import { KatanaArt } from '../effects/katana/KatanaArt.js';
import { MoonComboSign } from '../effects/katana/MoonComboSign.js';
import { MoonChargeVisual } from '../effects/katana/MoonChargeVisual.js';
import { MoonLight } from '../effects/katana/MoonLight.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { MoonShape } from '../render/MoonShape.js';
import { ClassSystem } from '../systems/ClassSystem.js';
import { Player } from './Player.js';
import { KatanaBody } from './katana/KatanaBody.js';
import { KatanaIcon } from './katana/KatanaIcon.js';
import { Moon } from './katana/Moon.js';
import { MoonCharge } from './katana/MoonCharge.js';

const TAU = Math.PI * 2;

export class KatanaPlayer extends Player {
  constructor(classDef, x, y) {
    super(classDef, x, y);
    this.moon = new Moon();
    this.heavy = new MoonCharge(classDef.heavy, this.moon);
    this.heavyVisual = new MoonChargeVisual();
    this.moonLight = new MoonLight();
    this.sign = new MoonComboSign();
    this.comboDone = false;
    this.body = new KatanaBody(this);
    this.combo = { next: 0, until: -Infinity };
    this.queuedAt = -Infinity;
    this.strikes = [];
    this.drift = null;
    this.lungeUntil = -Infinity;
    this.moonDodgeAt = -Infinity;
    this.perfect = false;
    this.pushed = -1;
    this.previewed = 0;
    this.scroll = null;
    this.zanshin = null;
    this.unseen = null;
    this.petal = null;
  }

  static renderIcon(ctx, id, place) {
    KatanaIcon.render(ctx, id, place);
  }

  get attackConfig() {
    return this.classDef.attack;
  }

  get katana() {
    return this.body.figure.settings;
  }

  setPath(path, minorRank) {
    super.setPath(path, minorRank);
    const { extras = {} } = ClassSystem.stages(this.classDef, this.path)[0] ?? {};
    for (const id of ['zanshin', 'unseen', 'petal']) this[id] = extras[id] ? new extras[id].type(extras[id], this) : null;
  }

  midCombo(clock) {
    return super.midCombo(clock) || Boolean(this.pathSkill?.chainOpen?.(clock));
  }

  driftsPast(attackType, direction, clock, world) {
    return this.petal?.drift(attackType, direction, clock, world) ?? false;
  }

  setLook(id) {
    super.setLook(id);
    this.body?.wear(id);
  }

  get stacks() {
    return { share: this.moon.points / MOON.points, spends: this.moon.spends };
  }

  moonShown(clock) {
    if (!this.heavy.charging) return MOON.lit[this.moon.points];
    const phase = this.heavy.phase(clock);
    return phase < 1 ? 0 : MOON.lit[MOON.phases[phase].points];
  }

  fillMoon() {
    if (this.moon.gain(MOON.points).gained > 0) this.body.gauge.pop(MOON.phases.length - 1);
  }

  ringMoon(world) {
    if (this.moon.full) world.sound('moonBell');
  }

  gainMoon(amount, clock, world) {
    const { gained, phase } = this.moon.gain(amount);
    if (gained === 0) return;
    this.body.gauge.pop(phase);
    world.sound(phase === null ? 'moonDust' : MOON.phases[phase].sound);
    if (phase !== null) this.scroll?.onMoon(phase);
  }

  loseMoon(type, world) {
    const lost = this.moon.lose(MOON.losses[type]);
    this.scroll?.onWound(type, lost);
    if (lost === 0) return;
    this.body.gauge.crack(lost / MOON.points);
    world.sound('moonLost');
  }

  applyStagger(clock, duration, options = {}) {
    super.applyStagger(clock, duration, options);
    if (!options.world || !MOON.losses[options.type]) return;
    this.loseMoon(options.type, options.world);
    this.passive?.onWound(options.type, clock, options.world);
  }

  moveSpeed(clock) {
    const slowed = this.heavy.charging && !this.pathSkill?.freesCharge(clock);
    return super.moveSpeed(clock) * (slowed ? this.heavy.settings.moveShare / CONFIG.heavyAttack.heavyChargeMoveMultiplier : 1);
  }

  updateAttackInput(clock, input, world) {
    if (this.sheltered) return;
    const press = input.wasPressed('Mouse0');
    if (press && !world.pointerOverUi && !this.heavy.holding) this.heavy.press(press.time);
    else if (this.canChargeFromHold(clock, input, world)) this.heavy.beginCharge(clock);
    if (this.heavy.holding) {
      const result = this.heavy.update(clock, input.isDown('Mouse0'), !this.inStance(clock));
      if (result?.tap) this.queuedAt = clock;
      if (result?.released) {
        this.recordHeavyRelease(clock, world);
        this.onHeavyRelease(clock, world, result);
      }
    }
    const waiting = clock - this.queuedAt <= this.attackConfig.buffer + CONFIG.loop.timeEpsilon;
    if (!waiting || this.heavy.charging || this.forcedMove || !this.canAttack(clock)) return;
    this.queuedAt = -Infinity;
    this.fireAttack(clock, world);
  }

  attack(clock, world) {
    const { cuts, restart, lunge } = this.attackConfig;
    if (clock <= this.lungeUntil && !this.captor) {
      this.combo.until = clock + restart;
      this.lunge(lunge, clock, world);
      return;
    }
    const index = clock <= this.combo.until ? this.combo.next : 0;
    this.combo = { next: (index + 1) % cuts.length, until: clock + restart };
    this.cut(cuts[index], clock, world);
  }

  cut(cut, clock, world) {
    const angle = this.aimAngle;
    this.body.play(cut.move, clock, angle);
    world.sound(cut.sound);
    this.ringMoon(world);
    this.startStep(clock, angle);
    this.planSlash(cut, angle, clock, world);
    this.strikes.push({ at: clock + cut.hit, run: (now) => this.landCut(cut, angle, now, world) });
  }

  planSlash({ move, hit, reach }, angle, clock, world) {
    this.strikes.push({ at: clock + hit - KATANA_SLASHES[move].lead, run: () => KatanaArt.slash(this, move, angle, this.radius + reach, world) });
  }

  landCut(cut, angle, clock, world) {
    const reach = this.radius + cut.reach;
    const targets = world.enemies.filter((enemy) => enemy.alive && CombatSystem.circleInArc(this, angle, reach, cut.arcDegrees, enemy));
    const hit = this.slice(targets, { attackType: 'normal', multiplier: cut.multiplier, angle, mark: cut.mark }, clock, world);
    if (hit.length === 0) return;
    world.playHeavyImpact({ hitStop: cut.stop, shake: cut.shake });
    const light = MOON.gains[cut.move];
    if (light) this.gainMoon(light, clock, world);
    if (cut.last) this.scroll?.onCombo();
  }

  mainTarget(targets, angle) {
    if (targets.includes(this.lock.target)) return this.lock.target;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const off = ({ x, y }) => {
      const along = (x - this.x) * cos + (y - this.y) * sin;
      return along < 0 ? Math.hypot(x - this.x, y - this.y) : Math.abs((y - this.y) * cos - (x - this.x) * sin);
    };
    return CombatSystem.leaders(targets).reduce((best, enemy) => (best === null || off(enemy) < off(best) ? enemy : best), null);
  }

  slice(targets, { attackType, multiplier, angle, mark = 0, line: fixed = null, heavy = false, late = false, others = this.attackConfig.others, countsAs, main = this.mainTarget(targets, angle) }, clock, world) {
    return targets.filter((enemy) => {
      const share = enemy === main ? 1 : others;
      const direction = CombatSystem.directionBetween(this, enemy);
      const line = fixed ?? Math.atan2(direction.y, direction.x) + Math.PI / 2 + mark;
      KatanaArt.aimCut(enemy, line);
      const { outcome } = CombatSystem.resolveHit(this, enemy, { attackType, clock, world, multiplier: multiplier * share, direction, countsAs });
      if (outcome === 'hit') KatanaArt.sliced(enemy, line, { heavy, late, main: enemy === main }, world);
      else KatanaArt.forgetCut(enemy);
      return outcome === 'hit';
    });
  }

  startStep(clock, angle) {
    const { step, againstAim } = this.attackConfig;
    const along = this.moveInput.x * Math.cos(angle) + this.moveInput.y * Math.sin(angle);
    this.drift = this.captor || along < againstAim ? null : { x: Math.cos(angle), y: Math.sin(angle), at: clock + step.start, done: 0 };
  }

  updateStep(clock, world) {
    const { drift } = this;
    if (!drift || clock < drift.at) return;
    const { distance, duration } = this.attackConfig.step;
    const share = Math.min(1, (clock - drift.at) / duration);
    const wanted = distance * (1 - (1 - share) ** 2);
    const room = world.enemies.filter((enemy) => enemy.alive && !enemy.intangible).reduce((least, enemy) => Math.min(least, this.roomBefore(enemy, drift)), distance);
    const step = Math.max(0, Math.min(wanted - drift.done, room));
    drift.done = wanted;
    this.move(drift, step);
    if (share >= 1) this.drift = null;
  }

  roomBefore(enemy, { x, y }) {
    const along = (enemy.x - this.x) * x + (enemy.y - this.y) * y;
    const across = Math.abs((enemy.y - this.y) * x - (enemy.x - this.x) * y);
    const reach = enemy.radius + this.radius;
    if (along <= 0 || across >= reach) return Infinity;
    return Math.max(0, along - Math.sqrt(reach ** 2 - across ** 2));
  }

  lunge(lunge, clock, world) {
    const angle = this.aimAngle;
    const direction = { x: Math.cos(angle), y: Math.sin(angle) };
    const near = world.enemies.filter((enemy) => enemy.alive && !enemy.intangible).map(({ x, y, radius }) => this.roomBefore({ x, y, radius: radius + lunge.lane - this.radius }, direction));
    const distance = this.freeDistance(direction, Math.max(0, Math.min(lunge.distance, ...near.map((room) => room - lunge.gap))), world);
    this.lungeUntil = -Infinity;
    this.nextAttackAt = clock + Math.max(this.stat('attackSpeed'), lunge.recovery);
    this.body.play(lunge.move, clock, angle);
    this.guard(clock, lunge.invincibility);
    world.sound(lunge.sound);
    this.ringMoon(world);
    const from = { x: this.x, y: this.y };
    this.startForcedMove(clock, direction, { distance, duration: lunge.travel, easePower: 2.4 }, { heavyDash: true, streak: from });
    KatanaArt.rush(this, from, { x: from.x + direction.x * distance, y: from.y + direction.y * distance }, lunge.ghosts, world);
    this.planSlash(lunge, angle, clock, world);
    this.strikes.push({ at: clock + lunge.hit, run: (now) => this.landLunge(lunge, from, now, world) });
  }

  landLunge(lunge, from, clock, world) {
    const angle = this.aimAngle;
    const reach = this.radius + lunge.reach;
    KatanaArt.line(from, this, LINE_CUTS.lunge, world);
    const targets = world.enemies.filter((enemy) => enemy.alive && CombatSystem.circleInArc(this, angle, reach, lunge.arcDegrees, enemy));
    const hit = this.slice(targets, { attackType: 'normal', multiplier: lunge.multiplier, angle, mark: lunge.mark }, clock, world);
    if (hit.length > 0) world.playHeavyImpact({ hitStop: lunge.stop, shake: lunge.shake });
  }

  heavyShape() {
    const { reach, arcDegrees } = this.heavy.settings.phases[this.heavy.best];
    return { length: 0, halfWidth: this.radius, fan: { reach: this.radius + reach, arcDegrees } };
  }

  onHeavyRelease(clock, world, { phase, multiplier }) {
    const { phases, push } = this.heavy.settings;
    const { attackType, reach, arcDegrees, recovery, sound, stop, shake, zoom, always } = phases[phase];
    const angle = this.aimAngle;
    const range = this.radius + reach;
    this.moon.spend(phase);
    this.body.gauge.spend();
    this.nextAttackAt = Math.max(this.nextAttackAt, clock + recovery);
    this.lungeUntil = -Infinity;
    this.strikes = [];
    this.body.play('draw', clock, angle);
    if (phase > 0) this.body.shine();
    world.sound(sound);
    KatanaArt.moonDraw(this, { angle, reach: range, arcDegrees, phase }, world);
    const targets = world.enemies.filter((enemy) => enemy.alive && CombatSystem.circleInArc(this, angle, range, arcDegrees, enemy));
    const hit = this.slice(targets, { attackType, countsAs: 'heavy', multiplier, angle, mark: 0.12, heavy: phase > 0, late: phase > 1 }, clock, world);
    if (hit.length > 0 || always) world.playHeavyImpact({ hitStop: stop, shake });
    if (hit.length > 0) this.pathSkill?.onDraw(clock, world);
    if (zoom) world.camera.zoomPunch(zoom);
    if (hit.length > 0 && phase > 0) for (const enemy of hit.filter(({ alive }) => alive)) enemy.applyKnockback(CombatSystem.directionBetween(this, enemy), { ...push, distance: push.distance * phase });
    this.scroll?.onDraw(phase, hit.length, clock, this.petal?.takeDraw());
  }

  rewardDefense(clock, world) {
    const { defend } = this;
    this.perfect = defend?.stance === true && defend.elapsed <= KATANA_PARRY.perfect + CONFIG.loop.timeEpsilon;
    super.rewardDefense(clock, world);
    this.gainMoon(this.perfect ? MOON.gains.perfect : MOON.gains.parry, clock, world);
    this.lungeUntil = -Infinity;
    this.scroll?.onParry(this.perfect);
    this.zanshin?.onDefense();
  }

  onDefendSuccess(attacker, clock, world, source = attacker) {
    const { invincibility, multiplier, perfectColor, stun, text } = KATANA_PARRY;
    const { perfect } = this;
    const kind = perfect ? 'perfect' : 'normal';
    this.showFeedback(text[kind], perfect ? perfectColor : CONFIG.theme.telegraph.gold, clock);
    this.feedback.perfect = perfect;
    const from = { x: this.x, y: this.y };
    const landing = this.landingBehind(attacker, world, KATANA_PARRY.pass);
    if (attacker.alive) {
      const line = Math.atan2(attacker.y - from.y, attacker.x - from.x);
      KatanaArt.aimCut(attacker, line);
      CombatSystem.resolveHit(this, attacker.caller ?? attacker, { attackType: 'parry', clock, world, multiplier });
      attacker.applyParryStagger?.(stun[kind]);
      KatanaArt.sliced(attacker, line, { heavy: true, late: perfect, main: true }, world);
    }
    this.guard(clock, invincibility);
    this.strikes = [];
    this.queuedAt = -Infinity;
    const end = this.slipThrough(landing, attacker, kind, clock, world);
    this.feedback.at = world.damageNumbers?.clearSpot({ ...end, radius: this.radius }, attacker, { ...text.place, half: text.half[kind], lift: CONFIG.feedback.textLift + this.feedbackLift });
    KatanaArt.parry(this, { from, to: landing ?? this, attacker, source, perfect }, world);
  }

  slipThrough(landing, attacker, kind, clock, world) {
    const { pass, step } = KATANA_PARRY;
    const toward = CombatSystem.directionBetween(this, attacker);
    const direction = landing ? CombatSystem.directionBetween(this, landing) : toward;
    const angle = Math.atan2(direction.y, direction.x);
    this.body.play(kind === 'perfect' ? 'passPerfect' : 'pass', clock, angle);
    if (this.captor) return { x: this.x, y: this.y };
    const distance = landing ? Math.hypot(landing.x - this.x, landing.y - this.y) : this.freeDistance(direction, step.distance, world);
    this.startForcedMove(clock, direction, { distance, duration: landing ? pass.duration[kind] : step.duration, easePower: pass.easePower }, { heavyDash: true });
    return { x: this.x + direction.x * distance, y: this.y + direction.y * distance };
  }

  swat(clock, angle) {
    this.body.play('cut2', clock, angle);
  }

  onDashAvoid(attackType, clock, world) {
    const before = this.counters.dodges[attackType];
    super.onDashAvoid(attackType, clock, world);
    if (attackType === 'normal' || this.counters.dodges[attackType] === before) return;
    this.lungeUntil = clock + this.attackConfig.lunge.window;
    KatanaArt.leaveGhost(this, world);
    this.scroll?.onDodge(attackType);
    this.zanshin?.onDefense();
    this.pathSkill?.onSlip(clock, world);
    this.gainDodgeMoon(clock, world);
  }

  gainDodgeMoon(clock, world) {
    if (clock - this.moonDodgeAt < MOON.dodgeGap) return;
    this.moonDodgeAt = clock;
    this.gainMoon(MOON.gains.dodge, clock, world);
  }

  slip(clock, duration) {
    this.lastDashAt = clock;
    this.lastDashScale = 1;
    this.invincibleUntil = clock + duration;
  }

  startDash(time, direction, timeScale) {
    super.startDash(time, direction, timeScale);
    this.strikes = [];
    this.drift = null;
    if (!this.heavy.charging) this.body.dash(time, Math.atan2(direction.y, direction.x));
  }

  dropDashGhost() {}

  updateWeapon(clock, world) {
    if (this.isStaggered(clock)) {
      this.dropAttack();
      return;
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
    this.drift = null;
    this.queuedAt = -Infinity;
    if (this.forcedMove?.heavyDash) this.forcedMove = null;
  }

  resetMotion() {
    super.resetMotion();
    this.strikes = [];
    this.drift = null;
    this.queuedAt = -Infinity;
    this.lungeUntil = -Infinity;
    this.combo = { next: 0, until: -Infinity };
    this.body.reset();
    this.moonLight.reset();
    this.sign.reset();
    this.comboDone = false;
    this.zanshin?.reset();
    this.petal?.reset();
  }

  updateChargeSound(clock, world) {
    const phase = this.heavy.charging ? this.heavy.phase(clock) : -1;
    if (phase > this.pushed) {
      this.body.glint();
      const { sound, gain = 1 } = this.heavy.settings.phases[phase].push;
      world.sound(sound, { gain });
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
    this.moonLight.update(realDt, this);
    if (this.comboDone && !world.ultimateScene) this.nameCombo(world);
    this.sign.update(realDt, this, world.enemies);
    this.body.live(realDt, clock, world.map?.wind, Boolean(this.pathSkill?.pending || world.ultimateScene?.stagesPlayer));
    const heard = this.body.sheathed(clock);
    if (heard) world.sound(heard);
  }

  finishCombo() {
    this.comboDone = true;
    this.scroll?.onPhrase();
  }

  nameCombo(world) {
    this.comboDone = false;
    this.sign.say(KATANA_SIGN.names.combo);
    world.sound(KATANA_SIGN.sound);
  }

  previewAttack(clock) {
    const { cuts } = this.attackConfig;
    this.body.play(cuts[this.previewed].move, clock, this.aimAngle);
    this.previewed = (this.previewed + 1) % cuts.length;
  }

  renderHeavyPreview(ctx, clock, world) {
    this.moonLight.renderGround(ctx, this, world.cueFocus?.amount);
    this.heavyVisual.renderGround(ctx, this, clock, world);
    super.renderHeavyPreview(ctx, clock, world);
  }

  renderFigure(ctx, clock, stunned) {
    this.applyStunTransform(ctx, clock, stunned);
    this.body.render(ctx, clock, { flash: clock < this.hitFlashUntil ? CONFIG.theme.hitFlash : null, unarmed: this.unarmed, showsMoon: !this.unarmed && this.showsMoon });
    if (stunned) {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius, 0, TAU);
      this.shadeBody(ctx, clock);
    }
    if (this.inStance(clock)) this.body.renderGuard(ctx, clock, KATANA_GUARD);
  }

  get showsMoon() {
    return this.body.lived;
  }

  renderSilhouette(ctx, clock) {
    this.body.render(ctx, clock, { showsMoon: false });
  }

  get feedbackLift() {
    const { lift } = KATANA_PARRY.text;
    return this.feedback?.perfect ? lift.perfect : lift.normal;
  }

  get feedbackSpot() {
    return this.feedback?.at ?? super.feedbackSpot;
  }

  renderFeedback(ctx, clock) {
    this.renderDefense(ctx, clock);
    this.sign.render(ctx, this);
  }

  renderDefense(ctx, clock) {
    if (!this.feedback?.perfect) {
      super.renderFeedback(ctx, clock);
      return;
    }
    const { size, color, glow, duration, moon } = KATANA_PARRY.text;
    const age = (clock - this.feedback.startsAt) / duration;
    if (age < 0 || age >= 1) return;
    const pop = age < 0.12 ? 1.5 - 0.5 * (age / 0.12) : 1;
    ctx.save();
    ctx.globalAlpha = Math.min(1, (1 - age) * 2.2);
    const { x, y } = this.feedbackSpot;
    ctx.translate(x, y - age * CONFIG.feedback.textRise);
    ctx.scale(pop, pop);
    ctx.font = `bold ${size}px ${CONFIG.theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const width = ctx.measureText(this.feedback.text).width;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = CONFIG.theme.outline;
    ctx.lineWidth = 6;
    ctx.strokeText(this.feedback.text, moon + 3, 0);
    ctx.shadowColor = glow;
    ctx.shadowBlur = 10;
    ctx.fillStyle = color;
    ctx.fillText(this.feedback.text, moon + 3, 0);
    ctx.translate(-width / 2 - moon, 0);
    MoonShape.render(ctx, moon, 0.3, { colors: MOON.colors, tilt: -0.5, line: 1.4, back: 0.35 });
    ctx.restore();
  }
}
