import { State } from './State.js';
import { CONFIG } from '../data/config.js';
import { PATCH_NOTES } from '../data/patchNotes.js';
import { PATCH_NOTES_TEXT, PATCH_NOTES_VIEW } from '../data/patchNotesView.js';
import { PatchNews } from '../systems/PatchNews.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { ScreenTitle } from '../ui/ScreenTitle.js';
import { ThemePanel } from '../ui/ThemePanel.js';
import { UiSounds } from '../ui/UiSounds.js';
import { CloseButton } from '../ui/character/CloseButton.js';
import { ArrowButton } from '../ui/menu/ArrowButton.js';
import { Entrance } from '../ui/menu/Entrance.js';
import { MenuKeys } from '../ui/menu/MenuKeys.js';
import { MenuLayout } from '../ui/menu/MenuLayout.js';
import { NotesPage } from '../ui/notes/NotesPage.js';
import { NotesRail } from '../ui/notes/NotesRail.js';
import { NotesScroll } from '../ui/notes/NotesScroll.js';

export class PatchNotesState extends State {
  constructor(game) {
    super(game);
    this.versions = PATCH_NOTES;
    this.index = 0;
    this.chosen = null;
    this.page = new NotesPage();
    this.scroll = new NotesScroll();
    this.opening = new Entrance();
    this.closeButton = new CloseButton({ x: 0, y: 0, width: 0 });
    this.olderButton = new ArrowButton(-1, { sound: null });
    this.newerButton = new ArrowButton(1, { sound: null });
  }

  get backdrop() {
    return 'page';
  }

  get beds() {
    return CONFIG.audio.ambience.menu;
  }

  get notes() {
    return this.versions[this.index];
  }

  get arrows() {
    return this.versions.length > 1 ? [this.olderButton, this.newerButton] : [];
  }

  get board() {
    const { board, rail } = PATCH_NOTES_VIEW;
    const x = MenuLayout.left + rail.width + board.left;
    return { x, y: board.top, width: MenuLayout.right - board.edge - x, height: CONFIG.canvas.height - board.top - board.bottom };
  }

  get box() {
    const { x, y, width, height } = this.board;
    const { padding } = PATCH_NOTES_VIEW.board;
    return { x: x + padding.left, y: y + padding.y, width: width - padding.left - padding.right, height: height - padding.y * 2 };
  }

  get section() {
    if (this.chosen !== null) return this.chosen;
    const { anchors } = this.page;
    const { at, most } = this.scroll;
    if (most > 0 && at >= most - 1) return anchors.length - 1;
    return Math.max(0, anchors.findLastIndex((anchor) => anchor <= at + PATCH_NOTES_VIEW.page.band.height));
  }

  enter() {
    PatchNews.read();
    Object.assign(this.closeButton, MenuLayout.close);
    const { gap, width } = PATCH_NOTES_VIEW.version;
    const { newerButton: newer, olderButton: older } = this;
    Object.assign(newer, { x: this.closeButton.x - gap - newer.width, y: MenuLayout.close.y });
    Object.assign(older, { x: newer.x - width - older.width, y: newer.y });
    this.page.clear();
    this.opening.start();
    this.show(0);
  }

  show(index) {
    this.index = index;
    this.chosen = null;
    this.scroll.reset();
    this.olderButton.enabled = index < this.versions.length - 1;
    this.newerButton.enabled = index > 0;
  }

  turn(by) {
    if (by === 0 || !this.versions[this.index + by]) return;
    UiSounds.emit('pageTurn');
    this.show(this.index + by);
  }

  jump(index) {
    UiSounds.emit('uiTick');
    this.chosen = index;
    this.scroll.glideTo(this.page.anchors[index] ?? 0);
  }

  update() {
    const { input } = this.game;
    const { mouse } = input;
    if (this.closeButton.isClicked(input) || input.wasPressed('Escape')) {
      UiSounds.emit('uiBack');
      this.game.changeState('Menu');
      return;
    }
    const [older, newer] = this.arrows;
    if (older?.isClicked(input)) this.turn(1);
    else if (newer?.isClicked(input)) this.turn(-1);
    else this.turn(-MenuKeys.across(input));
    const under = NotesRail.at(mouse, this.notes.sections);
    if (under !== null && input.wasPressed('Mouse0')) this.jump(under);
    if (this.scroll.update(input, this.board, this.game.step)) this.chosen = null;
    this.game.setPointer(under !== null || [this.closeButton, ...this.arrows].some((button) => button.isHovered(mouse)));
  }

  updateRealtime(realDt) {
    this.opening.update(realDt);
  }

  render(ctx) {
    const { mouse } = this.game.input;
    const { simpleMode: simple } = this.game.tutorialProgress;
    const { board, box } = this;
    const { sections } = this.notes;
    this.page.lay(ctx, this.notes, box.width);
    this.scroll.fit(this.page.height, box.height);
    this.opening.render(ctx, -1, () => {
      ScreenTitle.render(ctx, TutorialText.pick(PATCH_NOTES_TEXT.title, simple));
      NotesRail.render(ctx, sections, { active: this.section, hovered: NotesRail.at(mouse, sections) });
    });
    this.opening.render(ctx, 1, () => {
      ThemePanel.board(ctx, board.x, board.y, board.width, board.height);
      this.page.render(ctx, box, this.scroll.at);
      this.renderBar(ctx, box);
    });
    this.renderVersion(ctx, mouse);
    this.closeButton.render(ctx, mouse);
  }

  renderVersion(ctx, mouse) {
    const { version: { y, width, look } } = PATCH_NOTES_VIEW;
    this.arrows.forEach((button) => button.render(ctx, mouse));
    const right = this.arrows.length > 0 ? this.newerButton.x : this.closeButton.x;
    ScreenTitle.write(ctx, this.notes.version, right - width / 2, { ...look, y }, { bold: true, align: 'center', width });
  }

  renderBar(ctx, { x, y, width, height }) {
    const { at, most } = this.scroll;
    if (most === 0) return;
    const { bar, page: { colors } } = PATCH_NOTES_VIEW;
    const size = Math.max(bar.least, (height * height) / this.page.height);
    const left = x + width + bar.gap;
    for (const [top, tall, color] of [[y, height, colors.rule], [y + ((height - size) * at) / most, size, colors.accent]]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(left, top, bar.width, tall, bar.width / 2);
      ctx.fill();
    }
  }
}
