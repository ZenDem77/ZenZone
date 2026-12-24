import { CHARM_WAKE, COMPANION } from '../data/companion.js';
import { COMPANION_TEXT } from '../data/companionText.js';
import { GlowDisc } from '../effects/GlowDisc.js';
import { CompanionRenderer } from '../render/CompanionRenderer.js';
import { Song } from '../systems/Song.js';
import { Easing } from './Easing.js';
import { StoryScene } from './StoryScene.js';

export class CharmWake extends StoryScene {
  constructor(world, charm) {
    super(world, CHARM_WAKE.duration);
    const { lift, crack, yawn, open, hop } = CHARM_WAKE;
    this.from = { x: charm.x, y: charm.y };
    this.cues = [
      [lift.at, () => world.sound('charmLift')],
      [crack.at, () => world.sound('charmOpen')],
      [yawn, () => world.sound('snowYawn', { at: this.spot })],
      [open, () => world.sound('snowChirp', { at: this.spot })],
      [hop, () => { this.companion.hop(); world.sound('snowTrill', { at: this.spot }); }],
    ];
    const { player } = world;
    const side = charm.x >= player.x ? 1 : -1;
    this.top = { x: player.x + side * 40, y: player.y - CHARM_WAKE.lift.height };
    this.spot = { x: this.top.x, y: this.top.y + CHARM_WAKE.tumble.height };
  }

  start() {
    this.world.game.run.companion.found = true;
    this.companion.reset();
    this.companion.place(this.top);
    this.play();
  }

  get score() {
    return this.time > CHARM_WAKE.open ? Song.score('lonely') : null;
  }

  get charm() {
    const { lift } = CHARM_WAKE;
    const share = Easing.inOut(this.span(lift.at, lift.time));
    return { x: this.from.x + (this.top.x - this.from.x) * share, y: this.from.y + (this.top.y - this.from.y) * share };
  }

  play() {
    const { tumble, open, zoom } = CHARM_WAKE;
    const share = this.span(tumble.at, tumble.time);
    const awake = this.time >= open;
    this.companion.puppet = {
      mood: 'scene',
      x: this.spot.x,
      y: this.top.y + (this.spot.y - this.top.y) * Easing.out(share),
      ease: 12,
      opacity: share > 0 ? 1 : 0,
      face: awake ? 'wide' : 'closed',
      look: this.world.player,
      still: !awake,
      squash: share > 0 && share < 1 ? Math.sin(share * Math.PI) * 0.3 : awake ? 0 : 0.1,
    };
    this.frame({ x: (this.world.player.x + this.spot.x) / 2, y: this.world.player.y - 14 }, zoom);
  }

  finish() {
    const { world } = this;
    this.companion.place(this.spot);
    world.tell(COMPANION_TEXT.met);
    world.game.saveRun();
  }

  renderWorld(ctx) {
    const { crack, tumble } = CHARM_WAKE;
    const { x, y } = this.charm;
    const open = this.span(crack.at, crack.time);
    const gone = this.span(tumble.at + tumble.time, 0.8);
    ctx.save();
    ctx.globalAlpha = 1 - gone;
    GlowDisc.render(ctx, x, y, 40 + open * 70, COMPANION.colors.glow, 0.5 + open * 0.5);
    CompanionRenderer.charm(ctx, x, y, COMPANION.radius, { open });
    ctx.restore();
  }
}
