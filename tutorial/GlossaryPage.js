import { CONFIG } from '../data/config.js';
import { GLOSSARY_TERMS } from '../data/glossary.js';
import { RichText } from './RichText.js';
import { TutorialText } from './TutorialText.js';
import { UiSounds } from '../ui/UiSounds.js';

export class GlossaryPage {
  constructor() {
    this.selectedId = GLOSSARY_TERMS[0].id;
    this.boxes = [];
    this.chips = GLOSSARY_TERMS.map((entry, index) => ({ entry, ...this.chipRect(index) }));
  }

  get settings() {
    return CONFIG.tutorial.glossaryPage;
  }

  chipRect(index) {
    const { top, left, columns, chipWidth, chipHeight, chipGap } = this.settings;
    const rows = Math.ceil(GLOSSARY_TERMS.length / columns);
    const column = Math.floor(index / rows);
    const row = index % rows;
    return { x: left + column * (chipWidth + chipGap), y: top + row * (chipHeight + chipGap), width: chipWidth, height: chipHeight };
  }

  chipAt(point) {
    return this.chips.find((chip) => point.x >= chip.x && point.x <= chip.x + chip.width && point.y >= chip.y && point.y <= chip.y + chip.height) ?? null;
  }

  isHovering(mouse) {
    return this.chipAt(mouse) !== null || RichText.termAt(this.boxes, mouse) !== null;
  }

  select(termId) {
    if (!GLOSSARY_TERMS.some((entry) => entry.id === termId)) return;
    this.selectedId = termId;
    UiSounds.emit('pageTurn');
  }

  handleInput(input) {
    if (!input.wasPressed('Mouse0')) return;
    const chip = this.chipAt(input.mouse);
    if (chip) this.select(chip.entry.id);
    const link = RichText.termAt(this.boxes, input.mouse);
    if (link) this.select(link);
  }

  render(ctx, mouse, simple, values) {
    const { theme } = CONFIG;
    const settings = this.settings;
    ctx.save();
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    for (const chip of this.chips) {
      const selected = chip.entry.id === this.selectedId;
      const hovered = this.chipAt(mouse) === chip;
      if (hovered) UiSounds.hover(`term-${chip.entry.id}`);
      ctx.beginPath();
      ctx.roundRect(chip.x, chip.y, chip.width, chip.height, chip.height / 2);
      ctx.fillStyle = selected ? settings.selected : hovered ? theme.panelHover : theme.panel;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = selected ? settings.selected : theme.outline;
      ctx.stroke();
      ctx.fillStyle = selected ? theme.textInverse : theme.text;
      ctx.font = `bold 15px ${theme.font}`;
      ctx.fillText(TutorialText.pick(chip.entry.term, simple, values), chip.x + chip.width / 2, chip.y + chip.height / 2 + 1);
    }
    this.renderDefinition(ctx, simple, values);
    ctx.restore();
  }

  renderDefinition(ctx, simple, values) {
    const { theme } = CONFIG;
    const settings = this.settings;
    const entry = GLOSSARY_TERMS.find((term) => term.id === this.selectedId);
    const bottom = Math.max(...this.chips.map((chip) => chip.y + chip.height));
    const height = bottom - settings.top;
    const x = settings.panelLeft;
    const width = settings.panelWidth;
    ctx.beginPath();
    ctx.roundRect(x, settings.top, width, height, settings.panelRadius);
    ctx.fillStyle = theme.panel;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = settings.selected;
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = theme.text;
    ctx.font = `bold ${settings.titleSize}px ${theme.font}`;
    ctx.fillText(TutorialText.pick(entry.term, simple, values), x + settings.padding, settings.top + settings.padding);
    const size = TutorialText.size(simple);
    const lineHeight = size * CONFIG.tutorial.text.lineGap;
    ctx.font = `bold ${size}px ${theme.font}`;
    const layout = RichText.layout(ctx, TutorialText.pickRich(entry.definition, simple, values), width - settings.padding * 2);
    this.boxes = RichText.render(ctx, layout, {
      x: x + settings.padding,
      y: settings.top + settings.padding + settings.titleSize + settings.padding,
      lineHeight,
      fontSize: size,
      align: 'left',
      color: theme.text,
    });
  }
}
