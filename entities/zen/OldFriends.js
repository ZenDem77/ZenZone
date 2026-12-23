import { FriendArt } from '../../render/zen/FriendArt.js';
import { FriendEcho } from './FriendEcho.js';
import { ZenSkill } from './ZenSkill.js';

export class OldFriends extends ZenSkill {
  constructor(boss, settings) {
    super(boss, settings);
    this.waiting = [];
    this.call = null;
  }

  get echo() {
    return this.boss.hazards.find((hazard) => hazard instanceof FriendEcho) ?? null;
  }

  get pending() {
    return this.echo !== null && !this.echo.landed;
  }

  prepare() {
    if (this.waiting.length === 0) this.waiting = [...this.settings.calls].sort(() => Math.random() - 0.5);
    this.call = this.waiting.pop();
  }

  strike(clock, world) {
    const { boss, call, settings } = this;
    const from = FriendArt.lightAt(boss, settings.calls, call, call, 1);
    boss.hazards.push(new FriendEcho(boss, { ...call, from }, settings, world));
    boss.attackVoice('friends', world);
  }

  renderWindup(ctx) {
    FriendArt.lights(ctx, this.boss, this.settings.calls, this.call);
  }

  renderLabels(ctx) {
    this.echo?.renderLabels(ctx);
  }
}
