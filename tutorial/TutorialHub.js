import { CONFIG } from '../data/config.js';
import { CLASSES, getClass } from '../data/classes.js';
import { TUTORIAL_GROUPS, TUTORIAL_LESSONS, TUTORIAL_BASICS, TUTORIAL_UI } from '../data/tutorial.js';
import { Button } from '../ui/Button.js';
import { Backdrop } from '../ui/Backdrop.js';
import { LessonCard } from './LessonCard.js';
import { TutorialText } from './TutorialText.js';
import { GlossaryPage } from './GlossaryPage.js';
import { UiSounds } from '../ui/UiSounds.js';

export class TutorialHub {
  constructor(progress) {
    this.progress = progress;
    this.time = 0;
    this.classId = CLASSES[0].id;
    this.allowClassChange = true;
    this.closeLabel = TUTORIAL_UI.back;
    this.cards = this.buildCards();
    this.glossary = new GlossaryPage();
    this.page = 'lessons';
    const { buttons, toggle } = CONFIG.tutorial.hub;
    const toggleY = buttons.y + (buttons.height - toggle.height) / 2;
    this.closeButton = new Button({ x: 0, y: buttons.y, width: buttons.width, height: buttons.height, label: '', fontSize: 20, quiet: true, sound: null });
    this.simpleButton = new Button({ x: 0, y: toggleY, width: toggle.width, height: toggle.height, label: '', fontSize: 18, quiet: true, sound: 'uiToggle' });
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
    TUTORIAL_GROUPS.forEach((group, groupIndex) => {
      const y = top + groupIndex * (groupLabelHeight + card.height + groupGap) + groupLabelHeight;
      group.lessons.forEach((id, index) => {
        const lesson = TUTORIAL_LESSONS.find((entry) => entry.id === id);
        cards.push(new LessonCard(lesson, left + index * (card.width + card.gap), y, cards.length));
      });
    });
    return cards;
  }

  open({ classId = null, allowClassChange = true, closeLabel = TUTORIAL_UI.back } = {}) {
    this.time = 0;
    this.page = 'lessons';
    if (classId) this.classId = classId;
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
      this.showPage('glossary');
      return null;
    }
    if (this.allowClassChange && this.classButton.isClicked(input)) {
      const index = CLASSES.findIndex((entry) => entry.id === this.classId);
      this.classId = CLASSES[(index + 1) % CLASSES.length].id;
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
    const { theme } = CONFIG;
    const { width } = CONFIG.canvas;
    const simple = this.simple;
    ctx.save();
    Backdrop.render(ctx, 'menu');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = theme.text;
    ctx.font = `bold 44px ${theme.font}`;
    const onGlossary = this.page === 'glossary';
    ctx.fillText(TutorialText.pick(onGlossary ? TUTORIAL_UI.glossaryTitle : TUTORIAL_UI.hubTitle, simple), width / 2, 50);
    ctx.fillStyle = theme.textMuted;
    ctx.font = `${TutorialText.size(simple)}px ${theme.font}`;
    ctx.fillText(TutorialText.pick(onGlossary ? TUTORIAL_UI.glossarySubtitle : TUTORIAL_UI.hubSubtitle, simple), width / 2, 92);
    if (onGlossary) this.glossary.render(ctx, mouse, simple, this.values);
    else this.renderLessons(ctx, simple);
    this.closeButton.label = TutorialText.pick(onGlossary ? TUTORIAL_UI.back : this.closeLabel, simple);
    this.glossaryButton.label = TutorialText.pick(TUTORIAL_UI.glossary, simple);
    this.simpleButton.label = `${TutorialText.pick(TUTORIAL_UI.simpleMode, simple)}: ${simple ? 'On' : 'Off'}`;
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
    const { card, top, groupLabelHeight, groupGap } = CONFIG.tutorial.hub;
    const { left } = this;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = theme.text;
    ctx.font = `bold 20px ${theme.font}`;
    TUTORIAL_GROUPS.forEach((group, index) => {
      const y = top + index * (groupLabelHeight + card.height + groupGap) + groupLabelHeight / 2 - 2;
      ctx.fillText(TutorialText.pick(group.title, simple), left, y);
    });
  }
}
