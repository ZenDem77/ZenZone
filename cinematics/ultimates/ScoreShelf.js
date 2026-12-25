import { Score } from '../worldEnd/sound/Score.js';

const PART = 'scene';

export class ScoreShelf {
  constructor() {
    this.scores = new Map();
    this.work = new Map();
  }

  static get part() {
    return PART;
  }

  prepare(sheet) {
    if (!sheet || !Score.canRecord) return null;
    if (!this.work.has(sheet)) this.work.set(sheet, this.record(sheet));
    return this.work.get(sheet);
  }

  async record(sheet) {
    const { settings, files, scene } = sheet;
    try {
      this.scores.set(sheet, await Score.record({ [PART]: { [PART]: scene } }, ScoreShelf.breathe, { settings, files }));
    } catch {
      this.work.delete(sheet);
    }
  }

  player(sheet, audio) {
    return this.scores.get(sheet)?.player(PART, audio) ?? null;
  }

  static breathe() {
    return new Promise((done) => setTimeout(done, 0));
  }
}
