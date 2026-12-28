import { CONFIG } from '../../data/config.js';
import { KIYO_BODY } from '../../data/kiyo/body.js';
import { KIYO_LAKE } from '../../data/kiyo/lake.js';
import { STORY_SCENE } from '../../data/storyScenes.js';
import { KiyoGlimpse } from '../../entities/kiyo/KiyoGlimpse.js';
import { KiyoWake } from '../../entities/kiyo/KiyoWake.js';
import { KiyoHeadArt } from '../../render/kiyo/KiyoHeadArt.js';
import { KiyoSkin } from '../../render/kiyo/KiyoSkin.js';
import { KiyoWater } from '../../render/kiyo/KiyoWater.js';
import { CinematicOverlay } from '../CinematicOverlay.js';
import { Easing } from '../Easing.js';
import { StoryScene } from '../StoryScene.js';
import { Track } from '../worldEnd/Track.js';

export class FirstSight extends StoryScene {
  constructor(world, lair) {
    super(world, KIYO_LAKE.sight.duration);
    this.lair = lair;
    const { player } = world;
    const { lake } = lair;
    this.toward = Math.atan2(player.y - lake.y, player.x - lake.x);
    this.wake = new KiyoWake();
    this.crest = null;
    const { hump, shadow, wave, eyes, back } = KIYO_LAKE.sight;
    this.hump = new KiyoGlimpse('coil', this.at(hump.at), this.toward + hump.turn, 1, hump.look);
    this.shadow = new KiyoGlimpse('shadow', this.at(shadow.at), this.toward + shadow.turn, -1, shadow.look);
    this.cues = [
      [0, () => world.sound('sightDrain')],
      [wave.from, () => world.sound('sightWake')],
      [hump.from, () => this.surface()],
      [hump.from + hump.look.time * 0.72, () => world.sound('sightSink')],
      [shadow.from, () => world.sound('sightDeep')],
      [eyes.from, () => world.sound('sightEyes')],
      [back, () => world.sound('sightReturn')],
    ];
  }

  get hushed() {
    return true;
  }

  at([along, aside]) {
    const { lake } = this.lair;
    const { toward } = this;
    const reach = lake.minRadius;
    return { x: lake.x + (Math.cos(toward) * along - Math.sin(toward) * aside) * reach, y: lake.y + (Math.sin(toward) * along + Math.cos(toward) * aside) * reach };
  }

  start() {
    this.lair.glimpse = null;
    this.lair.sight = this;
  }

  surface() {
    const { world, hump } = this;
    const { spray } = KIYO_LAKE.sight.hump;
    world.sound('sightCoil');
    for (const along of spray.along) {
      for (const side of [-1, 1]) {
        const { x, y } = hump.pointAt(along);
        const angle = hump.angle + (Math.PI / 2) * side;
        world.water.interaction.spray({ x: x + Math.cos(angle) * spray.out, y: y + Math.sin(angle) * spray.out }, spray.count, spray.scale, angle, spray.arc);
      }
    }
  }

  skip() {}

  finish() {
    this.lair.sight = null;
    this.lair.log.seen = true;
    this.world.game.saveRun();
  }

  get presence() {
    const { glide, back } = KIYO_LAKE.sight;
    return Math.min(this.span(0, glide), 1 - this.span(back, this.duration - back));
  }

  get farZoom() {
    const { camera } = this.world;
    return Math.min(camera.restZoom, camera.viewHeight / (2 * this.lair.lake.maxRadius + KIYO_LAKE.sight.margin));
  }

  play(dt) {
    const { hump, shadow, wave } = KIYO_LAKE.sight;
    const { time } = this;
    const riding = time >= wave.from && time < wave.to;
    const before = this.crest;
    this.crest = riding ? this.at(this.ride(wave)) : null;
    const speed = riding && before ? Math.hypot(this.crest.x - before.x, this.crest.y - before.y) / dt : 0;
    this.wake.update(dt, this.crest, speed, { width: wave.width, on: riding });
    if (time >= hump.from && this.hump.alive) this.hump.update(dt);
    if (time >= shadow.from && this.shadow.alive) this.shadow.update(dt);
    this.look();
  }

  ride({ from, to, path: [start, bend, end] }) {
    const share = Easing.clamp01((this.time - from) / (to - from));
    const way = share * (0.6 + 0.4 * share);
    return start.map((value, axis) => (1 - way) ** 2 * value + 2 * way * (1 - way) * bend[axis] + way * way * end[axis]);
  }

  look() {
    const { camera } = KIYO_LAKE.sight;
    const { restZoom } = this.world.camera;
    const zoom = Track.at(camera.zoom, this.time);
    this.frame(this.at(Track.at(camera.at, this.time)), zoom < 1 ? this.farZoom + (restZoom - this.farZoom) * zoom : restZoom * zoom);
  }

  get stirs() {
    const { time } = this;
    const { hump, shadow } = KIYO_LAKE.sight;
    const spots = this.crest ? [this.crest] : [];
    if (time >= hump.from && this.hump.swell > 0.3) spots.push(...this.hump.stations.filter(({ z }) => z > -1));
    if (time >= shadow.from && this.shadow.alive && this.shadow.crest) spots.push(this.shadow.crest);
    return spots.map(({ x, y }) => ({ x, y, radius: KIYO_BODY.girth.trunk }));
  }

  get gaze() {
    const { lake } = this.lair;
    const { size, inside } = KIYO_LAKE.sight.eyes;
    const reach = lake.radiusAt(this.toward) - inside;
    return { x: lake.x + Math.cos(this.toward) * reach, y: lake.y + Math.sin(this.toward) * reach, angle: this.toward, radius: size };
  }

  get eyes() {
    const { open } = KIYO_LAKE.sight.eyes;
    return Track.at(open, this.time);
  }

  renderUnder(ctx) {
    const { dark, hump, shadow } = KIYO_LAKE.sight;
    ctx.save();
    ctx.globalAlpha = Track.at(dark, this.time);
    ctx.fillStyle = KIYO_LAKE.dark.color;
    this.lair.lake.trace(ctx, 0);
    ctx.fill();
    ctx.restore();
    if (this.time >= shadow.from && this.shadow.alive) KiyoSkin.under(ctx, this.shadow.stations);
    KiyoWater.wake(ctx, this.wake);
    if (this.time >= hump.from && this.hump.alive) {
      KiyoSkin.under(ctx, this.hump.stations);
      KiyoSkin.draw(ctx, this.hump.stations, { time: this.time });
    }
    if (this.eyes <= 0) return;
    KiyoHeadArt.under(ctx, this.gaze, Math.min(1, this.eyes * 1.6));
    KiyoHeadArt.sunkEyes(ctx, this.gaze, this.eyes);
  }

  renderScreen(ctx) {
    const share = Easing.inOut(super.presence);
    const { width, height } = CONFIG.canvas;
    const { inner, opacity } = KIYO_LAKE.sight.edge;
    const shade = ctx.createRadialGradient(width / 2, height / 2, height * inner, width / 2, height / 2, width * 0.62);
    shade.addColorStop(0, `${KIYO_LAKE.dark.color}00`);
    shade.addColorStop(1, KIYO_LAKE.dark.color);
    ctx.save();
    ctx.globalAlpha = opacity * share;
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
    CinematicOverlay.renderBars(ctx, STORY_SCENE.bars, share);
  }
}
