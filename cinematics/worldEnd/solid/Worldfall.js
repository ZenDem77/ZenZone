import { CONFIG } from '../../../data/config.js';
import { FALL_SHOT } from '../../../data/worldEnd/fallShot.js';
import { LAND_SHOT } from '../../../data/worldEnd/landShot.js';
import { SOLID } from '../../../data/worldEnd/solid.js';
import { ZEN_ULTIMATE_TEXT } from '../../../data/zenUltimate.js';
import { OmenArt } from '../../../render/zen/OmenArt.js';
import { Comfort } from '../../../systems/Comfort.js';
import { TutorialText } from '../../../tutorial/TutorialText.js';
import { Hero } from '../Hero.js';
import { InkShow } from '../InkShow.js';
import { Tint } from '../Tint.js';
import { Track } from '../Track.js';
import { WorldEnd } from '../WorldEnd.js';
import { Aftermath } from './Aftermath.js';
import { AirRing } from './AirRing.js';
import { ImpactFrames } from './ImpactFrames.js';
import { RockWipe } from './RockWipe.js';
import { SolidInk } from './SolidInk.js';
import { Stage } from './Stage.js';
import { FallShot } from './shots/FallShot.js';
import { GapShot } from './shots/GapShot.js';
import { LandShot } from './shots/LandShot.js';
import { MeadowShot } from './shots/MeadowShot.js';
import { TouchShot } from './shots/TouchShot.js';
import { ScreenFit } from '../../../systems/ScreenFit.js';

export class Worldfall extends WorldEnd {
  constructor(state, assets, ultimate) {
    super(state, assets, ultimate, SOLID.beats, 'solid');
    this.stage = assets.stage;
    this.sharpness = assets.sharpness;
    this.hero = new Hero(state.player);
    this.heldColor = Tint.linear(this.hero.accent);
    this.stage.dress(this.picture, this.hero, this.floor.picture);
    this.meadow = new MeadowShot(this.stage, this.start);
    this.gap = new GapShot(this.stage);
    this.touch = new TouchShot(this.stage, this.heldColor);
    this.fall = new FallShot(this.stage, this.touch, this.heldColor);
    this.landing = new LandShot(this.stage, this.heldColor);
    this.impact = new ImpactFrames(this.fall);
    this.ring = new AirRing();
    this.wipe = new RockWipe();
    this.ink = new InkShow(SOLID.ink, new SolidInk(this));
  }

  render(ctx, time) {
    const { beats, parried } = this;
    if (time < beats.gap) {
      Stage.show(ctx, this.meadow.render(time));
      this.renderLine(ctx, time);
    } else if (time < beats.decide) this.renderGap(ctx, time);
    else if (time < beats.touch) this.ink.render(ctx, time - beats.decide, parried);
    else if (time < SOLID.leave) Stage.show(ctx, this.touch.render(time, { held: parried }));
    else if (!parried && this.impact.covers(time)) this.impact.render(ctx, time);
    else Stage.show(ctx, this.fall.render(time, parried));
    this.wipe.render(ctx, time);
    if (time >= beats.touch) this.renderFlash(ctx, time);
  }

  update(realDt) {
    super.update(realDt);
    this.state.game.sharpen(this.finished ? 1 : this.sharpness);
  }

  land() {
    super.land();
    if (!this.parried) this.state.muffle(LAND_SHOT.muffle);
    const { peak, ...times } = LAND_SHOT.kick;
    this.state.camera.zoomPunch({ ...times, peak: 1 + (peak - 1) * Comfort.shake * LAND_SHOT.force[this.parried ? 'parry' : 'hit'] });
    this.floor.after = new Aftermath(this.landing, { held: this.parried, begins: this.beats.free - this.beats.land });
  }

  get landsNow() {
    return this.landed && !this.finished && !this.stage.lost;
  }

  hidesPlayer() {
    return this.landsNow;
  }

  renderOver(ctx) {
    if (this.landsNow) this.renderLanding(ctx, Math.min(this.beats.free, this.nowTime) - this.beats.land);
  }

  renderLanding(ctx, age) {
    const { player } = this.state;
    this.ring.render(ctx, this.floor, age, LAND_SHOT.force[this.parried ? 'parry' : 'hit']);
    Stage.show(ctx, this.landing.render(age, { held: this.parried, aim: player.aimAngle, side: player.sweepSide ?? 1 }));
  }

  leaving(time) {
    return 1 - Track.smooth(time, 0, SOLID.hudLeave);
  }

  hudAlpha() {
    return Math.max(this.leaving(this.time), super.hudAlpha());
  }

  renderLine(ctx, time) {
    const opacity = this.leaving(time);
    if (opacity <= 0) return;
    ctx.save();
    ctx.translate(ScreenFit.side, 0);
    OmenArt.line(ctx, TutorialText.pick(ZEN_ULTIMATE_TEXT.line, this.state.game.tutorialProgress.simpleMode), 1, opacity);
    ctx.restore();
  }

  renderScreen(ctx) {
    this.renderFlash(ctx, this.time);
  }

  renderGap(ctx, time) {
    Stage.show(ctx, this.gap.render(time));
    const spot = this.stage.eye.project(this.gap.heroHeart(time));
    this.prompt.render(ctx, spot, spot.scale * 1.15, time);
  }

  renderFlash(ctx, time) {
    const opacity = Comfort.flash(Math.max(Track.at(FALL_SHOT.white, time), Track.at(FALL_SHOT.strike, time)));
    if (opacity <= 0) return;
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.fillStyle = SOLID.white;
    ctx.fillRect(0, 0, CONFIG.canvas.width, CONFIG.canvas.height);
    ctx.restore();
  }
}
