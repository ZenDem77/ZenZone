import { BLOOD } from '../data/reaper/blood.js';
import { REAPER_CHAPTERS, REAPER_FLOW } from '../data/reaper/scrollChapters.js';
import { PageWatcher } from './PageWatcher.js';

const MOST = BLOOD.marks.length;
const LOOP = ['wound', 'butchery', 'drink'];

export class ReaperWatcher extends PageWatcher {
  constructor(record) {
    super(record, { chapters: REAPER_CHAPTERS, flow: REAPER_FLOW });
    this.path = [];
    this.paidAt = -Infinity;
    this.drankAt = -Infinity;
    this.lowAt = -Infinity;
    this.agonyUntil = -Infinity;
  }

  update(clock, player) {
    this.path = player.path;
    return super.update(clock, player);
  }

  within(at, window) {
    return this.clock - at <= window;
  }

  onSwing({ bleeds }) {
    this.paidAt = -Infinity;
    this.drankAt = -Infinity;
    if (bleeds) this.score('swings');
  }

  onBlood(mark) {
    if (mark === MOST) this.score('fullBlood');
  }

  onDrink(phase, clock) {
    if (this.within(this.lowAt, this.flow.low)) this.score('climb');
    this.lowAt = -Infinity;
    if (phase < MOST) return;
    this.drankAt = clock;
    this.score('fullDrink');
    this.join('drink', LOOP, 'loop');
  }

  onCombo(route) {
    if (route === 'swings') return;
    if (this.clock <= this.agonyUntil) this.score('agonyCombo');
    if (route === 'wound' && this.within(this.paidAt, this.flow.payback)) this.score('payback');
    if (route === 'butchery' && this.within(this.drankAt, this.flow.encore)) this.score('encore');
    this.paidAt = -Infinity;
    this.drankAt = -Infinity;
    this.score(route);
    this.join(route, LOOP, 'loop');
  }

  pay() {
    if (this.path.length > 0) this.paidAt = this.clock;
  }

  onDodge() {
    this.pay();
  }

  onHook(perfect) {
    this.pay();
    if (perfect) this.score('perfectHook');
  }

  onHurt(type) {
    if (type === 'red' || type === 'gold') this.joinFight().hurt = true;
  }

  onFloor() {
    this.lowAt = this.clock;
  }

  onDread() {
    this.score('dread');
  }

  onAgony(clock) {
    this.agonyUntil = clock + this.flow.agony;
  }
}
