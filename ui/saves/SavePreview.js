import { getClass } from '../../data/classes.js';
import { SaveSystem } from '../../systems/SaveSystem.js';
import { TitleEffect } from '../../systems/TitleEffect.js';
import { Run } from '../../world/Run.js';

export class SavePreview {
  constructor(slot, data, tutorialProgress, now) {
    this.slot = slot;
    this.data = data;
    this.now = now;
    this.run = Run.restore(data, slot);
    const classDef = getClass(data.classId);
    const player = new classDef.entity(classDef, 0, 0);
    player.levelCap = this.run.settings.levelCap;
    player.difficulty = data.difficulty;
    SaveSystem.applyToPlayer(data, player);
    player.title = new TitleEffect(player, this.run.titles);
    player.title.refresh();
    this.run.player = player;
    this.player = player;
    this.state = { game: { run: this.run, clock: 0, tutorialProgress } };
  }

  context(mouse) {
    return { player: this.player, state: this.state, mouse, save: this, readOnly: true };
  }
}
