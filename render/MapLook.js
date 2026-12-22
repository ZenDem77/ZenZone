import { CONFIG } from '../data/config.js';
import { LOOKS } from '../data/looks.js';

export class MapLook {
  static create(name) {
    const base = CONFIG.mapVisuals;
    const look = LOOKS[name] ?? {};
    const { particles } = base;
    return {
      ...base,
      id: name,
      palette: { ...base.palette, ...look.palette },
      flowers: { ...base.flowers, ...look.flowers },
      clouds: { ...base.clouds, ...look.clouds },
      particles: { ...particles, seeds: { ...particles.seeds, ...look.seeds }, leaves: { ...particles.leaves, ...look.leaves } },
      water: {
        ...CONFIG.water,
        colors: { ...CONFIG.water.colors, ...look.water },
        lilyPads: { ...CONFIG.water.lilyPads, ...look.lilyPads, flower: { ...CONFIG.water.lilyPads.flower, ...look.lilyPads?.flower } },
        reeds: { ...CONFIG.water.reeds, ...look.reeds },
      },
      trees: look.trees ?? null,
      map: { ...CONFIG.worldMap.paint, ...look.map },
    };
  }
}
