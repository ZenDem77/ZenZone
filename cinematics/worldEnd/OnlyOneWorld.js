import { Ribbon } from '../ultimates/Ribbon.js';
import { FLAT } from '../../data/worldEnd/flat.js';
import { GIANT } from '../../data/worldEnd/giant.js';
import { WORLD_END } from '../../data/zenUltimate.js';
import { Hero } from './Hero.js';
import { InkShow } from './InkShow.js';
import { Jolt } from './Jolt.js';
import { Track } from './Track.js';
import { WorldEnd } from './WorldEnd.js';
import { ZenFace } from './ZenFace.js';
import { FlatInk } from './FlatInk.js';
import { LongFall } from './LongFall.js';
import { RoomCard } from './RoomCard.js';
import { Sparks } from './Sparks.js';
import { CONFIG } from '../../data/config.js';
import { ScreenFit } from '../../systems/ScreenFit.js';

const TAU = Math.PI * 2;
const UP = -Math.PI / 2;
const MIDDLE = { x: 640, y: 360 };
const HEART = { x: 640, y: 372 };

export class OnlyOneWorld extends WorldEnd {
  constructor(state, assets, ultimate) {
    super(state, assets, ultimate, FLAT.beats, 'flat');
    const { space, giant, meadow, amber } = assets.flat;
    this.space = space;
    this.giant = giant;
    this.meadow = meadow;
    this.amber = amber;
    this.hero = new Hero(state.player);
    this.card = new RoomCard(() => this.picture);
    this.sparks = new Sparks(FLAT.seeds.sparks, 120);
    this.halves = [-1, 1].map((side) => this.card.half(side));
    this.ink = new InkShow(FLAT.ink, new FlatInk(this));
    this.fall = new LongFall(this);
    this.placeHero(this.start);
  }

  placeHero({ x, y }) {
    const { low, high, side, from } = FLAT.card.grip;
    this.spot = { x: (x - MIDDLE.x) * FLAT.scale, y: (y - MIDDLE.y) * FLAT.scale };
    this.grip = Math.abs(this.spot.x) > side && this.spot.y > from ? high : low;
  }

  render(ctx, time) {
    const { card, turn, decide, light } = this.beats;
    ctx.save();
    ctx.lineJoin = 'round';
    if (time < decide || time >= light) ctx.translate(ScreenFit.side, 0);
    if (time < card - 0.5) this.renderAway(ctx, time);
    else if (time < turn) this.renderCard(ctx, time);
    else if (time < decide) this.renderWorlds(ctx, time);
    else if (time < light) this.ink.render(ctx, time - decide, this.parried);
    else this.fall.render(ctx, time);
    ctx.restore();
  }

  renderScreen(ctx) {
    ctx.save();
    ctx.translate(ScreenFit.side, 0);
    this.fall.renderLanding(ctx, 1 - Track.smooth(this.time, this.beats.land, this.beats.land + WORLD_END.flashFade));
    ctx.restore();
  }

  renderAway(ctx, time) {
    const { away } = this.beats;
    const zoom = Track.at([[0, 6.9], [away - 0.1, 5.9], [1.75, 1.04, 'in'], [2.2, 1]].map(([at, value], index) => [at, value, ['soft', 'smooth', 'out'][index]]), time);
    const share = Track.ramp(zoom, 5.9, 1);
    const focus = { x: 640, y: 182 + (360 - 182) * share };
    this.space.render(ctx, time, { zoom });
    ctx.save();
    ctx.translate(640, 360);
    ctx.scale(zoom, zoom);
    ctx.translate(-focus.x, -focus.y);
    const open = Track.at([[0.1, 0], [0.32, 1, 'hold']].map((key, index) => [...key.slice(0, 2), index ? 'line' : 'out']), time);
    this.giant.renderBody(ctx, { open, look: Track.smooth(time, away, 2) });
    if (zoom > 2.2) this.renderGaze(ctx, open, Track.ramp(zoom, 2.2, 4));
    this.renderTile(ctx, time);
    ctx.restore();
    if (zoom > 3) this.renderFlare(ctx, open * Track.ramp(zoom, 3, 5.5), time);
    this.renderReach(ctx, time);
  }

  renderGaze(ctx, open, strength) {
    const { x, y, radius } = GIANT.head;
    ctx.save();
    ctx.globalAlpha = strength;
    [[-1, this.meadow], [1, this.amber]].forEach(([side, world]) => {
      const ex = x + side * radius * 0.4;
      const ey = y + radius * 0.07;
      ctx.save();
      ctx.translate(ex, ey);
      ctx.beginPath();
      ZenFace.eye(ctx, side, radius * 0.5, open);
      ctx.clip();
      const size = radius * 0.5;
      const glow = ctx.createRadialGradient(side * size * 0.12, size * 0.06, 0, side * size * 0.12, size * 0.06, size * 0.62);
      glow.addColorStop(0, '#ffffff');
      glow.addColorStop(0.42, '#d9c6ff');
      glow.addColorStop(1, '#7d4dff');
      ctx.fillStyle = glow;
      ctx.fillRect(-size, -size, size * 2, size * 2);
      const iris = size * 0.215;
      ctx.beginPath();
      ctx.arc(side * size * 0.1, size * 0.1, iris * 1.28, 0, TAU);
      ctx.fillStyle = '#1b0a45';
      ctx.fill();
      ctx.save();
      ctx.beginPath();
      ctx.arc(side * size * 0.1, size * 0.1, iris, 0, TAU);
      ctx.clip();
      ctx.drawImage(world.disc, side * size * 0.1 - iris, size * 0.1 - iris, iris * 2, iris * 2);
      ctx.restore();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(side * size * 0.1 - iris * 0.4, size * 0.1 - iris * 0.5, iris * 0.24, iris * 0.14, -0.5, 0, TAU);
      ctx.fill();
      ctx.restore();
    });
    ctx.restore();
  }

  renderFlare(ctx, strength, time) {
    if (strength <= 0) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const side of [-1, 1]) {
      const x = 640 + side * 330;
      const flare = ctx.createLinearGradient(x - 620, 0, x + 620, 0);
      flare.addColorStop(0, '#7a45ff00');
      flare.addColorStop(0.5, '#b693ff');
      flare.addColorStop(1, '#7a45ff00');
      ctx.fillStyle = flare;
      ctx.globalAlpha = strength * (0.34 + 0.08 * Math.sin(time * 23 + side));
      ctx.fillRect(x - 620, 372, 1240, 5);
      ctx.globalAlpha *= 0.35;
      ctx.fillRect(x - 620, 362, 1240, 26);
    }
    ctx.restore();
  }

  near(time) {
    const { card } = this.beats;
    return Track.at([[0, 0.092], [card - 0.75, 0.092, 'smooth'], [card + 0.45, 1]], time);
  }

  tileSpot(time) {
    const near = this.near(time);
    return { x: 640, y: 512 - 82 * Track.ramp(near, 0.09, 1), near };
  }

  renderTile(ctx, time) {
    const { x, y, near } = this.tileSpot(time);
    if (near > 0.1) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const glow = ctx.createRadialGradient(x, y, 0, x, y, 120);
    glow.addColorStop(0, '#9d7dff88');
    glow.addColorStop(1, '#9d7dff00');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 120, y - 120, 240, 240);
    ctx.restore();
    this.renderPicture(ctx, x, y, near, 0);
  }

  renderPicture(ctx, x, y, near, share, options = {}) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(near, near);
    this.card.render(ctx, share, options);
    if (share <= 0) this.renderOnCard(ctx);
    ctx.restore();
  }

  renderOnCard(ctx) {
    this.hero.render(ctx, this.spot.x, this.spot.y, FLAT.scale, { angle: this.start.angle });
  }

  renderReach(ctx, time) {
    const share = Track.smooth(time, 1.05, 1.85);
    if (share <= 0) return;
    this.renderHands(ctx, time, 'back');
    this.renderHands(ctx, time, 'front');
  }

  hands(time) {
    const { card, rip, turn } = this.beats;
    const { near, y } = this.tileSpot(time);
    const letGo = Track.ramp(time, turn, turn + 0.55) ** 1.6;
    const reach = Track.smooth(time, 1.05, card - 0.35);
    const grip = Track.smooth(time, card - 0.62, card - 0.2);
    const pull = this.pull(time);
    const size = 62 + 118 * Track.ramp(near, 0.09, 1);
    const away = (1 - reach) * 420 + 34 + near * 286 + (1 - grip) * 34 + pull * FLAT.card.open + letGo * 460;
    const pose = Track.blend(FLAT.pose.open, FLAT.pose.pinch, grip * (1 - letGo));
    return [-1, 1].map((side) => ({
      x: 640 + side * (away + size * 0.42),
      y: y + this.grip * near + (1 - reach) * 260 + side * pull * 18 * (time > rip ? 1 : 0),
      size,
      side,
      turn: -0.22 * (1 - grip) + pull * 0.2,
      pose,
      front: 'thumb',
    }));
  }

  renderHands(ctx, time, layer) {
    this.hands(time).forEach((hand) => this.giant.renderHand(ctx, { ...hand, layer }));
  }

  pull(time) {
    const { rip, turn } = this.beats;
    return Track.at([[rip, 0, 'out'], [rip + 0.24, 0.17, 'line'], [rip + 0.78, 0.4, 'in'], [turn, 1]], time);
  }

  renderCard(ctx, time) {
    const { card, rip, turn } = this.beats;
    const share = this.pull(time);
    const { x, y, near } = this.tileSpot(time);
    const shake = Track.ramp(time, rip, turn) ** 2 * FLAT.shake.rip;
    ctx.translate(Jolt.at(time, 41, 1, shake), Jolt.at(time, 35, 2, shake));
    this.space.render(ctx, time);
    ctx.save();
    const back = Track.smooth(time, card - 0.5, card + 0.5);
    ctx.translate(640, 300);
    ctx.scale(1 + 0.16 * back, 1 + 0.16 * back);
    ctx.translate(-640, -300 - 34 * back);
    this.giant.renderBody(ctx, { look: 1 + back, open: 1 - 0.18 * back });
    ctx.restore();
    this.renderHands(ctx, time, 'back');
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(this.sway(time));
    if (share > 0) this.renderRift(ctx, share, time);
    ctx.shadowColor = '#05020f';
    ctx.scale(near, near);
    this.card.render(ctx, share, { sheen: RoomCard.glint(time, card + 0.4, rip - 0.02) });
    if (share <= 0) this.renderOnCard(ctx);
    ctx.restore();
    if (share > 0) this.renderFloater(ctx, time);
    this.renderHands(ctx, time, 'front');
    if (share > 0) this.sparks.burst(ctx, x, y - this.card.height / 2 + this.card.height * Math.min(1, share), { share: (time * 2.6) % 1, reach: 190, size: 9, color: FLAT.palette.pale, strength: Math.min(1, share * 2) });
  }

  renderRift(ctx, share, time) {
    const points = this.card.gap(Math.min(1.1, share));
    if (points.length < 3) return;
    const { height } = this.card;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const glow = ctx.createRadialGradient(0, -height * 0.2, 0, 0, -height * 0.2, 420);
    glow.addColorStop(0, '#a77cff');
    glow.addColorStop(1, '#5a2bd000');
    ctx.globalAlpha = 0.75 * Math.min(1, share * 1.6);
    ctx.fillStyle = glow;
    ctx.fillRect(-440, -height * 0.2 - 420, 880, 840);
    this.renderRays(ctx, 0, -height * 0.24, 520 * Math.min(1, share + 0.2), time, 0.4 * share);
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    points.forEach((point, index) => ctx[index ? 'lineTo' : 'moveTo'](point.x, point.y));
    ctx.closePath();
    ctx.shadowColor = '#a77cff';
    ctx.shadowBlur = 40;
    const core = ctx.createLinearGradient(-90, 0, 90, 0);
    core.addColorStop(0, '#7a3dff');
    core.addColorStop(0.5, '#ffffff');
    core.addColorStop(1, '#7a3dff');
    ctx.fillStyle = core;
    ctx.fill();
    ctx.restore();
  }

  renderRays(ctx, x, y, reach, time, strength) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#b592ff';
    for (let index = 0; index < 26; index++) {
      const angle = (index / 26) * TAU + Math.sin(index * 12.7) * 0.2 + time * 0.05 * (index % 2 ? 1 : -1);
      const half = 0.012 + 0.03 * Math.abs(Math.sin(index * 5.1 + time * 2));
      const far = reach * (0.55 + 0.45 * Math.abs(Math.sin(index * 3.3 + time)));
      ctx.globalAlpha = strength * (0.35 + 0.65 * Math.abs(Math.sin(index * 7.7)));
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(angle - half) * far, Math.sin(angle - half) * far);
      ctx.lineTo(Math.cos(angle + half) * far, Math.sin(angle + half) * far);
      ctx.fill();
    }
    ctx.restore();
  }

  sway(time) {
    return Math.sin(time * 1.7) * 0.012 * this.near(time);
  }

  standing(time) {
    const { card, spot } = this;
    const row = spot.y + card.height / 2;
    const off = spot.x - card.tearAt(row);
    const side = Math.abs(off) < FLAT.card.loose ? 0 : Math.sign(off);
    const apart = card.spread(row, this.pull(time));
    const x = spot.x + side * apart;
    const y = spot.y - Math.abs(side) * apart * 0.05;
    const turn = this.sway(time);
    const tile = this.tileSpot(time);
    return { x: tile.x + x * Math.cos(turn) - y * Math.sin(turn), y: tile.y + x * Math.sin(turn) + y * Math.cos(turn) };
  }

  floater(time) {
    const { rip, turn, close } = this.beats;
    const { angle } = this.start;
    const rise = Track.smooth(time, rip + 0.3, turn + 0.9);
    const from = this.standing(time);
    const turned = Math.atan2(Math.sin(UP - angle), Math.cos(UP - angle));
    return {
      x: from.x + (HEART.x - from.x) * rise,
      y: from.y + (HEART.y - from.y) * rise + Math.sin(time * 2) * 3 * rise,
      scale: FLAT.scale + (0.62 - FLAT.scale) * Track.smooth(time, turn, close),
      angle: angle + turned * rise,
    };
  }

  renderFloater(ctx, time) {
    const { x, y, scale, angle } = this.floater(time);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const glow = ctx.createRadialGradient(x, y, 0, x, y, 120 * scale);
    glow.addColorStop(0, `${this.hero.accent}aa`);
    glow.addColorStop(1, `${this.hero.accent}00`);
    ctx.fillStyle = glow;
    ctx.fillRect(x - 120, y - 120, 240, 240);
    ctx.restore();
    this.hero.render(ctx, x, y, scale, { time, angle });
  }

  camera(time) {
    const { close, hush } = this.beats;
    return Track.at([[close, 1, 'soft'], [close + 1.1, 1.3, 'soft'], [hush, FLAT.zoom]], time);
  }

  separation(time) {
    const { turn, close, hush } = this.beats;
    return Track.at([[turn + 0.4, 96, 'smooth'], [close, 74, 'in'], [hush, FLAT.gap]], time);
  }

  renderWorlds(ctx, time) {
    const { turn, close, hush, decide } = this.beats;
    const still = time > hush;
    const flow = still ? hush + (time - hush) * 0.05 : time;
    const zoom = this.camera(time) * (still ? 1 + 0.03 * Track.ramp(time, hush, decide) : 1);
    const shake = still ? 0 : Track.ramp(time, close + 0.3, hush) ** 2 * FLAT.shake.close;
    ctx.translate(640 + Jolt.at(time, 37, 1, shake), 372 + Jolt.at(time, 31, 2, shake));
    ctx.scale(zoom, zoom);
    ctx.translate(-640, -372);
    ctx.save();
    ctx.translate(640, 372);
    ctx.scale(1 / zoom, 1 / zoom);
    ctx.translate(-640, -372);
    this.space.render(ctx, flow, { zoom });
    ctx.restore();
    ctx.save();
    ctx.translate(640, 300);
    ctx.scale(1.16, 1.16);
    ctx.translate(-640, -334);
    this.giant.renderBody(ctx, { look: 2, open: 0.82 + 0.18 * Track.smooth(time, turn, close) });
    ctx.restore();
    const swell = Track.smooth(time, turn + 0.35, close - 0.3);
    if (swell < 1) this.renderTurning(ctx, time);
    if (swell >= 1) this.renderClosing(ctx, time, flow);
    this.renderFloater(ctx, flow);
    if (still) this.renderStillness(ctx, time);
    const size = ctx.canvas.height / CONFIG.canvas.height;
    ctx.setTransform(size, 0, 0, size, ScreenFit.side * size, 0);
    const { x, y } = this.floater(still ? hush : flow);
    this.prompt.render(ctx, { x: HEART.x + (x - HEART.x) * zoom, y: HEART.y + (y - HEART.y) * zoom }, FLAT.ring, time);
  }

  renderTurning(ctx, time) {
    const { turn, close } = this.beats;
    const flip = Track.smooth(time, turn, turn + 0.85);
    const round = Track.smooth(time, turn + 0.5, turn + 1.45);
    const far = Track.smooth(time, turn, close - 0.4);
    const fly = this.separation(time) + FLAT.radius;
    if (time < turn + 0.55) this.renderHands(ctx, time, 'back');
    this.renderGrips(ctx, time, 'back', Track.smooth(time, turn + 0.75, close - 0.3));
    [this.meadow, this.amber].forEach((world, index) => {
      const side = index ? 1 : -1;
      const radius = FLAT.radius * (0.62 + 0.38 * Track.smooth(time, turn + 0.6, close - 0.3));
      const start = 147 + FLAT.card.open;
      const x = 640 + side * (start + (fly - start) * far);
      const y = 430 + (372 - 430) * far;
      const turned = Math.cos(flip * Math.PI);
      const half = this.halves[index];
      const middle = side * 147;
      const points = half.map((point) => {
        const angle = Math.atan2(point.y, point.x - middle);
        const ring = { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
        return { x: (point.x - middle) * (1 - round) + ring.x * round, y: point.y * (1 - round) + ring.y * round };
      });
      if (round > 0.55) world.renderSky(ctx, x, y, radius * (0.9 + 0.1 * round), (round - 0.55) / 0.45);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(side * Math.sin(flip * Math.PI) * 0.22);
      ctx.scale(Math.max(0.02, Math.abs(turned)), 1);
      ctx.beginPath();
      points.forEach((point, at) => ctx[at ? 'lineTo' : 'moveTo'](point.x, point.y));
      ctx.closePath();
      ctx.save();
      ctx.clip();
      if (turned > 0) {
        const { picture, width, height } = this.card;
        ctx.drawImage(picture, -width / 2 - middle, -height / 2, width, height);
      } else {
        const cover = radius * (1 + 0.5 * (1 - round));
        ctx.drawImage(world.disc, -cover, -cover, cover * 2, cover * 2);
      }
      ctx.fillStyle = '#0b0420';
      ctx.globalAlpha = 0.55 * Math.sin(flip * Math.PI);
      ctx.fillRect(-400, -400, 800, 800);
      ctx.restore();
      ctx.strokeStyle = '#fffaff';
      ctx.globalAlpha = 1 - round;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
    });
    const flash = 1 - Track.ramp(time, turn, turn + 0.5);
    if (flash > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      this.renderRays(ctx, 640, 400, 900, time, 0.8 * flash);
      ctx.restore();
    }
    if (time < turn + 0.55) this.renderHands(ctx, time, 'front');
    this.renderGrips(ctx, time, 'front', Track.smooth(time, turn + 0.75, close - 0.3));
  }

  renderGrips(ctx, time, layer, reach) {
    if (reach <= 0) return;
    const { close, hush } = this.beats;
    const press = Track.smooth(time, close, hush);
    const spread = this.separation(time) + FLAT.radius * 2;
    [-1, 1].forEach((side) => this.giant.renderHand(ctx, {
      x: 640 + side * (spread + 6 + (1 - reach) * 330 + press * 44),
      y: 392 + (1 - reach) * 150,
      size: 178,
      side,
      turn: -0.1 + 0.1 * press,
      pose: Track.blend(FLAT.pose.hold, FLAT.pose.push, press * 0.35),
      front: 'fingers',
      layer,
    }));
  }

  renderClosing(ctx, time, flow) {
    const { close, hush } = this.beats;
    const gap = this.separation(time);
    const broken = flow - close - 0.75;
    const lamps = 1 - Track.ramp(time, close + 0.2, hush - 0.5);
    this.renderGrips(ctx, time, 'back', 1);
    this.renderBurningSky(ctx, time, gap, flow);
    [this.meadow, this.amber].forEach((world, index) => world.render(ctx, { x: 640 + (index ? 1 : -1) * (FLAT.radius + gap), y: 372, radius: FLAT.radius, broken, lamps, time: flow }));
    this.renderWater(ctx, flow, gap);
    this.renderStorm(ctx, time, flow, gap);
    this.renderGrips(ctx, time, 'front', 1);
  }

  renderBurningSky(ctx, time, gap, flow) {
    const { close, hush } = this.beats;
    const heat = Track.smooth(time, close, hush - 0.4);
    if (heat <= 0) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const wide = gap * 1.6 + 60;
    ctx.translate(640, 372);
    ctx.scale(wide / 260, 1);
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 260);
    glow.addColorStop(0, '#ffffff');
    glow.addColorStop(0.2, '#d9baff');
    glow.addColorStop(0.55, '#8a3dff99');
    glow.addColorStop(1, '#5a1fd000');
    ctx.globalAlpha = heat * (0.75 + 0.1 * Math.sin(flow * 31));
    ctx.fillStyle = glow;
    ctx.fillRect(-260, -260, 520, 520);
    ctx.restore();
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    this.renderRays(ctx, 640, 372, 420, flow, 0.34 * heat);
    ctx.restore();
  }

  renderWater(ctx, flow, gap) {
    const { close } = this.beats;
    const lift = Track.smooth(flow, close + 0.4, close + 1.7);
    if (lift <= 0) return;
    [this.meadow, this.amber].forEach((world, index) => {
      const side = index ? 1 : -1;
      const [core, mid, deep] = world.settings.water;
      FLAT.streams.forEach(([out, height, bend, width, late], stream) => {
        const share = Track.smooth(lift, late, 1);
        const from = { x: 640 + side * (gap + FLAT.radius * out), y: 372 + FLAT.radius * height };
        const to = { x: 640 + side * gap * 0.3, y: 372 + FLAT.radius * height * 0.35 };
        const knee = { x: (from.x + to.x) / 2, y: from.y - bend * FLAT.radius };
        Ribbon.render(ctx, (t) => {
          const u = 1 - t;
          const wave = Math.sin(t * 9 - flow * 7 + stream * 2) * 2.4 * t;
          return { x: u * u * from.x + 2 * u * t * knee.x + t * t * to.x, y: u * u * from.y + 2 * u * t * knee.y + t * t * to.y + wave };
        }, { from: 0, to: share, width: width * (0.6 + 0.4 * lift), colors: { core, mid, deep }, opacity: 0.95 });
      });
    });
  }

  renderStorm(ctx, time, flow, gap) {
    const { close, hush } = this.beats;
    const heat = Track.smooth(time, close + 0.3, hush - 0.3);
    if (heat <= 0) return;
    const count = 1 + Math.floor(heat * 4);
    for (let index = 0; index < count; index++) {
      const y = [0, -96, 104, -176, 182][index];
      const bulge = FLAT.radius - Math.sqrt(FLAT.radius ** 2 - y ** 2);
      const reach = gap + bulge;
      this.sparks.bolt(ctx, { x: 640 - reach, y: 372 + y * 0.9 }, { x: 640 + reach, y: 372 + y }, { time: flow, index, width: 1.2 + 1.2 * heat, strength: 0.5 + 0.5 * heat });
    }
    this.sparks.bolt(ctx, { x: 640 + 6, y: 372 - 250 }, { x: 640 - 8, y: 372 + 250 }, { time: flow, index: 9, width: 1.6 * heat, jag: 0.14, strength: heat });
    this.sparks.gather(ctx, 640, 372, { time: flow, from: 330, to: 30, size: 5.5, color: '#3a2036', strength: heat, squeeze: 0.5 });
    this.sparks.gather(ctx, 640, 372, { time: flow + 3, from: 260, to: 12, size: 2.8, color: '#ffd9a0', strength: heat, squeeze: 0.42 });
  }

  renderStillness(ctx, time) {
    const { hush } = this.beats;
    const beat = Math.max(...[0.1, 0.45].map((late) => Math.max(0, 1 - Math.abs(time - hush - late - 0.04) / 0.16)));
    ctx.save();
    const { width, height } = ctx.canvas;
    const size = height / CONFIG.canvas.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'saturation';
    ctx.globalAlpha = 0.86 * Track.ramp(time, hush, hush + 0.06);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = Track.ramp(time, hush, hush + 0.06);
    const shade = ctx.createRadialGradient(width / 2, 372 * size, 60 * size, width / 2, 372 * size, 760 * size);
    shade.addColorStop(0, '#d9ccff');
    shade.addColorStop(0.35 + 0.1 * beat, '#7a66b8');
    shade.addColorStop(1, '#0d0626');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
    const { x, y, scale } = this.floater(hush);
    this.hero.render(ctx, x, y, scale * (1 + 0.06 * beat), { time: hush });
  }
}
