import { CONFIG } from '../data/config.js';
import { CLASSES, getClass } from '../data/classes.js';
import { TUTORIAL_GROUPS, TUTORIAL_BASICS, TUTORIAL_UI } from '../data/tutorial.js';
import { Button } from '../ui/Button.js';
import { SwitchButton } from '../ui/SwitchButton.js';
import { ThemePanel } from '../ui/ThemePanel.js';
import { Backdrop } from '../ui/Backdrop.js';
import { LessonCard } from './LessonCard.js';
import { LessonList } from './LessonList.js';
import { TutorialText } from './TutorialText.js';
import { GlossaryPage } from './GlossaryPage.js';
import { UiSounds } from '../ui/UiSounds.js';

const OFFERED = CLASSES.filter(({ ownGuide }) => !ownGuide);

export class TutorialHub {
  constructor(progress) {
    this.progress = progress;
    this.time = 0;
    this.classId = OFFERED[0].id;
    this.allowClassChange = true;
    this.closeLabel = TUTORIAL_UI.back;
    this.cards = this.buildCards();
    this.glossary = new GlossaryPage(progress);
    this.page = 'lessons';
    const { buttons, toggle } = CONFIG.tutorial.hub;
    const toggleY = buttons.y + (buttons.height - toggle.height) / 2;
    this.closeButton = new Button({ x: 0, y: buttons.y, width: buttons.width, height: buttons.height, label: '', fontSize: 20, quiet: true, sound: null });
    this.simpleButton = new SwitchButton({ x: 0, y: toggleY, width: toggle.width, height: toggle.height, label: '', fontSize: 18 });
    this.classButton = new Button({ x: 0, y: toggleY, width: toggle.width, height: toggle.height, label: '', fontSize: 18, quiet: true, sound: 'uiToggle' });
    this.glossaryButton = new Button({ x: 0, y: toggleY, width: toggle.width, height: toggle.height, label: '', fontSize: 18, quiet: true, sound: 'uiOpen' });
    this.placeButtons();
  }

  placeButtons() {
    const { spacing } = CONFIG.tutorial.hub.buttons;
    const row = this.buttons;
    const total = row.reduce((sum, button) => sum + button.width, 0) + spacing * (row.length - 1);
    let x = (CONFIG.canvas.width - total) / 2;
    row.forEach((button) => {
      button.x = x;
      x += button.width + spacing;
    });
  }

  get left() {
    const { card } = CONFIG.tutorial.hub;
    const longest = Math.max(...TUTORIAL_GROUPS.map((group) => group.lessons.length));
    return (CONFIG.canvas.width - longest * card.width - (longest - 1) * card.gap) / 2;
  }

  buildCards() {
    const { card, top, groupLabelHeight, groupGap } = CONFIG.tutorial.hub;
    const { left } = this;
    const cards = [];
    const open = LessonList.for(this.classId);
    TUTORIAL_GROUPS.forEach((group, groupIndex) => {
      const y = top + groupIndex * (groupLabelHeight + card.height + groupGap) + groupLabelHeight;
      const lessons = group.lessons.map((id) => open.find((entry) => entry.id === id)).filter(Boolean);
      lessons.forEach((lesson, index) => cards.push(new LessonCard(lesson, left + index * (card.width + card.gap), y, cards.length)));
    });
    return cards;
  }

  open({ classId = null, allowClassChange = true, closeLabel = TUTORIAL_UI.back } = {}) {
    this.time = 0;
    this.page = 'lessons';
    if (classId) this.classId = classId;
    this.cards = this.buildCards();
    this.allowClassChange = allowClassChange;
    this.closeLabel = closeLabel;
    this.placeButtons();
  }

  get simple() {
    return this.progress.simpleMode;
  }

  get buttons() {
    const row = [this.closeButton, this.simpleButton];
    if (this.allowClassChange) row.push(this.classButton);
    if (this.page === 'lessons') row.push(this.glossaryButton);
    return row;
  }

  get values() {
    return TutorialText.values(getClass(this.classId));
  }

  showPage(page) {
    this.page = page;
    this.placeButtons();
  }

  update(realDt, mouse) {
    this.time += realDt;
    if (this.page === 'lessons') this.cards.forEach((card) => card.update(realDt, mouse));
  }

  isHovering(mouse) {
    const content = this.page === 'lessons' ? this.cards.some((card) => card.isHovered(mouse)) : this.glossary.isHovering(mouse);
    return content || this.buttons.some((button) => button.isHovered(mouse));
  }

  handleInput(input) {
    const leaving = input.wasPressed('Escape') || this.closeButton.isClicked(input);
    if (leaving) UiSounds.emit(this.page === 'glossary' ? 'uiBack' : 'uiClose');
    if (leaving && this.page === 'glossary') {
      this.showPage('lessons');
      return null;
    }
    if (leaving) return { type: 'close' };
    if (this.simpleButton.isClicked(input)) this.progress.setSimpleMode(!this.simple);
    if (this.page === 'lessons' && this.glossaryButton.isClicked(input)) {
      this.glossary.refresh();
      this.showPage('glossary');
      return null;
    }
    if (this.allowClassChange && this.classButton.isClicked(input)) {
      const index = OFFERED.findIndex((entry) => entry.id === this.classId);
      this.classId = OFFERED[(index + 1) % OFFERED.length].id;
    }
    if (this.page === 'glossary') {
      this.glossary.handleInput(input);
      return null;
    }
    if (!input.wasPressed('Mouse0')) return null;
    const card = this.cards.find((entry) => entry.isHovered(input.mouse));
    if (card) UiSounds.emit('uiConfirm');
    return card ? { type: 'start', lessonId: card.lesson.id, classId: this.classId } : null;
  }

  render(ctx, mouse) {
    const simple = this.simple;
    ctx.save();
    Backdrop.render(ctx, 'page');
    const onGlossary = this.page === 'glossary';
    if (onGlossary) {
      this.glossary.render(ctx, mouse, simple, this.values);
    } else {
      ThemePanel.heading(ctx, TutorialText.pick(TUTORIAL_UI.hubTitle, simple), CONFIG.tutorial.hub.titleY, TutorialText.pick(TUTORIAL_UI.hubSubtitle, simple));
      this.renderLessons(ctx, simple);
    }
    this.closeButton.label = TutorialText.pick(onGlossary ? TUTORIAL_UI.back : this.closeLabel, simple);
    this.glossaryButton.label = TutorialText.pick(TUTORIAL_UI.glossary, simple);
    this.simpleButton.label = TutorialText.pick(TUTORIAL_UI.simpleMode, simple);
    this.simpleButton.on = simple;
    this.classButton.label = `${TutorialText.pick(TUTORIAL_UI.classLabel, simple)}: ${getClass(this.classId).name}`;
    this.buttons.forEach((button) => button.render(ctx, mouse));
    ctx.restore();
  }

  renderLessons(ctx, simple) {
    this.renderGroupLabels(ctx, simple);
    this.cards.forEach((card) => card.render(ctx, this.time, {
      simple,
      finished: this.progress.isFinished(card.lesson.id),
      startHere: TUTORIAL_BASICS.includes(card.lesson.id),
    }));
  }

  renderGroupLabels(ctx, simple) {
    const { theme } = CONFIG;
    const { card, top, groupLabelHeight, groupGap, group: label } = CONFIG.tutorial.hub;
    const { left } = this;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.fillStyle = label.color;
    ctx.strokeStyle = label.outline;
    ctx.lineWidth = label.outlineWidth;
    ctx.font = `bold ${label.size}px ${theme.font}`;
    TUTORIAL_GROUPS.forEach((group, index) => {
      const y = top + index * (groupLabelHeight + card.height + groupGap) + groupLabelHeight / 2 - 2;
      ctx.strokeText(TutorialText.pick(group.title, simple), left, y);
      ctx.fillText(TutorialText.pick(group.title, simple), left, y);
    });
  }
}
