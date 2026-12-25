import { DuelBot } from './DuelBot.mjs';

export class KatanaBot extends DuelBot {
  fight() {
    if (this.holds) this.draw();
    else this.chain();
  }

  chain() {
    const { player, skill, clock, random } = this;
    if (clock < this.nextTapAt || player.isStaggered(clock)) return;
    if (player.moon.phase >= skill.wants) {
      this.holds = true;
      this.releaseAt = null;
      this.hold.add('Mouse0');
      this.press('Mouse0');
      return;
    }
    if (clock < player.nextAttackAt - 0.05) return;
    this.press('Mouse0');
    this.nextTapAt = clock + 0.4 + skill.pause * random() * 2;
  }

  draw() {
    const { player, clock, skill, random } = this;
    const { heavy } = player;
    if (heavy.holding && (!heavy.charging || !heavy.isFull(clock))) return;
    if (heavy.charging) {
      this.releaseAt ??= clock + skill.late * random();
      if (clock < this.releaseAt) return;
    }
    this.hold.delete('Mouse0');
    this.holds = false;
    this.nextTapAt = clock + 0.05;
  }
}
