import { ARENA_SINK, MOONGLASS_VIEW } from '../data/arena.js';
import { GlowDisc } from '../effects/GlowDisc.js';
import { BossPicture } from '../render/BossPicture.js';
import { CinematicOverlay } from './CinematicOverlay.js';
import { StoryScene } from './StoryScene.js';
import { Track } from './worldEnd/Track.js';

export class ArenaSink extends StoryScene {
  constructor(world, { down, entry = null, onEnd = () => {} }) {
    super(world, ARENA_SINK.duration);
    this.down = down;
    this.entry = entry;
    this.onEnd = onEnd;
    this.place = world.moonglass.place;
    this.stone = entry && (world.map.landscape.props.find(({ boss }) => boss === entry.id) ?? null);
    this.dimming = 0;
    const { player } = world;
    this.from = { x: player.x, y: player.y };
    const { rings, rise } = ARENA_SINK;
    this.cues = down
      ? [[0, () => world.sound('arenaChoose')], [ARENA_SINK.sink.from, () => world.sound('arenaSink')], ...rings.map((at) => [at, () => this.ripple()])]
      : [[0, () => world.sound('arenaWake')], [rise.from, () => this.ripple()], [rise.to, () => this.ripple()]];
  }

  start() {
    this.world.moonglass.sight = this;
  }

  skip() {}

  finish() {
    this.world.moonglass.sight = null;
    this.onEnd();
  }

  hudAlpha() {
    return this.down ? 0 : Track.smooth(this.time, this.duration * 0.7, this.duration);
  }

  ripple() {
    const { x, y } = this.spot;
    this.world.moonglass.rings.push({ x, y, age: 0 });
  }

  part({ from, to }) {
    return Track.smooth(this.time, from, to);
  }

  get spot() {
    const { walk, rise } = ARENA_SINK;
    const { x, y } = this.place;
    const below = { x, y: y + (this.down ? walk.y : rise.y) };
    const share = this.down ? this.part(walk) : 1 - this.part(rise);
    return { x: this.from.x + (below.x - this.from.x) * share, y: this.from.y + (below.y - this.from.y) * share };
  }

  get sunk() {
    const { sink, rise } = ARENA_SINK;
    return this.down ? this.part(sink) : 1 - this.part(rise);
  }

  posePlayer(ctx, player) {
    const { depth, shrink } = ARENA_SINK.sink;
    const { spot, sunk } = this;
    ctx.globalAlpha *= 1 - sunk;
    ctx.translate(spot.x, spot.y + sunk * depth);
    ctx.scale(1 - sunk * shrink, 1 - sunk * shrink);
    ctx.translate(-player.x, -player.y);
  }

  play(dt) {
    this.world.moonglass.age(dt);
    const { camera } = this.world;
    const share = this.down ? this.part(ARENA_SINK.walk) : 0;
    const { spot } = this;
    camera.frame(this.from.x + (spot.x - this.from.x) * share, this.from.y + (spot.y - this.from.y) * share, camera.restZoom * (1 + (ARENA_SINK.zoom - 1) * share));
  }

  renderMirror(ctx) {
    if (!this.down) return;
    const { shape } = ARENA_SINK;
    const share = this.part(shape);
    const size = shape.size * (0.5 + share * 0.7);
    ctx.save();
    ctx.globalAlpha = 0.85 * share;
    GlowDisc.render(ctx, 0, 0, size * 0.8, this.entry.color, 0.5);
    BossPicture.draw(ctx, this.entry, this.world.game.run, 0, 0, size, MOONGLASS_VIEW.glimpse.color);
    ctx.restore();
  }

  renderWorld(ctx) {
    if (!this.stone) return;
    const share = this.part(ARENA_SINK.stone);
    GlowDisc.render(ctx, this.stone.x, this.stone.y - 62, 90 * share, this.entry.color, 0.75 * share);
  }

  renderScreen(ctx) {
    const { fill, clear } = ARENA_SINK;
    CinematicOverlay.renderFill(ctx, MOONGLASS_VIEW.colors.deep, this.down ? this.part(fill) : 1 - this.part(clear));
  }
}
