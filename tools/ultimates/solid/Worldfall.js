import { FALL_SHOT } from '../data/fallShot.js';
import { MEADOW_SHOT } from '../data/meadowShot.js';
import { SOLID } from '../data/solid.js';
import { ZEN_ULTIMATE } from '../../../data/zenUltimate.js';
import { OmenArt } from '../../../render/zen/OmenArt.js';
import { Hero } from '../../../cinematics/worldEnd/Hero.js';
import { InkShow } from '../../../cinematics/worldEnd/InkShow.js';
import { Track } from '../../../cinematics/worldEnd/Track.js';
import { WorldEnd } from '../../../cinematics/worldEnd/WorldEnd.js';
import { Comfort } from '../../../systems/Comfort.js';
import { RockWipe } from './RockWipe.js';
import { SolidInk } from './SolidInk.js';
import { Tint } from '../../../cinematics/worldEnd/Tint.js';
import { FallShot } from './shots/FallShot.js';
import { GapShot } from './shots/GapShot.js';
import { MeadowShot } from './shots/MeadowShot.js';
import { TouchShot } from './shots/TouchShot.js';

export class Worldfall extends WorldEnd {
  constructor(state, assets, ultimate) {
    super(state, assets, ultimate, SOLID.beats, 'solid');
    this.stage = assets.stage;
    this.hero = new Hero(state.player);
    this.heldColor = Tint.linear(this.hero.accent);
    this.stage.dress(this.picture, this.hero);
    this.meadow = new MeadowShot(this.stage);
    this.gap = new GapShot(this.stage);
    this.touch = new TouchShot(this.stage, this.heldColor);
    this.fall = new FallShot(this.stage, this.touch, this.heldColor);
    this.wipe = new RockWipe();
    this.ink = new InkShow(SOLID.ink, new SolidInk(this));
  }

  render(ctx, time) {
    const { state, beats, parried } = this;
    if (time < beats.gap) {
      ctx.drawImage(this.meadow.render(time), 0, 0);
      OmenArt.veil(ctx, state.boss, 1, Track.at(MEADOW_SHOT.veil, time));
      this.renderOmen(ctx, time);
    } else if (time < beats.decide) this.renderGap(ctx, time);
    else if (time < beats.touch) this.ink.render(ctx, time - beats.decide, parried);
    else ctx.drawImage(time < SOLID.leave ? this.touch.render(time, { held: parried }) : this.fall.render(time, parried), 0, 0);
    this.wipe.render(ctx, time);
    if (time >= beats.touch) this.renderFlash(ctx, time);
  }

  renderOmen(ctx, time) {
    const { omenLeave } = SOLID;
    if (time < omenLeave) OmenArt.pull(ctx, this.state.boss, ZEN_ULTIMATE.warning.duration + time, 1, 1 - time / omenLeave);
  }

  renderScreen(ctx) {
    this.renderFlash(ctx, this.time);
  }

  renderGap(ctx, time) {
    ctx.drawImage(this.gap.render(time), 0, 0);
    const spot = this.stage.eye.project(this.gap.heroHeart(time));
    this.prompt.render(ctx, spot, spot.scale * 1.15, time);
  }

  renderFlash(ctx, time) {
    const opacity = Comfort.flash(Math.max(Track.at(FALL_SHOT.white, time), Track.at(FALL_SHOT.strike, time)));
    if (opacity <= 0) return;
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.fillStyle = SOLID.white;
    ctx.fillRect(0, 0, 1280, 720);
    ctx.restore();
  }
}
