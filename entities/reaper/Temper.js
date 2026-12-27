import { TEMPER } from '../../data/reaper/temper.js';
import { SpokenLine } from '../../cinematics/SpokenLine.js';
import { Comfort } from '../../systems/Comfort.js';

export class Temper {
  constructor(player) {
    this.player = player;
    this.last = null;
    this.reset();
  }

  reset() {
    this.streak = 0;
    this.drops = 0;
    this.sour = false;
    this.lastAt = -Infinity;
    this.saidAt = -Infinity;
    this.speech = null;
  }

  get stage() {
    return Math.min(TEMPER.stages, this.streak);
  }

  get face() {
    return this.sour ? -1 : this.stage;
  }

  get shaking() {
    return this.sour ? 0 : TEMPER.shaking[this.stage];
  }

  onFinish(clock, world) {
    const pleased = this.sour;
    this.streak++;
    this.drops = 0;
    this.sour = false;
    this.lastAt = clock;
    if (pleased) this.say('pleased', clock, world);
  }

  onDrop(clock, world) {
    const fell = this.streak > 0;
    this.streak = 0;
    this.drops++;
    this.sour = true;
    this.lastAt = clock;
    if (fell || this.drops >= TEMPER.patience) this.say('dropped', clock, world);
  }

  onHurt(clock, world) {
    this.streak = 0;
    this.sour = true;
    this.lastAt = clock;
    this.say('hurt', clock, world);
  }

  say(mood, clock, world) {
    if (clock - this.saidAt < TEMPER.every || world.someoneSpeaks) return;
    const choices = TEMPER.lines[mood].filter((line) => line !== this.last || TEMPER.lines[mood].length === 1);
    const line = choices[Math.floor(Math.random() * choices.length)];
    this.last = line;
    this.saidAt = clock;
    this.drops = 0;
    const text = Comfort.strongLanguage ? line.text : line.mild ?? line.text;
    this.speech = new SpokenLine([{ text }], { simple: world.game?.tutorialProgress?.simpleMode ?? false, onWord: () => world.sound(TEMPER.word) });
  }

  update(clock) {
    if (this.streak > 0 && clock - this.lastAt > TEMPER.calm) this.streak = 0;
    if (this.sour && clock - this.lastAt > TEMPER.forgets) this.sour = false;
  }

  updateRealtime(realDt) {
    this.speech?.update(realDt);
    if (this.speech?.finished) this.speech = null;
  }

  render(ctx) {
    const { x, y, radius } = this.player;
    this.speech?.render(ctx, x, y - radius - TEMPER.lift, TEMPER.size);
  }
}
