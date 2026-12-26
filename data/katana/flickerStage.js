import { FlickerPlay } from '../../cinematics/flicker/FlickerPlay.js';
import { FlickerRehearsal } from '../../cinematics/flicker/FlickerRehearsal.js';
import { FlickerScene } from '../../cinematics/flicker/FlickerScene.js';
import { KATANA_FINAL } from './final.js';
import { FLICKER_SCENE } from './flicker.js';
import { flickerScript } from './flickerSolid.js';

const { colors, art, radius } = KATANA_FINAL.ultimate;
const beats = FlickerScene.beats(FLICKER_SCENE.full);

export const FLICKER_STAGE = {
  colors,
  art,
  radius,
  solid: {
    play: FlickerPlay,
    script: { ...flickerScript(beats), rehearsal: { times: [(beats.slow + beats.cut) / 2, beats.last], inks: [] } },
    trial: FlickerRehearsal.trial,
  },
};
