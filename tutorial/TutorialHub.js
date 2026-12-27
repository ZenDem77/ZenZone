import { CONFIG } from '../data/config.js';
import { CLASSES, getClass } from '../data/classes.js';
import { TUTORIAL_GROUPS, TUTORIAL_BASICS, TUTORIAL_UI } from '../data/tutorial.js';
import { Button } from '../ui/Button.js';
import { SwitchButton } from '../ui/SwitchButton.js';
import { PhoneShelf } from '../ui/PhoneShelf.js';
import { ThemePanel } from '../ui/ThemePanel.js';
import { Backdrop } from '../ui/Backdrop.js';
import { LessonCard } from './LessonCard.js';
import { LessonList } from './LessonList.js';
import { PhoneSizes } from '../systems/PhoneSizes.js';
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
    this.shelf = new PhoneShelf('lessons');
    this.cards = this.buildCards();
    this.glossary = new GlossaryPage(progress);
    this.page = 'lessons';
    const { buttons, toggle } = CONFIG.tutorial.hub;
    const toggleY = buttons.y + (buttons.height - toggle.height) / 2;
    this.closeButton = new Button({ x: 0, y: buttons.y, width: buttons.width, height: buttons.height, label: '', fontSize: buttons.fontSize, quiet: true, sound: null });
    const { fontSize } = toggle;
    this.simpleButton = new SwitchButton({ x: 0, y: toggleY, width: toggle.width, height: toggle.height, label: '', fontSize });
    this.classButton = new Button({ x: 0, y: toggleY, width: toggle.width, height: toggle.height, label: '', fontSize, quiet: true, sound: 'uiToggle' });
    this.glossaryButton = new Button({ x: 0, y: toggleY, width: toggle.width, height: toggle.height, label: '', fontSize, quiet: true, sound: 'uiOpen' });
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
    return (CONFIG.canvas.width - this.across) / 2;
  }

  get across() {
    const { card, columns } = CONFIG.tutorial.hub;
    const longest = Math.min(columns, Math.max(...TUTORIAL_GROUPS.map((group) => group.lessons.length)));
    return longest * card.width + (longest - 1) * card.gap;
  }

  get groupTops() {
    const { card, top, columns, groupLabelHeight, groupGap } = CONFIG.tutorial.hub;
    let y = top;
    return TUTORIAL_GROUPS.map(({ lessons }) => {
      const start = y;
      const rows = Math.ceil(lessons.length / columns);
      y += groupLabelHeight + rows * card.height + (rows - 1) * card.gap + groupGap;
      return start;
    });
  }

  buildCards() {
    const { card, columns, groupLabelHeight } = CONFIG.tutorial.hub;
    const { left, groupTops } = this;
    const cards = [];
    const open = LessonList.for(this.classId);
    TUTORIAL_GROUPS.forEach((group, groupIndex) => {
      const y = groupTops[groupIndex] + groupLabelHeight;
      const lessons = group.lessons.map((id) => open.find((entry) => entry.id === id)).filter(Boolean);
      lessons.forEach((lesson, index) => cards.push(new LessonCard(lesson, left + (index % columns) * (card.width + card.gap), y + Math.floor(index / columns) * (card.height + card.gap), cards.length)));
    });
    this.shelf.fit(cards, { across: this.across, down: card.height, above: groupLabelHeight });
    return cards;
  }

  open({ classId = null, allowClassChange = true, closeLabel = TUTORIAL_UI.back } = {}) {
    this.time = 0;
    this.shelf.open();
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
    this.shelf.update(realDt);
    this.glossary.update(realDt);
    const point = this.shelf.mouse(mouse);
    if (this.page === 'lessons') this.cards.forEach((card) => card.update(realDt, point));
  }

  isHovering(mouse) {
    const content = this.page === 'lessons' ? this.cards.some((card) => card.isHovered(this.shelf.mouse(mouse))) : this.glossary.isHovering(mouse);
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
    const card = this.cards.find((entry) => entry.isHovered(this.shelf.mouse(input.mouse)));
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
      ThemePanel.heading(ctx, TutorialText.pick(TUTORIAL_UI.hubTitle, simple), CONFIG.tutorial.hub.titleY, PhoneSizes.on ? null : TutorialText.pick(TUTORIAL_UI.hubSubtitle, simple));
      this.shelf.render(ctx, mouse, () => this.renderLessons(ctx, simple));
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
    const { groupLabelHeight, group: label } = CONFIG.tutorial.hub;
    const { left, groupTops } = this;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.fillStyle = label.color;
    ctx.strokeStyle = label.outline;
    ctx.lineWidth = label.outlineWidth;
    ctx.font = `bold ${label.size}px ${theme.font}`;
    TUTORIAL_GROUPS.forEach((group, index) => {
      const y = groupTops[index] + groupLabelHeight / 2 - 2;
      ctx.strokeText(TutorialText.pick(group.title, simple), left, y);
      ctx.fillText(TutorialText.pick(group.title, simple), left, y);
    });
  }
}
