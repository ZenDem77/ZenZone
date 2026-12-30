import { CONFIG } from '../../data/config.js';
import { DOMAIN_CUTS, DOMAIN_ROWS } from '../../data/dagger/domain.js';
import { TargetLock } from '../../systems/TargetLock.js';
import { DuelBot, SKILLS } from './DuelBot.mjs';

const PLANS = new Map([
  [SKILLS.badly, { links: 1, snap: [0.5, 2], keeps: 0, bolt: false, rows: 0, last: { rows: 0, left: 0 } }],
  [SKILLS.decently, { links: 3, snap: [3, 4.5], keeps: 0, bolt: false, rows: 1, last: { rows: 1, left: 0 } }],
  [SKILLS.mastered, { links: 3, snap: null, keeps: 4, bolt: true, rows: Infinity, last: { rows: Infinity, left: 0.3 } }],
]);
const ROWS = Object.fromEntries(DOMAIN_ROWS.map((row) => [row.id, row]));
const HIT_TIME = 0.25;
const SNAP_FIRST = 2;
const FAR = 60;
const LOST = 170;
const KEYS = { x: { 1: 'KeyD', '-1': 'KeyA' }, y: { 1: 'KeyS', '-1': 'KeyW' } };

export class DaggerBot extends DuelBot {
  constructor(...setup) {
    super(...setup);
    this.plans = PLANS.get(this.skill);
    this.snapAt = null;
    this.keys = [];
    this.wasInside = false;
    this.done = { heavies: [0, 0, 0, 0], snaps: 0, lateSnaps: 0, rows: {}, domains: 0, took: [], lasts: [] };
  }

  get inside() {
    return Boolean(this.player.domain);
  }

  between([from, to]) {
    return from + (to - from) * this.random();
  }

  tick() {
    const { inside } = this;
    if (inside !== this.wasInside) this.cross(inside);
    this.walk();
    super.tick();
  }

  cross(inside) {
    this.wasInside = inside;
    this.keys = [];
    this.boltsFirst = inside && this.plans.bolt && this.player.current.full;
    if (inside) {
      this.done.domains++;
      this.done.firstAt ??= this.clock;
      this.hpBefore = this.dummy.hp;
    } else this.done.took.push((this.hpBefore - this.dummy.hp) / this.dummy.maxHp);
    this.letGo();
  }

  isAway() {
    return !this.inside && super.isAway();
  }

  sendAttack() {
    if (!this.inside) {
      super.sendAttack();
      return;
    }
    this.attack = null;
    this.plan = null;
    this.nextAttackAt = Math.max(this.nextAttackAt, this.clock + 1);
  }

  walk() {
    const { player, dummy, game } = this;
    for (const keys of Object.values(KEYS)) Object.values(keys).forEach((key) => game.input.keysDown.delete(key));
    if (this.inside || player.captor || TargetLock.gap(player, dummy) < player.radius + (this.clock < this.awayUntil ? LOST : FAR)) return;
    for (const axis of ['x', 'y']) {
      const away = dummy[axis] - player[axis];
      if (Math.abs(away) > dummy.radius) game.input.keysDown.add(KEYS[axis][Math.sign(away)]);
    }
  }

  domainIn() {
    const { ultimate } = this.player;
    if (!ultimate) return Infinity;
    return Math.max(ultimate.readyAt - this.clock, (1 - ultimate.charge) * ultimate.settings.chargeHits * HIT_TIME);
  }

  useUltimate() {
    const { player, skill, plans, clock } = this;
    const { ultimate, pathSkill } = player;
    if (!ultimate || player.heavy.holding || player.rush || player.isStaggered(clock)) return false;
    if (this.inside) return this.useLast();
    if (!this.waited('ultimate', ultimate.isReady(clock), skill.ultimateDelay)) return false;
    if (plans.keeps && (!player.current.full || (pathSkill.chain && pathSkill.left(clock) < SNAP_FIRST))) return this.clock - this.readySince.ultimate > plans.keeps && this.pressQ();
    return this.pressQ();
  }

  pressQ() {
    this.press('KeyQ');
    return true;
  }

  useLast() {
    const { player, plans, clock } = this;
    const { cuts, domain, ultimate } = player;
    const { finished } = cuts.row;
    if (!ultimate.last.isReady(clock) || cuts.isBusy(clock)) return false;
    const rowTime = DOMAIN_CUTS.every * 3 + DOMAIN_CUTS.finisher;
    const between = cuts.row.marks === '' && this.keys.length === 0;
    const late = domain.left(clock) < (between ? rowTime + plans.last.left : plans.last.left);
    if (finished < plans.last.rows && !late) return false;
    this.done.lasts.push(finished);
    return this.pressQ();
  }

  useSkill() {
    const { player, skill, clock, plans } = this;
    const { pathSkill } = player;
    if (!pathSkill || this.inside || player.heavy.holding || player.rush || player.isStaggered(clock)) return false;
    if (pathSkill.chain) return this.snap();
    this.snapAt = null;
    if (!this.waited('skill', pathSkill.isReady(clock) && pathSkill.reaches(player.lock.target), skill.skillDelay)) return false;
    if (plans.keeps && this.domainIn() < pathSkill.settings.lasts && this.domainIn() > 0) return false;
    this.press('KeyE');
    return true;
  }

  snap() {
    const { player, clock, plans } = this;
    const late = player.pathSkill.isLate(clock);
    this.snapAt ??= plans.snap ? clock + this.between(plans.snap) : Infinity;
    if (!late && clock < this.snapAt) return false;
    this.done.snaps++;
    if (late) this.done.lateSnaps++;
    this.press('KeyE');
    return true;
  }

  fight() {
    if (this.holds) this.release();
    else if (this.player.isStaggered(this.clock) || this.player.rush) return;
    else if (this.inside) this.cut();
    else this.string();
  }

  string() {
    const { player, clock, skill, random, plans } = this;
    if (clock < this.nextTapAt) return;
    const waits = plans.keeps && this.domainIn() < plans.keeps;
    if (player.current.phase >= plans.links && !waits && !player.string.follows(clock)) {
      this.charge();
      return;
    }
    if (clock < player.nextAttackAt - 0.03) return;
    this.press('Mouse0');
    this.nextTapAt = clock + 0.2 + skill.pause * random() * 2;
  }

  charge() {
    this.holds = true;
    this.releaseAt = null;
    this.hold.add('Mouse0');
    this.press('Mouse0');
  }

  letGo() {
    this.hold.delete('Mouse0');
    this.holds = false;
  }

  release() {
    const { player, clock, skill, random } = this;
    const { heavy } = player;
    if (heavy.holding && (!heavy.charging || !heavy.isFull(clock))) return;
    if (heavy.charging) {
      this.releaseAt ??= clock + skill.late * random();
      if (clock < this.releaseAt) return;
      this.done.heavies[heavy.phase(clock)]++;
    }
    this.letGo();
    this.nextTapAt = clock + 0.05;
  }

  bestRow() {
    const { player, dummy } = this;
    const { cuts } = player;
    if (cuts.row.finished >= this.plans.rows) return null;
    if (this.plans.rows === 1) return ROWS.thousand;
    if (!cuts.stretched) return ROWS.gallows;
    return dummy.hp < dummy.maxHp * ROWS.execution.low ? ROWS.execution : ROWS.thousand;
  }

  cut() {
    const { player, clock, skill, random } = this;
    const { cuts, domain } = player;
    if (this.boltsFirst) {
      this.boltsFirst = false;
      this.charge();
      return;
    }
    if (clock < this.nextTapAt || cuts.waiting.length > 0 || clock < cuts.nextAt - 0.05) return;
    if (this.keys.length === 0) {
      const row = this.bestRow();
      this.keys = [...(row?.keys ?? 'L')];
      if (row) this.done.rows[row.id] = (this.done.rows[row.id] ?? 0) + 1;
    }
    if (domain.left(clock) < CONFIG.loop.timeEpsilon) return;
    this.press(this.keys.shift() === 'L' ? 'Mouse0' : 'KeyE');
    this.nextTapAt = clock + skill.pause * random() * 2;
  }
}
