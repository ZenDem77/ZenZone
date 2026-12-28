import { PathHint } from './PathHint.js';

export class WorldTrip {
  static waits(run) {
    return run.difficulty < run.maxDifficulty;
  }

  static begin(game, player, crystalGained = false) {
    const hint = PathHint.for(game.run);
    if (!hint) {
      game.changeState('Crossing', { player, crystalGained });
      return;
    }
    game.changeState('Map', { resume: true, player });
    game.currentState.hintAtDoor(hint);
  }
}
