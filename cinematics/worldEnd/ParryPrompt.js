import { CONFIG } from '../../data/config.js';
import { PARRY_PROMPT, ZEN_ULTIMATE, ZEN_ULTIMATE_TEXT } from '../../data/zenUltimate.js';
import { TOUCH } from '../../data/touch.js';
import { TouchMode } from '../../systems/TouchMode.js';
import { KeyCap } from '../../tutorial/KeyCap.js';
import { TutorialText } from '../../tutorial/TutorialText.js';
import { RisingText } from '../../ui/RisingText.js';
import { Track } from './Track.js';

export class ParryPrompt {
  constructor(scene) {
    this.scene = scene;
  }

  get closesFrom() {
    const { hush, decide } = this.scene.beats;
    return Math.max(hush, decide - PARRY_PROMPT.ring.seconds);
  }

  render(ctx, spot, radius, time) {
    const { beats, result, pressedAt } = this.scene;
    if (result !== null || time < beats.hush - PARRY_PROMPT.lead || time >= beats.decide) return;
    if (time >= this.closesFrom) this.renderRing(ctx, spot, radius, time);
    const below = { x: spot.x, y: spot.y + PARRY_PROMPT.drop };
    if (pressedAt === null) this.renderKey(ctx, below, time);
    else this.renderEarly(ctx, below, time - pressedAt);
  }

  renderRing(ctx, { x, y }, radius, time) {
    const { color, dark, reach, width, fade, missed } = PARRY_PROMPT.ring;
    const { decide } = this.scene.beats;
    const from = this.closesFrom;
    const closing = 1 - (time - from) / (decide - from);
    ctx.save();
    ctx.globalAlpha = Track.smooth(time, from, from + fade) * (this.scene.pressedAt === null ? 1 : missed);
    ctx.beginPath();
    ctx.arc(x, y, radius + reach * closing, 0, Math.PI * 2);
    ctx.strokeStyle = dark;
    ctx.lineWidth = width * 1.9;
    ctx.stroke();
    ctx.shadowColor = color;
    ctx.shadowBlur = width * 3;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.globalAlpha *= 0.55;
    ctx.lineWidth = width * 0.4;
    ctx.stroke();
    ctx.restore();
  }

  renderKey(ctx, { x, y }, time) {
    const { hush, decide } = this.scene.beats;
    const { lead, fade, scale } = PARRY_PROMPT;
    const from = hush - lead;
    const open = time >= decide - ZEN_ULTIMATE.parry.window;
    ctx.save();
    ctx.globalAlpha = Track.smooth(time, from, from + fade);
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    KeyCap.render(ctx, 0, 0, TouchMode.on ? TOUCH.anywhere : CONFIG.skillCluster.icons.defend.key, { pending: open, time, flashing: open });
    ctx.restore();
  }

  renderEarly(ctx, { x, y }, age) {
    const { simpleMode } = this.scene.state.game.tutorialProgress;
    RisingText.render(ctx, TutorialText.pick(ZEN_ULTIMATE_TEXT.early, simpleMode), x, y, age, PARRY_PROMPT.early);
  }
}
