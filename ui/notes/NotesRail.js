import { CONFIG } from '../../data/config.js';
import { PATCH_NOTES_VIEW } from '../../data/patchNotesView.js';
import { TouchTargets } from '../../systems/TouchTargets.js';
import { GlyphRenderer } from '../GlyphRenderer.js';
import { TextFit } from '../TextFit.js';
import { MenuLayout } from '../menu/MenuLayout.js';

export class NotesRail {
  static rect(index) {
    const { top, width, height, gap } = PATCH_NOTES_VIEW.rail;
    return { x: MenuLayout.left, y: top + index * (height + gap), width, height };
  }

  static at(point, sections) {
    const index = sections.findIndex((_, place) => TouchTargets.holding(NotesRail.rect(place), point));
    return index === -1 ? null : index;
  }

  static render(ctx, sections, { active, hovered }) {
    sections.forEach((section, index) => NotesRail.renderRow(ctx, section, NotesRail.rect(index), { chosen: index === active, lit: index === hovered }));
  }

  static renderRow(ctx, { id, name }, rect, { chosen, lit }) {
    const { radius, icon, label, line, active } = PATCH_NOTES_VIEW.rail;
    const { theme } = CONFIG;
    const ink = chosen ? active.ink : theme.buttonText;
    TouchTargets.add(rect);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(rect.x, rect.y, rect.width, rect.height, radius);
    ctx.fillStyle = chosen ? active.fill : lit ? theme.buttonQuietHover : theme.buttonQuiet;
    ctx.fill();
    ctx.strokeStyle = chosen ? active.ink : theme.buttonTrim;
    ctx.lineWidth = chosen ? active.line : line;
    ctx.stroke();
    ctx.save();
    ctx.translate(rect.x + icon.x, rect.y + rect.height / 2);
    GlyphRenderer.draw(ctx, PATCH_NOTES_VIEW.icons[id], icon.size, { color: ink, lineWidth: icon.line });
    ctx.restore();
    ctx.fillStyle = ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    TextFit.fillLine(ctx, name, rect.x + label.x, rect.y + rect.height / 2 + 1, rect.width - label.x - label.right, label.size, { bold: true, family: CONFIG.characterScreen.font });
    ctx.restore();
  }
}
