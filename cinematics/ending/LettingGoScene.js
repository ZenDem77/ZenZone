import { CONFIG } from '../../data/config.js';
import { ENDING_TIMING, ENDING_VIEW } from '../../data/ending.js';
import { KEEPSAKES } from '../../data/keepsakes.js';
import { ZEN_LINES } from '../../data/zenLines.js';
import { CrystalReward } from '../../effects/CrystalReward.js';
import { KeepsakeRenderer } from '../../render/KeepsakeRenderer.js';
import { Easing } from '../Easing.js';
import { EndingScene } from './EndingScene.js';

const { zen, hero, shoulder } = ENDING_VIEW;

export class LettingGoScene extends EndingScene {
  constructor(stage) {
    super(stage, ENDING_TIMING.lettingGo);
    const { farewellAt, goAt, returnAt, crystalAt } = this.timing;
    this.reward = new CrystalReward(zen.x - (stage.keepsake ? 34 : 0), zen.y + 20, CONFIG.bossOutro.crystal);
    this.cues = [
      [farewellAt, () => this.say(ZEN_LINES.farewell)],
      [goAt, () => this.say(ZEN_LINES.go)],
      [goAt + 0.3, () => stage.sound('claspGlint')],
      [returnAt, () => stage.stopSound('endingWind')],
      [crystalAt, () => { if (stage.crystal) stage.sound('crystalGain'); else if (stage.keepsake) stage.sound('keepsakeGain'); }],
    ];
  }

  draw(ctx) {
    const { stage, timing, time } = this;
    const turned = Easing.inOut(this.span(timing.turnAt, 0.7));
    const back = Easing.inOut(this.span(timing.returnAt, timing.returnTime));
    const beside = { x: zen.x + 6, y: zen.y + 72 + 14 * turned };
    const home = { x: hero.x + shoulder.x, y: hero.y + shoulder.y };
    const snow = this.between(beside, home, back);
    const glint = Math.sin(Math.PI * this.span(timing.goAt + 0.3, timing.glintTime));
    const risen = Easing.inOut(this.span(timing.returnAt + 0.6, 1.4));
    const turning = back > 0 && back < 1 ? -1 : 1;
    stage.inWorld(ctx, { x: 0, y: zen.y + 36 + 60 * Easing.inOut(this.span(timing.returnAt, 2.4)), zoom: this.zoom }, () => {
      stage.floor(ctx);
      stage.laid(ctx);
      stage.zen(ctx, { face: 'zenPeace', kneel: (1 - risen) * 0.65, glint, look: { x: 0, y: 1 } });
      if (stage.crystal) this.reward.render(ctx, time - timing.crystalAt);
      if (stage.keepsake) this.renderKeepsake(ctx);
      stage.player(ctx, hero);
      stage.companion(ctx, { ...snow, face: back >= 1 ? 'sad' : 'open', look: { x: 0, y: turned > 0.5 && back < 1 ? turning : -1 } });
      stage.snowfall(ctx, 0.7 + risen * 0.3);
    });
  }

  renderKeepsake(ctx) {
    const { grow, rise, riseTime } = CONFIG.bossOutro.crystal;
    const age = this.time - this.timing.crystalAt - 0.25;
    if (age <= 0) return;
    const x = zen.x + (this.stage.crystal ? 34 : 0);
    const y = zen.y + 20 - rise * Easing.out(Easing.clamp01(age / riseTime));
    this.stage.glow(ctx, { x, y }, 70, KEEPSAKES.zen.colors.light, 0.5);
    KeepsakeRenderer.icon(ctx, 'zen', x, y, 15 * Easing.outBack(Easing.clamp01(age / grow), 1.6));
  }
}
