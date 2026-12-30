import { CONFIG } from '../../data/config.js';
import { DOMAIN_CUTS } from '../../data/dagger/domain.js';
import { DAGGER_DOMAIN_CUTS } from '../../data/dagger/place.js';
import { DAGGER_SIGN } from '../../data/dagger/signs.js';
import { DaggerArt } from '../../effects/dagger/DaggerArt.js';
import { DomainRow } from './DomainRow.js';

const EPSILON = CONFIG.loop.timeEpsilon;
const TICK = 1 / CONFIG.loop.updatesPerSecond;
const KEYS = { Mouse0: 'L', [CONFIG.classUpgrades.key]: 'E' };

export class DomainCuts {
  constructor(player) {
    this.player = player;
    this.row = new DomainRow();
    this.staleTap = false;
    this.most = DOMAIN_CUTS.queue;
    this.begin(-Infinity);
  }

  begin(clock) {
    this.waiting = [];
    this.nextAt = clock;
    this.stretched = false;
    this.made = 0;
    this.row.reset();
  }

  end() {
    const { heavy, sign } = this.player;
    this.waiting = [];
    this.staleTap = heavy.holding && !heavy.charging;
    sign.fade();
  }

  save() {
    return { stacks: this.row.finished, spent: this.stretched };
  }

  restore({ stacks, spent }) {
    this.row.reset(Math.floor(stacks));
    this.stretched = spent;
  }

  spoils({ charging, holding }) {
    const { staleTap } = this;
    if (charging || !holding) this.staleTap = false;
    return staleTap;
  }

  isBusy(clock) {
    return clock < this.nextAt - EPSILON;
  }

  add(key, open = false) {
    this.waiting = [...this.waiting.slice(0, this.most - 1), { key, open }];
  }

  listen(clock, input, world) {
    const { player } = this;
    const { heavy } = player;
    this.most = DOMAIN_CUTS.queue + (this.isBusy(clock) ? 0 : 1);
    for (const code of input.pressOrder(Object.keys(KEYS))) {
      if (KEYS[code] === 'E') this.add('E');
      else if (!world.pointerOverUi && !heavy.holding) {
        heavy.press(clock);
        this.add('L', true);
      }
    }
    if (player.canChargeFromHold(clock, input, world)) heavy.beginCharge(clock);
    if (heavy.holding) this.hold(clock, input, world);
    this.run(clock, world);
  }

  hold(clock, input, world) {
    const { player } = this;
    const result = player.heavy.update(clock, input.isDown('Mouse0'), true);
    const open = this.waiting.find((press) => press.open);
    if (player.heavy.charging) this.waiting = this.waiting.filter((press) => press !== open);
    if (result?.tap) {
      if (open) open.open = false;
      else this.add('L');
    }
    if (!result?.released) return;
    player.recordHeavyRelease(clock, world);
    player.onHeavyRelease(clock, world, result);
  }

  run(clock, world) {
    const { player } = this;
    const [first] = this.waiting;
    const readyAt = Math.max(this.nextAt, player.nextAttackAt);
    const yields = player.ultimate.waits && player.current.full;
    if (!first || first.open || player.heavy.charging || player.rush || yields || clock < readyAt - EPSILON) return;
    this.waiting = this.waiting.slice(1);
    const onTime = clock - readyAt < TICK - EPSILON;
    this.nextAt = (onTime ? readyAt : clock) + this.press(first.key, clock, world);
  }

  press(key, clock, world) {
    const { player } = this;
    const { target } = player.lock;
    const { row } = this.row.press(key);
    if (row) return this.finish(row, target, clock, world);
    player.sign.step([...this.row.marks]);
    return this.cut(key, target, clock, world);
  }

  cut(key, target, clock, world) {
    const { player } = this;
    const index = this.made++;
    const { multiplier, every, shadow } = DOMAIN_CUTS;
    if (this.strike(target, multiplier, clock, world)) {
      player.charge('cut', target);
      DaggerArt.domainCut(player, key, index, target, world);
      player.shadows.record(...DaggerArt.domainPose(key, index, target));
      this.answer(index, world);
    }
    player.strikes.push({ at: clock + every / 2, run: (now) => {
      if (this.strike(target, multiplier * shadow, now, world, 'burst')) DaggerArt.domainEcho(player, index, target, world);
    } });
    return every;
  }

  answer(index, world) {
    const { body, place } = this.player;
    const { sound, gain, rise } = DAGGER_DOMAIN_CUTS.answer;
    body.vanish();
    if (place.center) world.sound(sound, { at: place.answer(index), gain, pitch: 1 + rise * Math.max(0, this.row.marks.length - 1) });
  }

  finish(row, target, clock, world) {
    const { player } = this;
    const { finisher } = DOMAIN_CUTS;
    const { finished } = this.row;
    const share = DomainCuts.worth(row, target) / row.hits;
    for (let index = 0; index < row.hits; index++) {
      player.strikes.push({ at: clock + (finisher * index) / row.hits, run: (now) => {
        if (this.strike(target, share, now, world)) DaggerArt.finisher(player, row.id, index, target, world);
      } });
    }
    if (row.extend && !this.stretched) {
      this.stretched = true;
      player.domain.extend(row.extend);
    }
    if (finished === 1) player.current.fill();
    else player.current.addLinks(1);
    player.sign.finish(DAGGER_SIGN.names[row.id], finished);
    player.scroll?.onRow();
    player.body.vanish();
    world.sound(DAGGER_DOMAIN_CUTS.done.sound, { pitch: 1 + DAGGER_DOMAIN_CUTS.done.rise * Math.min(3, finished - 1) });
    return finisher;
  }

  static worth({ multiplier, low = 0, lowMultiplier }, target) {
    return target && target.hp < target.maxHp * low ? lowMultiplier : multiplier;
  }

  strike(target, multiplier, clock, world, attackType = 'normal') {
    return Boolean(target) && this.player.pierce(target, multiplier, { attackType, source: DomainCuts.behind(target) }, clock, world);
  }

  static behind({ x, y, angle, radius }) {
    const reach = radius * 2;
    return { x: x - Math.cos(angle) * reach, y: y - Math.sin(angle) * reach };
  }
}
