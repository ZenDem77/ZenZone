import { CONFIG } from '../data/config.js';
import { DUNGEON_RANKS } from '../data/dungeons.js';
import { CHIME_TEXT } from '../data/pathHints.js';
import { DUNGEON_TEXT } from '../data/dungeonText.js';
import { SETTLEMENT_TEXT } from '../data/settlements.js';
import { QuestText } from '../quests/QuestText.js';
import { STORY_QUEST_TEXT } from '../data/storyQuest.js';
import { QUEST_STORIES, QUEST_TEXT } from '../data/questText.js';
import { ITEM_TEXT } from '../data/usableItems.js';
import { WORLD_MAP_TEXT } from '../data/worldmap.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { Button } from './Button.js';
import { MapIcons } from './MapIcons.js';
import { OutlinedText } from './OutlinedText.js';
import { TextFit } from './TextFit.js';
import { UiSounds } from './UiSounds.js';
import { TOUCH } from '../data/touch.js';
import { TouchMode } from '../systems/TouchMode.js';
import { TouchTargets } from '../systems/TouchTargets.js';
import { ScreenFit } from '../systems/ScreenFit.js';
import { CloseButton } from './character/CloseButton.js';
import { MenuLayout } from './menu/MenuLayout.js';

export class WorldMap {
  constructor() {
    const { panel } = this.settings;
    this.active = false;
    this.selected = null;
    this.drag = null;
    this.age = 0;
    this.closeButton = new CloseButton({ x: 0, y: 0, width: 0 });
    this.actionButton = new Button({ x: ScreenFit.right - panel.right - panel.width + panel.padding, y: 0, width: panel.width - panel.padding * 2, height: panel.button, label: '', fontSize: panel.buttonFont, sound: null });
  }

  get settings() {
    return CONFIG.worldMap;
  }

  text(entry, values = {}) {
    return TutorialText.pick(entry, this.view.simple, { ...TutorialText.values(), ...values });
  }

  open(view) {
    const { zoom } = this.settings;
    this.view = view;
    this.active = true;
    Object.assign(this.closeButton, MenuLayout.close);
    this.age = 0;
    this.selected = null;
    this.drag = null;
    this.warning = false;
    this.zoom = Math.max(this.minZoom, zoom.start);
    this.center = { x: view.player.x, y: view.player.y };
    this.keepInside();
    UiSounds.emit('mapOpen');
  }

  close() {
    this.active = false;
    UiSounds.emit('mapClose');
  }

  get minZoom() {
    const { width, height } = CONFIG.canvas;
    const { margin } = this.settings.zoom;
    const { map } = this.view;
    return Math.min((width - margin * 2) / map.width, (height - margin * 2) / map.height);
  }

  keepInside() {
    const { width, height } = CONFIG.canvas;
    const { map } = this.view;
    const { margin } = this.settings.zoom;
    const keep = (value, size, screen) => {
      const half = Math.max(0, size / 2 - (screen / 2 - margin) / this.zoom);
      return Math.min(size / 2 + half, Math.max(size / 2 - half, value));
    };
    this.center.x = keep(this.center.x, map.width, width);
    this.center.y = keep(this.center.y, map.height, height);
  }

  toScreen({ x, y }) {
    return { x: CONFIG.canvas.width / 2 + (x - this.center.x) * this.zoom, y: CONFIG.canvas.height / 2 + (y - this.center.y) * this.zoom };
  }

  toWorld({ x, y }) {
    return { x: this.center.x + (x - CONFIG.canvas.width / 2) / this.zoom, y: this.center.y + (y - CONFIG.canvas.height / 2) / this.zoom };
  }

  get markers() {
    const pin = this.view.pin();
    return [...this.view.markers(), ...(pin ? [{ ...pin, type: 'pin' }] : [])];
  }

  markerAt(point) {
    const { iconSize, reach } = this.settings;
    return this.markers
      .map((marker) => ({ marker, distance: this.distanceTo(marker, point, iconSize) }))
      .filter((entry) => entry.distance <= reach)
      .sort((a, b) => a.distance - b.distance)[0]?.marker ?? null;
  }

  distanceTo(marker, point, size) {
    const at = this.toScreen(marker);
    return Math.hypot(at.x - point.x, at.y - (marker.type === 'pin' ? size : 0) - point.y);
  }

  isSame(marker) {
    return Boolean(this.selected) && this.selected.type === marker.type && this.selected.id === marker.id;
  }

  isOverPanel(point) {
    const { panel } = this.settings;
    return Boolean(this.selected) && point.x > ScreenFit.right - panel.right - panel.width && point.x < ScreenFit.right - panel.right && point.y > panel.top && point.y < panel.top + panel.height;
  }

  isHovering(mouse) {
    return this.closeButton.contains(mouse) || (this.hasAction && this.actionButton.isHovered(mouse)) || (!this.isOverPanel(mouse) && Boolean(this.markerAt(mouse)));
  }

  get hasAction() {
    return ['pin', 'waystone'].includes(this.selected?.type) || (this.selected?.type === 'waypoint' && this.selected.unlocked);
  }

  update(realDt, input) {
    this.age += realDt;
    const { mouse } = input;
    if (input.wasPressed('Escape') || input.wasPressed(this.settings.key) || this.closeButton.isClicked(input)) {
      this.close();
      return null;
    }
    this.scroll(input);
    if (input.wasPressed('Mouse0')) {
      if (this.isOverPanel(mouse)) return this.pressPanel(input);
      this.drag = { x: mouse.x, y: mouse.y, moved: 0 };
    }
    this.pan(input);
    return null;
  }

  scroll(input) {
    const { zoom } = this.settings;
    const wheel = input.takeWheel();
    if (!wheel) return;
    const before = this.toWorld(input.mouse);
    this.zoom = Math.min(zoom.max, Math.max(this.minZoom, this.zoom * (wheel < 0 ? zoom.step : 1 / zoom.step)));
    const after = this.toWorld(input.mouse);
    this.center.x += before.x - after.x;
    this.center.y += before.y - after.y;
    this.keepInside();
  }

  get slack() {
    return TouchMode.on ? TOUCH.slop : this.settings.clickSlack;
  }

  pan(input) {
    if (input.pinching) this.drag = null;
    if (!this.drag) return;
    const { mouse } = input;
    if (!input.isDown('Mouse0')) {
      if (this.drag.moved < this.slack) this.click(mouse);
      this.drag = null;
      return;
    }
    const dx = mouse.x - this.drag.x;
    const dy = mouse.y - this.drag.y;
    this.drag = { x: mouse.x, y: mouse.y, moved: this.drag.moved + Math.hypot(dx, dy) };
    if (this.drag.moved < this.slack) return;
    this.center.x -= dx / this.zoom;
    this.center.y -= dy / this.zoom;
    this.keepInside();
  }

  click(point) {
    const marker = this.markerAt(point);
    this.warning = false;
    if (marker) {
      this.selected = marker;
      UiSounds.emit('uiTick');
      return;
    }
    const { map } = this.view;
    const at = this.toWorld(point);
    if (this.selected) {
      this.selected = null;
      UiSounds.emit('uiBack');
      return;
    }
    if (at.x < 0 || at.y < 0 || at.x > map.width || at.y > map.height) return;
    this.view.setPin({ x: Math.round(at.x), y: Math.round(at.y) });
    this.selected = this.markers.find(({ type }) => type === 'pin');
    UiSounds.emit('mapPin');
  }

  pressPanel(input) {
    if (!this.hasAction || !this.actionButton.contains(input.mouse)) return null;
    if (this.selected.type === 'pin') {
      this.view.setPin(null);
      this.selected = null;
      UiSounds.emit('uiBack');
      return null;
    }
    this.warning = !this.view.canTravel();
    if (this.warning) {
      UiSounds.emit('uiFail');
      return null;
    }
    this.active = false;
    return { type: 'travel', id: this.selected.id };
  }

  render(ctx, mouse) {
    const { fadeIn, backdrop } = this.settings;
    const { width, height } = CONFIG.canvas;
    const { map } = this.view;
    TouchTargets.clear();
    ctx.save();
    ctx.globalAlpha = Math.min(1, this.age / fadeIn);
    ctx.fillStyle = map.look.map.rim;
    ctx.fillRect(0, 0, width, height);
    const corner = this.toScreen({ x: 0, y: 0 });
    map.image.draw(ctx, corner.x, corner.y, this.zoom);
    const shade = ctx.createRadialGradient(width / 2, height / 2, height * 0.42, width / 2, height / 2, width * 0.62);
    shade.addColorStop(0, `${backdrop.color}00`);
    shade.addColorStop(1, backdrop.color);
    ctx.globalAlpha *= backdrop.opacity;
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, width, height);
    ctx.globalAlpha = Math.min(1, this.age / fadeIn);
    this.renderRegions(ctx);
    this.renderMarkers(ctx, mouse);
    this.renderHeader(ctx);
    this.renderLegend(ctx);
    this.renderHint(ctx);
    if (this.selected) this.renderPanel(ctx, mouse);
    this.closeButton.render(ctx, mouse);
    ctx.restore();
  }

  renderRegions(ctx) {
    const { regions } = this.settings;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `italic bold ${regions.size}px ${regions.font}`;
    ctx.lineJoin = 'round';
    ctx.lineWidth = regions.outlineWidth;
    ctx.strokeStyle = regions.outline;
    ctx.fillStyle = regions.color;
    for (const region of this.view.map.landscape?.regions ?? []) {
      const at = this.toScreen(region);
      ctx.strokeText(region.name, at.x, at.y);
      ctx.fillText(region.name, at.x, at.y);
    }
    ctx.restore();
  }

  renderMarkers(ctx, mouse) {
    const { iconSize, pulse } = this.settings;
    const hovered = this.isOverPanel(mouse) ? null : this.markerAt(mouse);
    for (const marker of this.markers) {
      const at = this.toScreen(marker);
      const lit = this.isSame(marker) || (hovered && hovered.type === marker.type && hovered.id === marker.id);
      if (this.isSame(marker)) {
        ctx.save();
        ctx.strokeStyle = MapIcons.colors.player;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(at.x, at.y - (marker.type === 'pin' ? iconSize : 0), iconSize * (1.7 + Math.sin(this.age * pulse.rate) * pulse.amount), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      MapIcons.draw(ctx, marker.type, at.x, at.y, iconSize * (lit ? 1.2 : 1), marker);
    }
    const { player } = this.view;
    const at = this.toScreen(player);
    MapIcons.draw(ctx, 'player', at.x, at.y, iconSize, { angle: player.aimAngle });
  }

  card(ctx, x, y, width, height) {
    const { card } = this.settings;
    ctx.save();
    ctx.globalAlpha *= card.opacity;
    ctx.fillStyle = card.color;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, card.radius);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = card.edge;
    ctx.lineWidth = card.edgeWidth;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, card.radius);
    ctx.stroke();
  }

  renderHeader(ctx) {
    const { header } = this.settings;
    const wide = [[this.view.title, header.size], [this.view.subtitle, header.small]].map(([text, size]) => {
      ctx.font = TextFit.font(size, { bold: true });
      return ctx.measureText(text).width;
    });
    this.card(ctx, ScreenFit.edge + header.x - header.padding, header.y - header.rise, Math.max(...wide) + header.padding * 2, header.rise + header.gap + header.drop);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    OutlinedText.render(ctx, this.view.title, ScreenFit.edge + header.x, header.y, header.size);
    OutlinedText.render(ctx, this.view.subtitle, ScreenFit.edge + header.x, header.y + header.gap, header.small);
  }

  renderLegend(ctx) {
    const { legend } = this.settings;
    const rows = [
      ['player', this.text(WORLD_MAP_TEXT.player), {}],
      ['entrance', this.text(WORLD_MAP_TEXT.entrance.name), {}],
      ...(this.view.map.landscape ? [['waypoint', this.text(WORLD_MAP_TEXT.waypoint.label), { unlocked: true }], ['camp', this.text(WORLD_MAP_TEXT.camp.label), {}]] : []),
      ...(this.markers.some(({ type }) => type === 'settlement') ? [['settlement', this.text(SETTLEMENT_TEXT.legend), {}]] : []),
      ...(this.markers.some(({ type, extra }) => type === 'gate' && !extra) ? [['gate', this.text(DUNGEON_TEXT.gate.legend), {}]] : []),
      ...this.markers.filter(({ type, extra }) => type === 'gate' && extra).map(({ rank }) => ['gate', this.text(DUNGEON_TEXT.gate.keyLegend), { rank, extra: true }]),
      ...(this.markers.some(({ type, story }) => type === 'quest' && !story) ? [['quest', this.text(QUEST_TEXT.mapLegend), {}]] : []),
      ...(this.markers.some(({ story, type }) => story && type === 'quest') ? [['quest', this.text(STORY_QUEST_TEXT.legend), { story: true }]] : []),
      ...(this.markers.some(({ type }) => type === 'chime') ? [['chime', this.text(CHIME_TEXT.name), {}]] : []),
      ...(this.markers.some(({ type }) => type === 'waystone') ? [['waystone', this.text(ITEM_TEXT.waystone.name), {}]] : []),
      ['pin', this.text(WORLD_MAP_TEXT.pin.name), {}],
    ];
    const height = legend.padding * 2 + rows.length * legend.row;
    const y = CONFIG.canvas.height - legend.bottom - height;
    this.card(ctx, ScreenFit.edge + legend.x, y, legend.width, height);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = this.settings.card.text;
    rows.forEach(([type, label, options], index) => {
      const middle = y + legend.padding + (index + 0.5) * legend.row;
      MapIcons.draw(ctx, type, ScreenFit.edge + legend.x + legend.icon, middle + (type === 'pin' ? legend.size : 0), legend.size, { angle: -Math.PI / 2, ...options });
      ctx.fillStyle = this.settings.card.text;
      TextFit.fillLine(ctx, label, ScreenFit.edge + legend.x + legend.icon * 2, middle, legend.width - legend.icon * 2 - legend.padding, legend.font, { bold: true });
    });
  }

  renderHint(ctx) {
    const { hint } = this.settings;
    const { width, height } = CONFIG.canvas;
    const text = this.text(WORLD_MAP_TEXT.hint);
    const y = height - hint.bottom;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = TextFit.font(hint.size, { bold: true });
    const wide = ctx.measureText(text).width + hint.padding * 2;
    ctx.globalAlpha *= hint.opacity;
    ctx.fillStyle = hint.background;
    ctx.strokeStyle = hint.edge;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect((width - wide) / 2, y - hint.height / 2, wide, hint.height, hint.height / 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    OutlinedText.render(ctx, text, width / 2, y, hint.size);
  }

  questDetails(quest) {
    const { simple } = this.view;
    return { name: QuestText.format(QUEST_STORIES[quest.id].name, quest, simple), label: QuestText.format(QUEST_TEXT.mapLabel, quest, simple), text: QuestText.goal(quest, simple) };
  }

  townText({ known, asking }) {
    if (!known) return SETTLEMENT_TEXT.unknown;
    return asking > 0 ? QUEST_TEXT.asking : SETTLEMENT_TEXT.known;
  }

  details() {
    const { selected } = this;
    const { entrance, waypoint, camp, pin } = WORLD_MAP_TEXT;
    if (selected.type === 'entrance') return { name: this.text(entrance.name), label: '', text: this.text(entrance.text) };
    if (selected.type === 'waypoint') return { name: selected.name, label: this.text(waypoint.label), text: this.text(selected.unlocked ? waypoint.unlocked : waypoint.locked) };
    if (selected.type === 'waystone') return { name: this.text(ITEM_TEXT.waystone.name), label: '', text: this.text(ITEM_TEXT.waystone.text) };
    if (selected.type === 'chime') return { name: this.text(CHIME_TEXT.name), label: '', text: this.text(CHIME_TEXT.text) };
    if (selected.type === 'settlement') return { name: selected.name, label: selected.known ? `${this.text(SETTLEMENT_TEXT[selected.kind])} · ${QuestText.trustName(selected.trust, this.view.simple)}` : this.text(SETTLEMENT_TEXT[selected.kind]), text: this.text(this.townText(selected), { count: selected.asking }) };
    if (selected.type === 'quest') return selected.note ?? this.questDetails(selected.quest);
    if (selected.type === 'camp') return { name: selected.name, label: this.text(camp.label), text: this.text(camp[selected.status]) };
    if (selected.type === 'gate') return { name: selected.name, label: `${this.text(DUNGEON_TEXT.gate.name, selected)} · ${this.text(DUNGEON_TEXT.gate.label, { level: selected.level, rooms: DUNGEON_RANKS[selected.rank].rooms })}`, text: this.text(selected.story ? DUNGEON_TEXT.gate.storyMap : selected.extra ? DUNGEON_TEXT.gate.keyMap : DUNGEON_TEXT.gate.map) };
    return { name: this.text(pin.name), label: '', text: this.text(pin.text) };
  }

  renderPanel(ctx, mouse) {
    const { panel, card } = this.settings;
    const x = ScreenFit.right - panel.right - panel.width;
    const inner = panel.width - panel.padding * 2;
    const { name, label, text } = this.details();
    this.card(ctx, x, panel.top, panel.width, panel.height);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = card.text;
    TextFit.fillLine(ctx, name, x + panel.padding, panel.top + panel.padding, inner, panel.title, { bold: true });
    ctx.fillStyle = card.muted;
    if (label) TextFit.fillLine(ctx, label, x + panel.padding, panel.top + panel.padding + panel.labelY, inner, panel.small, { bold: true });
    ctx.fillStyle = card.text;
    TextFit.fillBlock(ctx, text, x + panel.padding, panel.top + panel.padding + panel.textY, inner, panel.textHeight, panel.body);
    this.actionButton.y = panel.top + panel.height - panel.padding - panel.button;
    if (this.warning) {
      ctx.fillStyle = card.warning;
      TextFit.fillBlock(ctx, this.text(WORLD_MAP_TEXT.inCombat), x + panel.padding, this.actionButton.y - panel.warningGap, inner, panel.warningGap, panel.small, { bold: true });
    }
    if (!this.hasAction) return;
    this.actionButton.label = this.text(this.selected.type === 'pin' ? WORLD_MAP_TEXT.removePin : WORLD_MAP_TEXT.travel);
    this.actionButton.quiet = this.selected.type === 'pin';
    this.actionButton.render(ctx, mouse);
  }
}
