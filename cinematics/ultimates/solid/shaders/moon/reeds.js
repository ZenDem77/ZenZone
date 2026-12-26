import { GRASS_VERTEX } from '../field.js';

export const REEDS_VERTEX = GRASS_VERTEX
  .replace('uniform vec4 uGust, uWave;', 'uniform vec4 uGust, uWave, uFlood;')
  .replace('float tall = iPlace.w * uTall * green,', 'float tall = iPlace.w * uTall * green * (1. - uFlood.x * smoothstep(0., 2.2, uFlood.y - length(root))),');
