import { CONFIG } from '../data/config.js';
import { RESIDENT_RULES, SETTLEMENT_TEXT, TALK_CARD } from '../data/settlements.js';
import { GuideEasing } from '../guide/GuideEasing.js';
import { ParchmentRenderer } from '../guide/ParchmentRenderer.js';
import { ResidentRenderer } from '../render/ResidentRenderer.js';
import { TutorialText } from '../tutorial/TutorialText.js';
import { QUEST_TEXT } from '../data/questText.js';
import { Button } from './Button.js';
import { Enlarged } from './Enlarged.js';
import { TextFit } from './TextFit.js';
import { UiSounds } from './UiSounds.js';

export class TalkCard {
  constructor() {
    this.parchment = new ParchmentRenderer(TALK_CARD.seed);
    this.resident = null;
    this.last = { resident: null, accepted: false };
  }

  get active() {
    return this.resident !== null;
  }

  get big() {
    return Enlarged.of('talk', { y: CONFIG.canvas.height });
  }

  get book() {
    return CONFIG.characterScreen;
  }

  get text() {
    return this.pick(this.pages[this.page]);
  }

  get inked() {
    return Math.floor(this.pageAge * TALK_CARD.inkRate);
  }

  pick(entry) {
    return TutorialText.pick(entry, this.simple, { ...TutorialText.values(), ...this.values });
  }

  get choosing() {
    return this.note !== null && this.page === this.pages.length - 1 && this.inked >= this.text.length;
  }

  buttons() {
    const { width, bottom, padding, choice } = TALK_CARD;
    const right = (CONFIG.canvas.width + width) / 2 - padding;
    const y = CONFIG.canvas.height - bottom - choice.bottom - choice.height;
    const make = (entry, column, sound) => new Button({ x: right - (column + 1) * choice.width - column * choice.gap, y, width: choice.width, height: choice.height, label: this.pick(entry), fontSize: choice.fontSize, style: this.book.button.style, font: this.book.font, sound });
    return { accept: make(QUEST_TEXT.accept, 0, null), decline: make(QUEST_TEXT.decline, 1, 'uiBack') };
  }

  isHovering(mouse) {
    return this.choosing && Object.values(this.buttons()).some((button) => button.contains(this.big.toPage(mouse)));
  }

  choose(input) {
    const { accept, decline } = this.buttons();
    const accepted = Boolean(input.wasPressed(RESIDENT_RULES.key) || input.wasPressed(CONFIG.guide.continueKey) || accept.isClicked(input));
    if (accepted || decline.isClicked(input)) this.close(accepted);
  }

  open(resident, pages, simple, { values = {}, note = null } = {}) {
    this.values = values;
    this.note = note;
    this.resident = resident;
    this.pages = pages;
    this.simple = simple;
    this.page = 0;
    this.age = 0;
    this.pageAge = 0;
  }

  close(accepted = false) {
    this.last = { resident: this.resident, accepted };
    this.resident = null;
  }

  update(realDt, screenInput) {
    const input = this.big.input(screenInput);
    this.age += realDt;
    this.pageAge += realDt;
    if (input.wasPressed('Escape')) {
      this.close();
      return;
    }
    if (this.choosing) {
      this.choose(input);
      return;
    }
    if (![RESIDENT_RULES.key, CONFIG.guide.continueKey, 'Mouse0'].some((key) => input.wasPressed(key))) return;
    if (this.inked < this.text.length) {
      this.pageAge = this.text.length / TALK_CARD.inkRate + CONFIG.loop.timeEpsilon;
      return;
    }
    UiSounds.emit('uiTick');
    this.page += 1;
    this.pageAge = 0;
    if (this.page >= this.pages.length) this.close();
  }

  render(ctx, mouse) {
    if (this.active) this.big.render(ctx, mouse, (point) => this.renderCard(ctx, point));
  }

  renderCard(ctx, mouse) {
    const { width, height, bottom, open, rise, padding, textLeft, textTop, nameSize, roleSize, roleGap, textSize, textHeight, footer, portrait } = TALK_CARD;
    const { spec } = this.resident;
    const { font, text } = this.book;
    const eased = GuideEasing.out(GuideEasing.clamp(this.age / open));
    const inner = width - textLeft - padding;
    ctx.save();
    ctx.globalAlpha = eased;
    ctx.translate((CONFIG.canvas.width - width) / 2, CONFIG.canvas.height - bottom - height + rise * (1 - eased));
    this.parchment.render(ctx, 0, 0, width, height);
    const talking = this.inked < this.text.length;
    ctx.save();
    ctx.translate(portrait.x, portrait.y);
    ctx.scale(portrait.scale, portrait.scale);
    ResidentRenderer.figure(ctx, { ...spec, tool: 'none' }, RESIDENT_RULES.radius, { face: spec.activity === 'laugh' || spec.activity === 'dance' ? 'happy' : 'talk', time: this.age, speaking: talking, gaze: { x: 2, y: 0 }, side: 1 });
    ctx.restore();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = text.color;
    ctx.font = `bold ${nameSize}px ${font}`;
    ctx.fillText(spec.name, textLeft, padding + nameSize * 0.8);
    const nameWidth = ctx.measureText(spec.name).width;
    ctx.fillStyle = text.muted;
    ctx.font = `italic ${roleSize}px ${font}`;
    ctx.fillText(this.pick(spec.role), textLeft + nameWidth + roleGap, padding + nameSize * 0.8);
    ctx.textBaseline = 'top';
    ctx.fillStyle = text.color;
    const block = TextFit.fitBlock(ctx, this.text, inner, textHeight, this.simple ? textSize.simple : textSize.standard, { family: font });
    ctx.font = TextFit.font(block.size, { family: font });
    let budget = this.inked;
    block.lines.forEach((line, index) => {
      if (budget > 0) ctx.fillText(line.slice(0, budget), textLeft, textTop + index * block.lineHeight);
      budget -= line.length + 1;
    });
    if (this.choosing) {
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = text.accent;
      TextFit.fillLine(ctx, this.note, textLeft, height - TALK_CARD.choice.noteBottom, inner - TALK_CARD.choice.width * 2 - TALK_CARD.choice.gap * 2, TALK_CARD.choice.noteSize, { bold: true, family: font });
    } else if (!talking) {
      ctx.textAlign = 'right';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = text.muted;
      ctx.font = `italic ${footer}px ${font}`;
      ctx.fillText(this.pick(this.page < this.pages.length - 1 ? SETTLEMENT_TEXT.next : SETTLEMENT_TEXT.bye), width - padding, height - padding * 0.8);
    }
    ctx.restore();
    if (this.choosing) Object.values(this.buttons()).forEach((button) => button.render(ctx, mouse));
  }
}
