import { CONFIG } from '../data/config.js';
import { YARD, YARD_TEXT } from '../data/katana/yard.js';
import { bookOf } from '../data/scrollBooks.js';
import { ScrollPaper } from '../scroll/ScrollPaper.js';
import { ScrollRecord } from '../scroll/ScrollRecord.js';
import { ScrollText } from '../scroll/ScrollText.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { TextFit } from '../ui/TextFit.js';
import { TimingBar } from '../ui/TimingBar.js';
import { UiSounds } from '../ui/UiSounds.js';
import { PracticeState } from './PracticeState.js';

export class YardState extends PracticeState {
  constructor(game) {
    super(game);
    this.papers = new Map();
    this.book = null;
    this.chapter = null;
    this.page = null;
    this.marks = [];
    this.kind = null;
    this.emptySince = null;
  }

  enter({ id, page, reader }) {
    this.chapter = ScrollRecord.chapter(id);
    this.book = bookOf(reader.classDef.id);
    if (!this.papers.has(this.book)) this.papers.set(this.book, new ScrollPaper(YARD.seed, this.book));
    this.page = this.chapter.pages[page] ?? this.chapter.pages[0];
    this.reader = { classDef: reader.classDef, path: [...reader.path], minorRank: reader.minorRank, level: reader.level };
    this.build();
  }

  build() {
    const { clock } = this.game;
    const { classDef, path, minorRank, level } = this.reader;
    const { attack, ultimate, cooldown } = this.chapter.yard;
    this.room.build(YARD.room, clock);
    this.room.setAttack(attack);
    this.room.dummy.leastHp = YARD.leastHp;
    this.player = new classDef.entity(classDef, this.room.spawn.x, this.room.spawn.y);
    Object.assign(this.player, { level, levelCap: level });
    this.player.setPath(path, minorRank);
    this.player.hp = this.player.maxHp;
    this.book.notes.readyYard(this.player, this.chapter.yard);
    if (cooldown && this.player.pathSkill) this.player.pathSkill.settings = { ...this.player.pathSkill.settings, cooldown };
    if (ultimate && this.player.ultimate) {
      this.player.ultimate.settings = { ...this.player.ultimate.settings, cooldown: YARD.ultimateCooldown };
      this.player.ultimate.resume({ charge: 1, readyAt: -Infinity });
    }
    this.enemies = this.room.enemies;
    this.lastHp = this.player.hp;
    this.marks = [];
    this.kind = TimingBar.kindOf(this.room.nextAttackType(), this.chapter.id);
    this.emptySince = null;
    this.drops.clear();
    this.resetCombat();
  }

  pause() {
    UiSounds.emit('uiBack');
    this.game.closeYard();
  }

  handleHudInput(input) {
    this.pointerOverUi = this.options.isHovering(input.mouse);
    this.game.setPointer(this.pointerOverUi);
    const clicked = this.pointerOverUi && input.wasPressed('Mouse0');
    const option = this.options.handleInput(input);
    if (option === 'reset') this.build();
    if (option === 'simple') this.progress.setSimpleMode(!this.simple);
    if (clicked) input.suppressHeld();
  }

  updateArea(dt, clock) {
    const { input } = this.game;
    this.room.update(dt, clock, this, this.options, input);
    this.notePress(input);
    this.book.notes.keepYard(this, this.chapter.yard, clock);
    if (this.chapter.yard.ultimate && this.player.ultimate) this.player.ultimate.charge = 1;
    if (!this.chapter.yard.hp) this.updatePracticeHp(clock);
  }

  notePress(input) {
    const { dummy } = this.room;
    if (dummy?.state !== 'windup') return;
    this.kind = TimingBar.kindOf(dummy.attackType, this.chapter.id);
    const key = this.kind && YARD.keys[this.kind];
    if (key && input.wasPressed(key)) this.marks = [...this.marks.slice(1 - YARD.marks), { seconds: dummy.cueRemaining(), color: this.book.colors.mark }];
  }

  renderOverlay(ctx) {
    if (!this.chapter) return;
    if (this.options.timing) this.renderTimingOverlay(ctx);
    this.options.render(ctx, this.game.input.mouse, this.simple);
    this.renderSheet(ctx);
  }

  renderSheet(ctx) {
    const { width, y, padding, title, text, bar, note } = YARD.sheet;
    const { simple, player } = this;
    const family = CONFIG.characterScreen.font;
    const x = (CONFIG.canvas.width - width) / 2;
    const size = simple ? text.simple : text.standard;
    ctx.save();
    const block = TextFit.fitBlock(ctx, ScrollText.pick(this.page.text, player, simple), width - padding * 2, text.room, size, { family, lineGap: text.line });
    const barTop = padding + title.size + title.gap + block.lines.length * block.lineHeight + 14;
    const height = Math.round(barTop + (this.kind ? bar.height + bar.room : 0) + padding * 0.4);
    this.papers.get(this.book).render(ctx, x, y, width, height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = this.book.colors.ink;
    TextFit.fillLine(ctx, ScrollText.title(this.chapter, simple), CONFIG.canvas.width / 2, y + padding - 4, width - 200, title.size, { bold: true, family });
    ctx.textAlign = 'right';
    ctx.fillStyle = this.book.colors.soft;
    ctx.font = TextFit.font(note, { family });
    ctx.fillText(TutorialText.pick(this.book.text.leave ?? YARD_TEXT.leave, simple), x + width - padding, y + padding);
    ctx.textAlign = 'center';
    ctx.fillStyle = this.book.colors.ink;
    ctx.font = TextFit.font(block.size, { family });
    block.lines.forEach((line, index) => ctx.fillText(line, CONFIG.canvas.width / 2, y + padding + title.size + title.gap + index * block.lineHeight));
    if (this.kind) this.renderTiming(ctx, { x: x + padding + 6, y: y + barTop, width: width - padding * 2 - 46, height: bar.height });
    ctx.restore();
  }

  renderTiming(ctx, box) {
    const { dummy } = this.room;
    const windup = dummy?.state === 'windup' ? dummy.cueRemaining() : null;
    const marks = this.marks.map((mark, index, all) => ({ ...mark, opacity: 1 - (all.length - 1 - index) * YARD.markFade }));
    TimingBar.renderHit(ctx, box, { kind: this.kind, left: windup, marks, simple: this.simple, slip: ScrollText.slipTime(this.player), book: this.book });
    const last = this.marks.at(-1);
    if (!last) return;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = this.book.colors.soft;
    ctx.font = TextFit.font(YARD.sheet.note, { family: CONFIG.characterScreen.font });
    ctx.fillText(TutorialText.pick(YARD_TEXT.pressed, this.simple, { seconds: last.seconds.toFixed(2) }), box.x, box.y + box.height + 21);
  }
}
