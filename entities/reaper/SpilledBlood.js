import { BLOOD } from '../../data/reaper/blood.js';

const { marks: MARKS } = BLOOD;
const EDGE = 1e-6;

export class SpilledBlood {
  constructor() {
    this.share = 0;
    this.spends = 0;
  }

  get most() {
    return MARKS.at(-1).share;
  }

  get phase() {
    return MARKS.filter(({ share }) => this.share >= share - EDGE).length;
  }

  get full() {
    return this.phase === MARKS.length;
  }

  get filled() {
    return this.share / this.most;
  }

  set(share) {
    this.share = Math.min(this.most, Math.max(0, Number.isFinite(share) ? share : 0));
  }

  change(action) {
    const before = this.phase;
    action();
    return this.phase > before ? this.phase : null;
  }

  spill(player, cost = BLOOD.cost) {
    return this.change(() => {
      const wanted = Math.min(cost, this.most - this.share);
      const room = Math.max(0, player.hp / player.maxHp - BLOOD.floor);
      const paid = Math.min(wanted, room);
      player.hp -= paid * player.maxHp;
      this.set(this.share + paid + (wanted - paid) * BLOOD.drained);
    });
  }

  bleed(player, cost) {
    return this.change(() => {
      const paid = Math.min(cost, this.most - this.share, Math.max(0, player.hp / player.maxHp - BLOOD.floor));
      player.hp -= paid * player.maxHp;
      this.set(this.share + paid);
    });
  }

  lose(type) {
    const loss = BLOOD.losses[type] ?? 0;
    const lost = Math.min(this.share, BLOOD.halves.includes(type) ? this.share * loss : loss);
    this.set(this.share - lost);
    return lost;
  }

  drink(player, share) {
    const amount = Math.min(this.share, share);
    if (amount > 0) this.spends++;
    this.set(this.share - amount);
    player.heal(amount * player.maxHp);
    return amount;
  }
}
