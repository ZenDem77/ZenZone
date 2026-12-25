import { WORLD_END, ZEN_ULTIMATE } from '../../data/zenUltimate.js';
import { CONFIG } from '../../data/config.js';
import { ParryPrompt } from './ParryPrompt.js';
import { RoomPicture } from './RoomPicture.js';
import { StitchedFloor } from './StitchedFloor.js';
import { Track } from './Track.js';

export class WorldEnd {
  constructor(state, { worlds, score }, ultimate, beats, version) {
    const { player, boss } = state;
    this.state = state;
    this.ultimate = ultimate;
    this.beats = beats;
    this.time = 0;
    this.halted = true;
    this.landed = false;
    this.result = null;
    this.pressedAt = null;
    this.damage = 0;
    this.start = { x: player.x, y: player.y, angle: player.aimAngle, side: player.sweepSide ?? 1, facing: boss.angle, lights: [boss, player].map(({ radius, groundLight }) => ({ radius, color: '#000000', opacity: 0, ...groundLight })) };
    this.picture = RoomPicture.take(state, { furnished: true });
    this.floor = new StitchedFloor(ZEN_ULTIMATE.spots.player, worlds, RoomPicture.take(state), version);
    this.sound = score.player(version, state.game.audio);
    this.prompt = new ParryPrompt(this);
  }

  get duration() {
    return this.beats.free;
  }

  get finished() {
    return this.time >= this.duration;
  }

  get covers() {
    return !this.landed;
  }

  get parried() {
    return this.result === 'parry';
  }

  get part() {
    if (this.result === null) return 'before';
    return this.parried ? 'parry' : 'hit';
  }

  get partTime() {
    return this.result === null ? this.time : this.time - this.beats.decide;
  }

  get nowTime() {
    return this.time + (this.halted ? 0 : this.state.game.accumulator);
  }

  get shownTime() {
    return Math.min(this.beats.land, this.nowTime);
  }

  update(realDt) {
    if (this.halted) this.resume();
    if (this.state.game.input.wasPressed(CONFIG.skillCluster.icons.defend.input)) this.press();
    this.time = Math.min(this.duration, this.time + realDt);
    this.settle();
    this.followSound(realDt);
  }

  resume() {
    this.halted = false;
    this.sound.play(this.part, this.partTime);
    if (this.landed) this.sound.release();
  }

  halt() {
    this.halted = true;
    this.sound.halt();
  }

  followSound(realDt) {
    const heard = this.sound.position(this.part);
    if (heard === null) return;
    const { ease, jump } = WORLD_END.drift;
    const drift = heard - this.partTime;
    this.time = Math.min(this.duration, this.time + (Math.abs(drift) > jump ? drift : drift * Math.min(1, realDt * ease)));
  }

  press() {
    const { hush, decide } = this.beats;
    if (this.result !== null || this.pressedAt !== null || this.time < hush) return;
    this.pressedAt = this.time;
    if (this.time >= decide - ZEN_ULTIMATE.parry.window) this.decide('parry');
  }

  settle() {
    if (this.result === null && this.time >= this.beats.decide) this.decide('hit');
    if (!this.landed && this.time >= this.beats.land) this.land();
  }

  decide(result) {
    this.result = result;
    this.time = Math.max(this.time, this.beats.decide);
    this.sound.play(this.part, this.partTime);
  }

  land() {
    const { state, beats } = this;
    this.landed = true;
    this.sound.release();
    state.floor = this.floor;
    state.camera.shake(this.parried ? beats.softShake : beats.shake);
    this.damage = this.ultimate.land(this.parried, state);
  }

  hudAlpha() {
    return Track.smooth(this.time, this.beats.land, this.beats.land + WORLD_END.hudFade);
  }

  hidesPlayer() {
    return false;
  }

  playerLift() {
    return 0;
  }

  renderCover(ctx) {
    this.render(ctx, this.shownTime);
  }

  renderLanding() {}

  renderUnder() {}

  renderOver() {}

  renderScreen() {}
}
