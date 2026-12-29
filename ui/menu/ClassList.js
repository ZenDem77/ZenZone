import { CONFIG } from '../../data/config.js';
import { CLASSES } from '../../data/classes.js';
import { CLASS_VIEW } from '../../data/menuScreens.js';
import { TouchTargets } from '../../systems/TouchTargets.js';
import { TextFit } from '../TextFit.js';
import { ThemePanel } from '../ThemePanel.js';
import { UiSounds } from '../UiSounds.js';
import { MenuLayout } from './MenuLayout.js';

export class ClassList {
  constructor() {
    this.hovered = null;
    this.time = 0;
    this.puppets = new Map(CLASSES.map((classDef) => {
      const puppet = new classDef.entity(classDef, 0, 0);
      puppet.aimAngle = this.look.portrait.poses[classDef.id]?.angle ?? 0;
      return [classDef.id, puppet];
    }));
  }

  static reach({ weapon, range }) {
    return `${weapon} · ${range} range`;
  }

  get look() {
    return CLASS_VIEW.list;
  }

  get right() {
    return MenuLayout.left + this.look.width + this.look.out;
  }

  rect(index) {
    const { top, width, height, gap } = this.look;
    return { x: MenuLayout.left, y: top + index * (height + gap), width, height };
  }

  at(point, classes) {
    return classes.find((_, index) => TouchTargets.holding(this.rect(index), point)) ?? null;
  }

  update(realDt, mouse, classes, selected) {
    this.time += realDt;
    const over = this.at(mouse, classes);
    this.hovered = over === selected ? null : over;
    if (this.hovered) UiSounds.hover(`class-${over.id}`);
  }

  render(ctx, classes, selected) {
    classes.forEach((classDef, index) => this.renderRow(ctx, classDef, this.rect(index), classDef === selected));
  }

  renderRow(ctx, classDef, rect, chosen) {
    const { out, radius, line, text, gem, active, note } = this.look;
    const { theme } = CONFIG;
    const { x, y, height } = rect;
    const width = rect.width + (chosen ? out : 0);
    TouchTargets.add(rect);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    ctx.fillStyle = chosen ? active.fill : this.hovered === classDef ? theme.buttonQuietHover : theme.buttonQuiet;
    ctx.fill();
    ctx.strokeStyle = chosen ? active.edge : theme.buttonTrim;
    ctx.lineWidth = chosen ? line : line / 2;
    ctx.stroke();
    this.renderPortrait(ctx, classDef, rect, chosen);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    const room = rect.width - text.x - text.padding;
    ctx.fillStyle = chosen ? active.edge : theme.buttonText;
    TextFit.fillLine(ctx, classDef.name, x + text.x, y + text.nameY, room, text.name, { bold: true });
    ctx.fillStyle = chosen ? active.note : note;
    TextFit.fillLine(ctx, ClassList.reach(classDef), x + text.x, y + text.noteY, room, text.note);
    if (chosen) {
      ctx.fillStyle = active.edge;
      ThemePanel.gem(ctx, x + width, y + height / 2, gem);
    }
    ctx.restore();
  }

  renderPortrait(ctx, classDef, rect, chosen) {
    const { portrait, active } = this.look;
    const { size, radius, scale, poses } = portrait;
    const { x, y } = poses[classDef.id] ?? { x: size / 2, y: size / 2 };
    ctx.save();
    ctx.translate(rect.x + portrait.x, rect.y + (rect.height - size) / 2);
    ctx.beginPath();
    ctx.roundRect(0, 0, size, size, radius);
    ctx.save();
    ctx.fillStyle = portrait.back;
    ctx.fill();
    ctx.fillStyle = `${classDef.color}${portrait.tint}`;
    ctx.fill();
    ctx.clip();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    this.puppets.get(classDef.id).render(ctx, chosen ? this.time : 0);
    ctx.restore();
    ctx.strokeStyle = chosen ? active.edge : portrait.edge;
    ctx.lineWidth = portrait.line;
    ctx.beginPath();
    ctx.roundRect(0, 0, size, size, radius);
    ctx.stroke();
    ctx.restore();
  }
}
