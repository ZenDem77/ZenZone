import { CONFIG } from '../data/config.js';
import { TOUCH } from '../data/touch.js';
import { PictureShelf } from '../render/PictureShelf.js';
import { FrameRate } from '../systems/FrameRate.js';
import { Smoothness } from '../systems/Smoothness.js';
import { TouchMode } from '../systems/TouchMode.js';
import { MapIcons } from './MapIcons.js';
import { OutlinedText } from './OutlinedText.js';
import { ScreenFit } from '../systems/ScreenFit.js';

export class Minimap {
  constructor(viewWidth) {
    const settings = CONFIG.minimap;
    this.settings = settings;
    this.radius = settings.diameter / 2;
    this.centerX = ScreenFit.edge + settings.margin + this.radius;
    this.centerY = settings.margin + this.radius;
    this.scale = settings.diameter / (viewWidth * settings.minimapViewScale);
    this.worldRadius = this.radius / this.scale;
    this.shelf = new PictureShelf();
    this.wait = 0;
  }

  contains(point) {
    return Math.hypot(point.x - this.centerX, point.y - this.centerY) <= this.radius;
  }

  toScreen(origin, x, y) {
    return {
      x: this.centerX + (x - origin.x) * this.scale,
      y: this.centerY + (y - origin.y) * this.scale,
    };
  }

  isInside(point, size) {
    return Math.hypot(point.x - this.centerX, point.y - this.centerY) <= this.radius - size;
  }

  entrancePoint(player, entrance) {
    const point = this.toScreen(player, entrance.x, entrance.y);
    return this.isInside(point, this.settings.entranceSize) ? point : null;
  }

  render(ctx, view) {
    const { minimapEvery } = Smoothness.look;
    if (minimapEvery === 1) {
      this.paint(ctx, view());
      return;
    }
    const picture = this.shelf.take('picture', () => this.createPicture());
    this.wait -= FrameRate.ticks;
    if (this.wait < 0.5) {
      this.wait = minimapEvery + 0.5;
      const own = picture.getContext('2d');
      own.clearRect(0, 0, picture.width, picture.height);
      this.paint(own, view());
    }
    ctx.drawImage(picture, 0, 0);
  }

  createPicture() {
    this.wait = 0;
    const { width, height } = this.settings.picture;
    return Object.assign(document.createElement('canvas'), { width: width + ScreenFit.edge, height });
  }

  paint(ctx, { player, enemies, map, markers, pin, mouse }) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(this.centerX, this.centerY, this.radius, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = map.look.map.rim;
    ctx.fillRect(this.centerX - this.radius, this.centerY - this.radius, this.radius * 2, this.radius * 2);
    const corner = this.toScreen(player, 0, 0);
    map.image.drawSmall(ctx, corner.x, corner.y, this.scale, { left: this.centerX - this.radius, top: this.centerY - this.radius, size: this.radius * 2 });
    this.renderGaze(ctx, player);
    const reaching = (marker) => ['entrance', 'gate', 'chime'].includes(marker.type) || marker.tracked === true;
    markers.filter((marker) => !reaching(marker)).forEach((marker) => this.renderMarker(ctx, player, marker, this.settings.markerSize));
    this.renderEnemies(ctx, player, enemies);
    ctx.restore();
    this.renderFrame(ctx, mouse);
    markers.filter(reaching).forEach((marker) => this.renderEdgeMarker(ctx, player, marker, this.settings.entranceSize));
    if (pin) this.renderEdgeMarker(ctx, player, { ...pin, type: 'pin' }, this.settings.markerSize);
    MapIcons.draw(ctx, 'player', this.centerX, this.centerY, this.settings.playerSize, { angle: player.aimAngle });
  }

  renderGaze(ctx, player) {
    const { gaze } = this.settings;
    const angle = player.aimAngle;
    const gradient = ctx.createRadialGradient(this.centerX, this.centerY, 0, this.centerX, this.centerY, gaze.reach);
    gradient.addColorStop(0, gaze.color);
    gradient.addColorStop(1, `${gaze.color}00`);
    ctx.save();
    ctx.globalAlpha = gaze.opacity;
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(this.centerX, this.centerY);
    ctx.arc(this.centerX, this.centerY, gaze.reach, angle - gaze.spread, angle + gaze.spread);
    ctx.fill();
    ctx.restore();
  }

  renderMarker(ctx, player, marker, size) {
    const point = this.toScreen(player, marker.x, marker.y);
    if (this.isInside(point, -size)) MapIcons.draw(ctx, marker.type, point.x, point.y, size, marker);
  }

  renderEdgeMarker(ctx, player, marker, size) {
    const point = this.toScreen(player, marker.x, marker.y);
    if (this.isInside(point, size)) {
      MapIcons.draw(ctx, marker.type, point.x, point.y, size, marker);
      return;
    }
    const angle = Math.atan2(point.y - this.centerY, point.x - this.centerX);
    MapIcons.draw(ctx, marker.type, this.centerX + Math.cos(angle) * this.radius, this.centerY + Math.sin(angle) * this.radius, size * this.settings.edgeScale, marker);
  }

  renderEnemies(ctx, player, enemies) {
    const { enemyOutline } = this.settings;
    ctx.strokeStyle = enemyOutline.color;
    ctx.lineWidth = enemyOutline.width;
    for (const enemy of enemies) {
      if (enemy.isBody || Math.hypot(enemy.x - player.x, enemy.y - player.y) > this.worldRadius) continue;
      const point = this.toScreen(player, enemy.x, enemy.y);
      const dot = enemy.tier.mapDot;
      ctx.fillStyle = dot.color;
      ctx.beginPath();
      ctx.arc(point.x, point.y, dot.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  renderFrame(ctx, mouse) {
    const { frame, keyHint } = this.settings;
    const hovered = mouse && this.contains(mouse);
    ctx.save();
    for (const [color, width] of [[frame.outer, frame.width], [hovered ? frame.hover : frame.inner, frame.width / 3]]) {
      ctx.beginPath();
      ctx.arc(this.centerX, this.centerY, this.radius, 0, Math.PI * 2);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    }
    for (let index = 0; index < 4; index++) {
      const angle = (index * Math.PI) / 2;
      MapIcons.fillShape(ctx, frame.inner, [[-1, 0], [0, -1.6], [1, 0], [0, 1.6]].map(([x, y]) => [
        this.centerX + Math.cos(angle) * this.radius + x * frame.gem,
        this.centerY + Math.sin(angle) * this.radius + y * frame.gem,
      ]));
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    OutlinedText.render(ctx, TouchMode.on ? TOUCH.map : keyHint.text, this.centerX, this.centerY + this.radius + keyHint.offset, keyHint.size);
    ctx.restore();
  }
}
