import { PATCH_NOTES } from '../data/patchNotes.js';
import { SaveSystem } from './SaveSystem.js';

export class PatchNews {
  static get latest() {
    return PATCH_NOTES[0].version;
  }

  static get fresh() {
    return SaveSystem.loadNotesRead() !== PatchNews.latest;
  }

  static read() {
    SaveSystem.saveNotesRead(PatchNews.latest);
  }
}
