import { CONFIG } from '../../data/config.js';
import { DOMAIN_CUTS, DOMAIN_STEP } from '../../data/dagger/domain.js';
import { DAGGER_DOMAIN_CUTS } from '../../data/dagger/place.js';
import { DAGGER_SIGN } from '../../data/dagger/signs.js';
import { DaggerArt } from '../../effects/dagger/DaggerArt.js';
import { BoltStep } from './BoltStep.js';
import { DomainRow } from './DomainRow.js';

const EPSILON = CONFIG.loop.timeEpsilon;
const TICK = 1 / CONFIG.loop.updatesPerSecond;
const KEYS = { Mouse0: 'L', [CONFIG.classUpgrades.key]: 'E' };

export class DomainCuts {
  constructor(player) {
    this.player = player;
    this.row = new DomainRow();
    this.staleTap = false;
    this.pressed = false;
    this.most = DOMAIN_CUTS.queue;
    this.begin(-Infinity);
  }

  begin(clock) {
    this.waiting = [];
    this.nextAt = clock;
    this.stretched = false;
    this.pressed = false;
    this.made = 0;
    this.row.reset();
  }

  end() {
    this.waiting = [];
    this.staleTap = this.pressed;
    this.player.sign.fade();
  }

  save() {
    return { stacks: this.row.finished, spent: this.stretched };
  }

  restore({ stacks, spent }) {
    this.row.reset(Math.floor(stacks));
    this.stretched = spent;
  }

  spoils(input) {
    const { staleTap } = this;
    if (input.wasPressed('Mouse0') || !input.isDown('Mouse0')) this.staleTap = false;
    return staleTap && !input.wasPressed('Mouse0');
  }

  isBusy(clock) {
    return clock < this.nextAt - EPSILON;
  }

  add(key) {
    this.waiting = [...this.waiting.slice(0, this.most - 1), key];
  }

  listen(clock, input, world) {
    this.most = DOMAIN_CUTS.queue + (this.isBusy(clock) ? 0 : 1);
    this.pressed = input.isDown('Mouse0');
    for (const code of input.pressOrder(Object.keys(KEYS))) {
      if (KEYS[code] === 'E' || !world.pointerOverUi) this.add(KEYS[code]);
    }
    this.run(clock, world);
  }

  run(clock, world) {
    const { player } = this;
    const [first] = this.waiting;
    const readyAt = Math.max(this.nextAt, player.nextAttackAt);
    const yields = player.ultimate.waits && player.current.full;
    if (!first || yields || clock < readyAt - EPSILON) return;
    this.waiting = this.waiting.slice(1);
    const onTime = clock - readyAt < TICK - EPSILON;
    this.nextAt = (onTime ? readyAt : clock) + this.press(first, clock, world);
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
    const from = { x: player.x, y: player.y };
    if (this.strike(target, multiplier, clock, world)) {
      player.charge('cut', target);
      player.shadows.record(...DaggerArt.domainPose(key, index, target));
      if (key === 'E') this.chain(index, target, clock, world);
      else DaggerArt.domainDash(player, from, this.step(target, clock, world), target, world);
      this.answer(index, world);
    }
    player.strikes.push({ at: clock + every / 2, run: (now) => {
      if (this.strike(target, multiplier * shadow, now, world, 'burst')) DaggerArt.domainEcho(player, key, index, target, world);
    } });
    return every;
  }

  chain(index, target, clock, world) {
    this.player.body.play('throw', clock, DaggerArt.toward(this.player, target));
    DaggerArt.domainChain(this.player, index, target, world);
  }

  step(target, clock, world, gone = DOMAIN_STEP.gone) {
    const { player } = this;
    const spot = BoltStep.across(player, target, player.domain, world);
    if (!spot) return BoltStep.beyond(player, target);
    player.goneUntil = clock + gone;
    player.glide(spot, DOMAIN_STEP.travel, clock);
    player.strikes.push({ at: clock + gone, run: (now) => player.body.play('land', now, DaggerArt.toward(spot, target)) });
    return spot;
  }

  answer(index, world) {
    const { place } = this.player;
    const { sound, gain, rise, heavier } = DAGGER_DOMAIN_CUTS.answer;
    if (place.center) world.sound(sound, { at: place.answer(index), gain: gain + heavier * this.row.finished, pitch: 1 + rise * Math.max(0, this.row.marks.length - 1) });
  }

  finish(row, target, clock, world) {
    const { player } = this;
    const { finisher } = DOMAIN_CUTS;
    const { finished } = this.row;
    const { delay = 0 } = row;
    const share = DomainCuts.worth(row, target) / row.hits;
    for (let index = 0; index < row.hits; index++) {
      player.strikes.push({ at: clock + delay + (finisher * index) / row.hits, run: (now) => {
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
    if (target) this.close(row, target, clock, world);
    this.sing(finished, world);
    return finisher;
  }

  close({ id }, target, clock, world) {
    const { player } = this;
    if (id === 'gallows') {
      player.body.play('throw', clock, DaggerArt.toward(player, target));
      return;
    }
    if (id === 'execution') DaggerArt.leap(player, target, world);
    this.step(target, clock, world, DOMAIN_STEP.finisher);
  }

  sing(finished, world) {
    const { done, swell } = DAGGER_DOMAIN_CUTS;
    const again = Math.min(3, finished - 1);
    world.sound(done.sound, { pitch: 1 + done.rise * again });
    world.sound(swell.sound, { gain: swell.gain + swell.louder * again, pitch: 1 - swell.lower * again });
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
