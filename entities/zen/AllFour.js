import { SpokenLine } from '../../cinematics/SpokenLine.js';
import { ZEN_LINES } from '../../data/zenLines.js';
import { AllFourArt } from '../../render/zen/AllFourArt.js';
import { FriendEcho } from './FriendEcho.js';
import { ZenSkill } from './ZenSkill.js';

export class AllFour extends ZenSkill {
  constructor(boss, settings) {
    super(boss, settings);
    this.used = false;
    this.step = 0;
    this.stage = 'gather';
    this.stageAt = -Infinity;
    this.echo = null;
    this.speech = null;
    this.landed = null;
    this.night = 0;
  }

  get casting() {
    return this.boss.script?.name === 'allFour';
  }

  get finishing() {
    return this.boss.state === 'windup' && this.boss.moveId === this.settings.finisher;
  }

  get due() {
    const { boss, settings } = this;
    return !this.used && boss.ultimate.used && boss.hp <= boss.maxHp * settings.when;
  }

  get stageTime() {
    return this.boss.time - this.stageAt;
  }

  begin(world) {
    const { boss } = this;
    if (!this.due || world.skyWaits || !boss.ultimate.hasRoom(world)) return false;
    boss.brain.interrupted();
    boss.knockback = null;
    boss.startScript('allFour', world);
    this.enter('gather');
    world.sound('allCall', { at: boss });
    return true;
  }

  enter(stage) {
    this.stage = stage;
    this.stageAt = this.boss.time;
  }

  run(dt, clock, world) {
    const { boss, settings } = this;
    if (!world.player.alive) {
      boss.settle();
      return;
    }
    boss.glideTo(settings.spot, dt, settings.gather);
    this[this.stage](world);
  }

  gather(world) {
    if (this.stageTime >= this.settings.gather) this.call(world);
  }

  call(world) {
    const { boss, settings, step } = this;
    const call = settings.calls[step];
    this.enter('attack');
    this.echo = new FriendEcho(boss, { ...call, from: AllFourArt.lightAt(boss, step, 0) }, settings, world);
    this.echo.friend.damageValue *= settings.share;
    boss.hazards.push(this.echo);
    this.say(step, world);
    world.sound('friendsArrive', { at: this.echo.friend });
  }

  attack(world) {
    const { echo, settings } = this;
    if (!echo.landed && this.stageTime < settings.longest) return;
    if (this.stageTime < settings.longest && echo.age < echo.struckAt + settings.pause) return;
    this.step++;
    if (this.step < settings.calls.length) {
      this.call(world);
      return;
    }
    this.enter('join');
    world.sound('allGather', { at: this.boss });
  }

  join(world) {
    const { boss, settings } = this;
    if (this.stageTime < settings.join) return;
    this.used = true;
    this.say(this.step, world);
    boss.script = null;
    boss.brain.refocus(world.player);
    boss.perform(settings.finisher, 0, world);
  }

  say(index, world) {
    this.speech = new SpokenLine([ZEN_LINES.count[index]], { simple: world.game.tutorialProgress.simpleMode, onWord: () => world.sound('zenWord') });
  }

  strikeLast() {
    this.landed = { at: this.boss.time, x: this.boss.x, y: this.boss.y };
  }

  cancel() {
    this.echo = null;
  }

  tick(step) {
    this.speech?.update(step);
    if (this.speech?.finished) this.speech = null;
    this.night = AllFourArt.fade(this.night, this.casting || this.finishing, step);
  }

  renderFloor(ctx, room) {
    AllFourArt.night(ctx, room, this.night);
  }

  render(ctx) {
    if (this.casting) AllFourArt.lights(ctx, this);
    if (this.finishing) AllFourArt.swirl(ctx, this.boss);
    if (this.landed) AllFourArt.burst(ctx, this.landed, this.boss.time - this.landed.at);
  }

  renderLabels(ctx) {
    if (this.casting && this.echo) this.echo.renderLabels(ctx);
    if (this.speech) AllFourArt.line(ctx, this.boss, this.speech);
  }
}
