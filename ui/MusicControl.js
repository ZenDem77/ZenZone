import { CONFIG } from '../data/config.js';
import { UiSounds } from './UiSounds.js';
import { VolumeControl } from './VolumeControl.js';

export class MusicControl extends VolumeControl {
  constructor(rightX, y) {
    super(rightX, y, { step: CONFIG.audio.musicStep, ...CONFIG.menus.volume.music });
  }

  handleInput(input, audio) {
    const changed = this.handleClick(input, audio.music);
    if (changed) UiSounds.emit('uiTick');
    return changed;
  }

  render(ctx, audio) {
    super.render(ctx, audio.music);
  }
}
