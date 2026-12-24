import { COMPANION } from '../data/companion.js';
import { SUBTITLE } from '../data/friends.js';
import { ECHO } from '../data/storyScenes.js';
import { ECHO_LINES } from '../data/storyText.js';
import { FriendRenderer } from '../render/FriendRenderer.js';
import { Subtitle } from '../ui/Subtitle.js';
import { Easing } from './Easing.js';
import { StoryScene } from './StoryScene.js';

export class EchoScene extends StoryScene {
  constructor(world, { id, x, y }) {
    super(world, ECHO.friends[id].duration);
    this.id = id;
    this.at = { x, y };
    this.moment = ECHO.friends[id];
    this.subtitle = new Subtitle((name, options) => world.sound(name, options));
    const { ask, rest } = ECHO_LINES[id];
    const { simpleMode } = world.game.tutorialProgress;
    this.cues = [
      [ECHO.askAt, () => this.subtitle.say(id, ask, simpleMode)],
      ...(rest ? [[this.moment.restAt, () => this.subtitle.say(id, rest, simpleMode)]] : []),
      [this.moment.calmAt, () => world.sound('echoCalm')],
    ];
  }

  get hushed() {
    return true;
  }

  get calm() {
    return this.span(this.moment.calmAt, ECHO.calmTime);
  }

  play(dt) {
    this.subtitle.update(dt);
    const { at, moment } = this;
    const { player } = this.world;
    const nod = moment.nodAt ? Math.sin(Math.PI * this.span(moment.nodAt, ECHO.nodTime)) * ECHO.nod : 0;
    player.aimAngle = Math.atan2(at.y - player.y, at.x - player.x) + nod;
    const close = moment.snowAt !== undefined && this.time > moment.snowAt;
    const side = player.x < at.x ? -1 : 1;
    const spot = close ? { x: at.x + side * ECHO.snow.x, y: at.y + ECHO.snow.y } : { x: player.x + side * 34, y: player.y - COMPANION.follow.lift };
    this.companion.puppet = { mood: 'scene', ...spot, look: at, face: this.calm > 0.6 ? 'open' : 'sad', ease: 2.6 };
    const { x, y } = ECHO.reach;
    const toward = (gap, most) => Math.max(-most, Math.min(most, gap / 2));
    this.frame({ x: at.x + toward(player.x - at.x, x), y: at.y + toward(player.y - at.y, y) }, ECHO.zoom);
  }

  renderWorld(ctx) {
    const { at, id, time, calm, subtitle } = this;
    const seen = Math.min(this.span(0.1, 0.6), 1 - this.span(this.duration - ECHO.leave, ECHO.leave * 0.8));
    ctx.save();
    ctx.globalAlpha *= seen * ECHO.opacity;
    FriendRenderer.figure(ctx, id, at.x, at.y, { face: calm > 0.5 ? 'relieved' : 'calm', time, speaking: subtitle.line?.who === id, scale: ECHO.scale, glow: 0.5 });
    ctx.restore();
    FriendRenderer.orb(ctx, id, at.x, at.y - ECHO.lift - 60 * Easing.in(1 - seen), { opacity: seen, calm, time });
  }

  renderScreen(ctx) {
    super.renderScreen(ctx);
    this.subtitle.render(ctx, SUBTITLE.y);
  }
}
