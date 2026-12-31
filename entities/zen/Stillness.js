import { StillArt } from '../../render/zen/StillArt.js';
import { ZenSkill } from './ZenSkill.js';

const DEAF = ['burn', 'ultimate'];

export class Stillness extends ZenSkill {
  constructor(boss, settings) {
    super(boss, settings);
    this.broken = null;
    this.opened = null;
    this.wokenAt = -Infinity;
  }

  get holding() {
    return this.boss.script?.name === 'still';
  }

  get guarded() {
    return this.holding || this.boss.time === this.wokenAt;
  }

  get left() {
    return this.holding ? Math.max(0, 1 - this.boss.scriptTime / this.settings.hold.time) : 0;
  }

  strike(clock, world) {
    const { boss } = this;
    boss.startScript('still', world);
    boss.weakPoint = this;
    boss.attackVoice('still', world);
  }

  run(dt, clock, world) {
    const { boss, settings } = this;
    if (boss.scriptTime < settings.hold.time) return;
    this.opened = { at: boss.time, x: boss.x, y: boss.y };
    boss.weakPoint = null;
    boss.script = null;
    boss.catchBreath(settings.opening);
    world.sound('stillOpen', { at: boss });
  }

  onStruck(clock, world, attackType) {
    const { boss, settings } = this;
    if (!this.holding || DEAF.includes(attackType) || boss.scriptTime < settings.hold.grace) return;
    this.broken = { at: boss.time, x: boss.x, y: boss.y };
    this.wokenAt = boss.time;
    boss.weakPoint = null;
    boss.script = null;
    world.sound('stillBreak', { at: boss });
    world.camera.shake(settings.shake);
    boss.perform(settings.counter, 0, world);
  }

  renderWindup(ctx) {
    StillArt.gather(ctx, this.boss, this.boss.expression.intensity());
  }

  render(ctx) {
    const { boss, broken, opened } = this;
    if (this.holding) StillArt.hold(ctx, boss, this.left);
    if (broken) StillArt.shatter(ctx, broken, boss.time - broken.at);
    if (opened) StillArt.release(ctx, opened, boss.time - opened.at);
  }

  renderLabels(ctx, world) {
    if (this.holding) StillArt.line(ctx, this.boss, world.game.tutorialProgress.simpleMode);
  }
}
