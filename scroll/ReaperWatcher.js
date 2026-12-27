import { BLOOD } from '../data/reaper/blood.js';
import { REAPER_CHAPTERS, REAPER_FLOW } from '../data/reaper/scrollChapters.js';
import { PageWatcher } from './PageWatcher.js';

const MOST = BLOOD.marks.length;
const PATH = ['laughing', 'psycho', 'death'];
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

  get steps() {
    return PATH;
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
    if (!bleeds) return;
    this.trigger('swings');
    this.score('swings');
  }

  onBlood(mark) {
    this.trigger(mark < MOST ? 'half' : 'full');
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

  onWoundOpened() {
    this.trigger('wounded');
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
    if (this.path.length === 0) return;
    this.paidAt = this.clock;
    this.trigger('paid');
  }

  onDodge(type) {
    this.onFaced(type);
    this.pay();
  }

  onHook(perfect) {
    this.onFaced('gold');
    this.pay();
    if (perfect) this.score('perfectHook');
  }

  onHurt(type) {
    this.onFaced(type);
    if (type === 'red' || type === 'gold') this.joinFight().hurt = true;
  }

  onFloor() {
    this.lowAt = this.clock;
    this.trigger('floor');
  }

  onDread() {
    this.score('dread');
  }

  onAgony(clock) {
    this.agonyUntil = clock + this.flow.agony;
  }
}
