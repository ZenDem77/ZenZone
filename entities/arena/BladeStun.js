const BREAKS = ['blade', 'strikeBack'];

export class BladeStun {
  constructor({ count, wear, marks = [] }) {
    this.count = count;
    this.wear = wear;
    this.marks = marks;
    this.gainedAt = -Infinity;
    this.seen = null;
    this.reset();
  }

  get left() {
    return this.count - this.broken;
  }

  get full() {
    return this.left <= 0;
  }

  get value() {
    return this.broken / this.count;
  }

  add(kind, time) {
    if (!BREAKS.includes(kind) || this.full) return;
    this.broken++;
    this.gainedAt = time;
  }

  mend() {
    this.broken = Math.max(0, this.broken - 1);
  }

  watch() {}

  watchBoss({ hp, maxHp, time }) {
    const lost = Math.max(0, (this.hp ?? hp) - hp) / maxHp;
    this.hp = hp;
    this.worn += lost / this.wear;
    while (this.worn >= 1) {
      this.worn -= 1;
      this.add('blade', time);
    }
  }

  reset() {
    this.broken = 0;
    this.worn = 0;
    this.hp = null;
  }
}
