import { CHARACTER_TEXT } from '../../data/characterText.js';
import { CONFIG } from '../../data/config.js';
import { skillCards } from '../../data/skillCards.js';
import { TouchTargets } from '../../systems/TouchTargets.js';
import { TouchWords } from '../../tutorial/TouchWords.js';
import { GlyphRenderer } from '../GlyphRenderer.js';
import { TextFit } from '../TextFit.js';
import { UiSounds } from '../UiSounds.js';
import { PanelTab } from './PanelTab.js';

export class SkillsTab extends PanelTab {
  constructor(definition) {
    super(definition);
    this.chosen = 'attack';
    this.hovered = null;
  }

  get tile() {
    return this.view.skills.tile;
  }

  static glyph(player, slot) {
    return ({ skill: player.pathGlyph, ultimate: player.ultimateGlyph }[slot] ?? player.classDef.skillGlyphs?.[slot]) ?? CONFIG.skillCluster.icons[slot]?.glyph;
  }

  cards(player, state) {
    return skillCards(player, state.game.tutorialProgress.simpleMode);
  }

  shown(cards) {
    return cards.find(({ slot }) => slot === this.chosen) ?? cards[0];
  }

  tileRect(rect, index, count) {
    const { size, gap } = this.tile;
    const spread = Math.min(gap * 3, (rect.width - size * count) / Math.max(1, count - 1));
    return { x: rect.x + index * (size + spread), y: rect.y + this.words.title + this.words.heading, width: size, height: size };
  }

  update(input, rect, { player, state }) {
    const cards = this.cards(player, state);
    const over = cards.find((_, index) => TouchTargets.holding(this.tileRect(rect, index, cards.length), input.mouse));
    this.hovered = over?.slot ?? null;
    if (!over) return;
    UiSounds.hover(`skill-${over.slot}`);
    if (!input.wasPressed('Mouse0')) return;
    this.chosen = over.slot;
    UiSounds.emit('uiTick');
  }

  isHovering() {
    return this.hovered !== null;
  }

  render(ctx, rect, { player, state }) {
    const cards = this.cards(player, state);
    const card = this.shown(cards);
    this.heading(ctx, rect, this.label, player.className);
    cards.forEach(({ slot }, index) => this.renderTile(ctx, this.tileRect(rect, index, cards.length), SkillsTab.glyph(player, slot), slot === card.slot, slot === this.hovered));
    const { y, height } = this.tileRect(rect, 0, cards.length);
    this.renderCard(ctx, card, rect, y + height + this.view.skills.body.gap, state);
  }

  renderTile(ctx, rect, glyph, active, hovered) {
    const { icon, line, fill, chosen, edge, ring, color, radius } = this.tile;
    TouchTargets.add(rect);
    this.plate(ctx, rect, { fill: active ? chosen : fill, edge: active || hovered ? ring : edge, line: active ? line + 1 : line, faint: false, radius });
    ctx.save();
    ctx.translate(rect.x + rect.width / 2, rect.y + rect.height / 2);
    GlyphRenderer.draw(ctx, glyph, rect.width * icon, { color, lineWidth: line });
    ctx.restore();
  }

  renderCard(ctx, card, rect, y, state) {
    const { cooldown, text: textY, line, stats, row } = this.view.skills.body;
    const text = this.words;
    const right = rect.x + rect.width;
    const key = TouchWords.caps([(CONFIG.skillCluster.icons[card.slot] ?? CONFIG.skillCluster[card.slot]).key])[0].label;
    const keyWidth = this.renderKey(ctx, key, right, y - text.heading * 0.35);
    ctx.fillStyle = text.color;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    TextFit.fillLine(ctx, card.title, rect.x, y, rect.width - keyWidth - 12, text.title - 2, { bold: true, family: this.font });
    this.text(ctx, this.pick(CHARACTER_TEXT.skills.cooldown, state, { time: card.cooldown }), rect.x, y + cooldown, { size: text.small, bold: true, color: text.accent });
    let lineY = y + cooldown + textY;
    for (const words of this.wrap(ctx, card.description, rect.width, text.body)) {
      this.text(ctx, words, rect.x, lineY, { size: text.body });
      lineY += line;
    }
    lineY += stats;
    card.stats.forEach(([label, value], index) => {
      const at = lineY + index * row;
      this.text(ctx, label, rect.x, at, { size: text.small, color: text.muted });
      this.text(ctx, value, right, at, { size: text.small, bold: true, align: 'right' });
      this.rule(ctx, rect.x, at + row * 0.3, rect.width);
    });
  }

  rule(ctx, x, y, width) {
    ctx.save();
    ctx.globalAlpha *= this.settings.stats.ruleOpacity;
    ctx.fillStyle = this.words.color;
    ctx.fillRect(x, y, width, 1);
    ctx.restore();
  }

  renderKey(ctx, key, right, centerY) {
    const { height, padding, size, line } = this.view.skills.key;
    const width = this.measure(key, size) + padding * 2;
    ctx.save();
    ctx.strokeStyle = this.words.color;
    ctx.lineWidth = line;
    ctx.beginPath();
    ctx.roundRect(right - width, centerY - height / 2, width, height, height / 2);
    ctx.stroke();
    ctx.restore();
    this.text(ctx, key, right - width / 2, centerY + 1, { size, bold: true, align: 'center', baseline: 'middle' });
    return width;
  }
}
