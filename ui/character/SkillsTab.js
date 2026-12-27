import { CONFIG } from '../../data/config.js';
import { skillCards } from '../../data/skillCards.js';
import { GlyphRenderer } from '../GlyphRenderer.js';
import { TouchWords } from '../../tutorial/TouchWords.js';
import { CharacterTab } from './CharacterTab.js';

export class SkillsTab extends CharacterTab {
  render(ctx, rect, { player, state }) {
    const top = this.heading(ctx, rect, this.label, player.className);
    const cards = skillCards(player, state.game.tutorialProgress.simpleMode);
    const compact = cards.length >= this.settings.skills.compactFrom;
    const height = (rect.y + rect.height - top) / cards.length;
    cards.forEach((card, index) => {
      const y = top + index * height;
      this.renderEntry(ctx, card, rect.x, y, rect.width, compact, ({ skill: player.pathGlyph, ultimate: player.ultimateGlyph }[card.slot] ?? player.classDef.skillGlyphs?.[card.slot]) ?? CONFIG.skillCluster.icons[card.slot]?.glyph);
      if (index < cards.length - 1) this.rule(ctx, rect.x, y + height - 8, rect.width);
    });
  }

  renderEntry(ctx, card, x, y, width, compact, glyph) {
    const { skills, text } = this.settings;
    const radius = skills.glyphRadius;
    const cx = x + radius + 2;
    const cy = y + radius + 6;
    ctx.save();
    ctx.strokeStyle = text.color;
    ctx.lineWidth = skills.ringWidth;
    ctx.setLineDash(skills.ringDash);
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.translate(cx, cy);
    GlyphRenderer.draw(ctx, glyph, radius * skills.glyphScale, { color: text.color, lineWidth: skills.glyphLineWidth });
    ctx.restore();
    const textX = cx + radius + 16;
    const textWidth = x + width - textX;
    this.text(ctx, card.title, textX, y + 22, { size: text.heading, bold: true });
    this.renderKey(ctx, TouchWords.caps([(CONFIG.skillCluster.icons[card.slot] ?? CONFIG.skillCluster[card.slot]).key])[0].label, x + width, y + 16);
    const cooldownX = compact ? textX + this.measure(card.title, text.heading) + 10 : textX;
    this.text(ctx, `Cooldown: ${card.cooldown}`, cooldownX, compact ? y + 22 : y + 40, { size: text.small, bold: true, color: text.accent });
    let lineY = compact ? y + 40 : y + 58;
    for (const line of this.wrap(ctx, card.description, textWidth, text.small)) {
      this.text(ctx, line, textX, lineY, { size: text.small });
      lineY += skills.lineHeight;
    }
    const stats = card.stats.map(([label, value]) => `${label} ${value}`).join(' · ');
    for (const line of this.wrap(ctx, stats, textWidth, text.small)) {
      this.text(ctx, line, textX, lineY, { size: text.small, color: text.muted });
      lineY += skills.lineHeight;
    }
  }

  rule(ctx, x, y, width) {
    const { text, skills } = this.settings;
    ctx.save();
    ctx.globalAlpha *= skills.ruleOpacity;
    ctx.strokeStyle = text.color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + width / 2, y + 3, x + width, y - 1);
    ctx.stroke();
    ctx.restore();
  }

  renderKey(ctx, key, rightX, centerY) {
    const { keyLabel } = CONFIG.skillCluster;
    const { text } = this.settings;
    const width = this.measure(key, keyLabel.size) + keyLabel.paddingX * 2;
    ctx.save();
    ctx.strokeStyle = text.color;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(rightX - width, centerY - keyLabel.height / 2, width, keyLabel.height, keyLabel.height / 2);
    ctx.stroke();
    ctx.restore();
    this.text(ctx, key, rightX - width / 2, centerY + 1, { size: keyLabel.size, bold: true, align: 'center', baseline: 'middle' });
  }
}
