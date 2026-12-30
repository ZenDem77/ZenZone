import { DOMAIN_ROWS } from '../../data/dagger/domain.js';

const LONGEST = Math.max(...DOMAIN_ROWS.map(({ keys }) => keys.length));

export class DomainRow {
  constructor() {
    this.reset();
  }

  reset(finished = 0) {
    this.marks = '';
    this.finished = finished;
  }

  static begun(keys) {
    return DOMAIN_ROWS.some((row) => row.keys.startsWith(keys));
  }

  next() {
    return ['L', 'E'].filter((key) => DomainRow.begun(`${this.marks}${key}`));
  }

  press(key) {
    const typed = `${this.marks}${key}`;
    const row = DOMAIN_ROWS.find(({ keys }) => keys === typed) ?? null;
    if (row) {
      this.reset(this.finished + 1);
      return { row, index: LONGEST - 1 };
    }
    let from = 0;
    while (!DomainRow.begun(typed.slice(from))) from++;
    this.marks = typed.slice(from);
    return { row: null, index: this.marks.length - 1 };
  }
}
