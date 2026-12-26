import { AREAS } from '../../data/areas.js';
import { FLAT } from '../../data/worldEnd/flat.js';
import { FLOOR } from '../../data/worldEnd/floor.js';
import { PictureShelf } from '../../render/PictureShelf.js';
import { WorldMaps } from './WorldMaps.js';

export class WorldGrounds {
  constructor() {
    this.shelf = new PictureShelf();
  }

  take(name, map = null) {
    return this.shelf.take(name, () => WorldMaps.paintGround(map ?? WorldMaps.layOut(AREAS[FLAT.worlds[name].area]), FLOOR.grounds[name]));
  }
}
