import { PATH_HINTS } from '../data/pathHints.js';

const FOUND = {
  snow: ({ companion }) => companion.found,
  matt: ({ keepsakes }) => keepsakes.includes('matt'),
};

export class PathHint {
  static for(run) {
    const hint = PATH_HINTS[run.difficulty];
    return hint && !FOUND[hint.needs](run) ? hint : null;
  }

  static waitsForGate(run) {
    return PathHint.for(run)?.needs === 'matt' && run.gates.open.length === 0;
  }
}
