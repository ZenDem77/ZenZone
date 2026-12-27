import { CONFIG } from '../../data/config.js';
import { COMBO_SIGN } from '../../data/reaper/signs.js';
import { BloodSign } from '../../scroll/BloodSign.js';

const { place: PLACE, mark: MARK, name: NAME, colors: COLORS } = COMBO_SIGN;

export class ComboSign {
  constructor() {
    this.reset();
  }

  reset() {
    this.time = 0;
    this.marks = [];
    this.ending = null;
    this.word = null;
    this.choice = PLACE.offsets[0];
    this.offset = this.choice;
  }

  step(steps) {
    if (this.ending) this.marks = [];
    this.ending = null;
    this.marks = steps.map((kind, index) => (this.marks[index]?.kind === kind && !this.marks[index].broken ? this.marks[index] : { kind, at: this.time }));
  }

  say(text, { count = 0, big = false, gray = false, spot = null } = {}) {
    this.word = { text, count, big, gray, spot, at: this.time };
  }

  finish(text, count) {
    this.fade();
    this.say(text, { count });
  }

  drop() {
    if (this.marks.length > 0) this.ending = { at: this.time, broken: true };
    this.say(COMBO_SIGN.names.dropped, { gray: true });
  }

  slip(steps) {
    if (this.ending) return;
    this.marks.forEach((mark, index) => { if (index >= steps.length) mark.broken ??= this.time; });
  }

  fade() {
    if (this.marks.length > 0 && !this.ending) this.ending = { at: this.time, broken: false };
  }

  get wordAge() {
    return this.word ? this.time - this.word.at : Infinity;
  }

  update(realDt, player, enemies) {
    this.time += realDt;
    if (this.ending && this.time - this.ending.at > (this.ending.broken ? MARK.broken : MARK.rest)) {
      this.marks = [];
      this.ending = null;
    }
    this.marks = this.marks.filter(({ broken }) => broken === undefined || this.time - broken <= MARK.broken);
    if (this.wordAge > NAME.enter + NAME.hold + NAME.leave) this.word = null;
    const { offsets, follow } = PLACE;
    if (!ComboSign.isClear(player, this.choice, enemies)) this.choice = offsets.find((offset) => ComboSign.isClear(player, offset, enemies)) ?? offsets[0];
    this.offset += (this.choice - this.offset) * (1 - Math.exp(-follow * realDt));
  }

  static isClear({ x, y }, offset, enemies) {
    const { half, tall, over, under } = PLACE;
    return !enemies.some((enemy) => enemy.alive && Math.abs(enemy.x - x) < half + enemy.radius && y + offset + tall > enemy.y - enemy.radius - over && y + offset - tall < enemy.y + enemy.radius + under);
  }

  render(ctx, { x, y }) {
    if (this.marks.length === 0 && !this.word) return;
    ctx.save();
    ctx.translate(x, y + this.offset);
    if (this.marks.length > 0) this.renderMarks(ctx);
    if (this.word && !this.word.spot) this.renderWord(ctx, this.word);
    ctx.restore();
    if (!this.word?.spot) return;
    ctx.save();
    ctx.translate(this.word.spot.x, this.word.spot.y - PLACE.lift);
    this.renderWord(ctx, this.word);
    ctx.restore();
  }

  renderMarks(ctx) {
    const { ending } = this;
    const lift = this.word ? (this.offset < 0 ? -28 : 28) : 0;
    this.marks.forEach(({ kind, at, broken: slipped }, index) => {
      const broken = ending?.broken || slipped !== undefined;
      const gone = this.time - (slipped ?? ending?.at ?? this.time);
      const left = Math.max(0, 1 - gone / (broken ? MARK.broken : MARK.rest));
      const popped = Math.min(1, (this.time - at) / MARK.pop);
      const size = MARK.size * (1 + MARK.grow * (1 - popped));
      ctx.save();
      ctx.globalAlpha = left;
      ctx.translate((index - (this.marks.length - 1) / 2) * MARK.gap, lift);
      if (!broken) ComboSign.mark(ctx, kind, size);
      else for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * gone * 26, gone * gone * MARK.fall);
        ctx.rotate(side * gone * 3.4);
        ctx.beginPath();
        ctx.moveTo(0, -size * 1.6);
        for (const [far, down] of [[0.3, -0.6], [-0.25, 0], [0.25, 0.7], [0, 1.6]]) ctx.lineTo(size * far, size * down);
        ctx.lineTo(side * size * 2, size * 1.6);
        ctx.lineTo(side * size * 2, -size * 1.6);
        ctx.closePath();
        ctx.clip();
        ComboSign.mark(ctx, kind, size);
        ctx.restore();
      }
      ctx.restore();
    });
  }

  static mark(ctx, kind, size) {
    if (kind === 'cut') {
      BloodSign.drop(ctx, size, 1);
      return;
    }
    if (kind === 'counter') {
      ctx.beginPath();
      for (const [x, y] of [[0, -0.95], [0.7, 0], [0, 0.95], [-0.7, 0]]) ctx.lineTo(size * x, size * y);
      ctx.closePath();
      ctx.lineJoin = 'round';
      ctx.lineWidth = 3.6;
      ctx.strokeStyle = COLORS.dark;
      ctx.fillStyle = COLORS.bone;
      ctx.stroke();
      ctx.fill();
      return;
    }
    ctx.lineCap = 'round';
    for (const [color, width] of [[COLORS.dark, 7], [COLORS.bone, 3.4]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(-size * 0.5, size * 0.75);
      ctx.quadraticCurveTo(size * 0.35, size * 0.2, size * 0.5, -size * 0.8);
      ctx.stroke();
    }
  }

  renderWord(ctx, { text, count, big, gray }) {
    const age = this.wordAge;
    const entered = Math.min(1, age / NAME.enter);
    const left = 1 - Math.max(0, age - NAME.enter - NAME.hold) / NAME.leave;
    const size = gray ? NAME.drop : big ? NAME.big : NAME.size + NAME.count * Math.min(NAME.most, Math.max(0, count - 1));
    const slide = gray ? 0 : NAME.slide * (1 - entered) ** 2;
    const shown = count > 1 ? `${text} ×${count}` : text;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(entered, left));
    ctx.translate(-slide, gray ? 5 * entered : 0);
    ctx.font = `bold ${gray ? '' : 'italic '}${size}px ${CONFIG.theme.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    if (!gray) ComboSign.slash(ctx, size, ctx.measureText(shown).width, Math.min(1, age / (NAME.enter * 2)));
    ctx.strokeStyle = gray ? COLORS.dark : COLORS.edge;
    ctx.lineWidth = NAME.line + (big ? 2 : 0);
    ctx.strokeText(shown, 0, 0);
    ctx.fillStyle = gray ? COLORS.gray : COLORS.bone;
    ctx.fillText(shown, 0, 0);
    ctx.restore();
  }

  static slash(ctx, size, width, share) {
    const reach = width * NAME.cut + 14;
    const tip = -reach + reach * 2 * share;
    ctx.beginPath();
    ctx.moveTo(-reach, size * 0.55);
    ctx.quadraticCurveTo((tip - reach) / 2, size * 0.18, tip, -size * 0.12);
    ctx.quadraticCurveTo((tip - reach) / 2, size * 0.62, -reach, size * 0.55);
    ctx.closePath();
    ctx.fillStyle = COLORS.blood;
    ctx.strokeStyle = COLORS.edge;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fill();
  }
}
