import { LESSON_ICONS, LESSON_VIEW } from '../data/lessonView.js';
import { TUTORIAL_UI } from '../data/tutorial.js';
import { PanelTab } from '../ui/character/PanelTab.js';
import { RowList } from '../ui/character/RowList.js';
import { UiSounds } from '../ui/UiSounds.js';
import { LessonList } from './LessonList.js';
import { TutorialText } from './TutorialText.js';

export class LessonPage extends PanelTab {
  constructor(group, progress) {
    super({ id: group.id, icon: LESSON_ICONS[group.id] });
    this.group = group;
    this.progress = progress;
    this.rows = new RowList(LESSON_VIEW.rows);
    this.chosen = group.lessons[0];
  }

  get label() {
    return TutorialText.pick(this.group.title, this.progress.simpleMode);
  }

  lessons(classId) {
    return LessonList.for(classId).filter(({ id }) => this.group.lessons.includes(id));
  }

  next(classId) {
    return this.lessons(classId).find(({ id, steps }) => steps.length > 0 && !this.progress.isFinished(id)) ?? null;
  }

  onOpen({ classId }) {
    this.rows.clear();
    this.chosen = (this.next(classId) ?? this.lessons(classId)[0]).id;
  }

  shown(classId) {
    const lessons = this.lessons(classId);
    return lessons.find(({ id }) => id === this.chosen) ?? lessons[0];
  }

  update(input, rect, { classId }) {
    this.chosen = this.rows.update(input, rect, this.lessons(classId)) ?? this.chosen;
  }

  step(by, { classId }) {
    const lessons = this.lessons(classId);
    const next = lessons[lessons.indexOf(lessons.find(({ id }) => id === this.shown(classId).id)) + by];
    if (!next) return false;
    this.chosen = next.id;
    UiSounds.emit('uiTick');
    return true;
  }

  isHovering() {
    return this.rows.hovered !== null;
  }

  say(entry, values = {}) {
    return TutorialText.pick(entry, this.progress.simpleMode, { ...TutorialText.values(), ...values });
  }

  action({ classId }) {
    const { id, steps } = this.shown(classId);
    if (steps.length === 0) return { label: this.say(TUTORIAL_UI.comingSoon), enabled: false };
    return { label: this.say(this.progress.isFinished(id) ? TUTORIAL_UI.again : TUTORIAL_UI.start), enabled: true };
  }

  act({ classId }) {
    return { type: 'start', lessonId: this.shown(classId).id, classId };
  }

  render(ctx, rect, { classId, nextId }) {
    const lessons = this.lessons(classId);
    const shown = this.shown(classId);
    this.heading(ctx, rect, this.label, this.say(TUTORIAL_UI.finished, { count: lessons.filter(({ id }) => this.progress.isFinished(id)).length, max: lessons.length }));
    this.rows.render(rect, lessons, (lesson, row) => this.renderRow(ctx, row, lesson, { chosen: lesson.id === shown.id, next: lesson.id === nextId }));
  }

  renderRow(ctx, row, lesson, { chosen, next }) {
    const { badgeX, textX, nameY, name, noteY, right, soon } = LESSON_VIEW.row;
    const { words } = this;
    ctx.save();
    if (lesson.steps.length === 0) ctx.globalAlpha *= soon;
    this.row(ctx, row, { chosen, hovered: this.rows.hovered === lesson.id });
    this.renderBadge(ctx, row.x + badgeX, row.y + row.height / 2, lesson);
    this.text(ctx, this.say(lesson.title), row.x + textX, row.y + nameY, { size: name, bold: true });
    this.text(ctx, this.say(lesson.summary), row.x + textX, row.y + noteY, { size: words.small, color: words.muted });
    if (next) this.text(ctx, this.say(this.progress.finished.size > 0 ? TUTORIAL_UI.nextUp : TUTORIAL_UI.startHere), row.x + row.width - right, row.y + nameY, { size: words.small, bold: true, color: words.accent, align: 'right' });
    ctx.restore();
  }

  renderBadge(ctx, x, y, { id, number }) {
    const { badge, number: size, tick, line } = LESSON_VIEW.row;
    const { words } = this;
    const done = this.progress.isFinished(id);
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, badge, 0, Math.PI * 2);
    ctx.strokeStyle = done ? words.good : words.muted;
    ctx.lineWidth = line;
    ctx.stroke();
    ctx.restore();
    if (done) this.tick(ctx, x, y, tick, words.good, line * 1.7);
    else this.text(ctx, number, x, y + 1, { size, bold: true, color: words.muted, align: 'center', baseline: 'middle' });
  }
}
