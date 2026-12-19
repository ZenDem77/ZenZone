import { CombatState } from './CombatState.js';
import { CONFIG } from '../data/config.js';
import { MapWorld } from '../world/MapWorld.js';
import { Minimap } from '../ui/Minimap.js';

export class MapState extends CombatState {
  constructor(game) {
    super(game, CONFIG.map);
    this.minimap = new Minimap(CONFIG.canvas.width);
  }

  createWorld() {
    return new MapWorld(this.game.time, CombatState.newSeed());
  }

  get entrance() {
    return this.world.entrance;
  }

  enter(params) {
    const { settings, difficulty } = this.game.run;
    this.world.setDifficulty(settings, difficulty);
    this.useSession(params);
    this.applyRemote();
    this.resetCombat();
    if (!this.session.updateNotice) return;
    this.notice.show(CONFIG.save.updateNotice.text);
    this.session.acknowledgeNotice();
  }

  renderHud(ctx) {
    this.minimap.render(ctx, {
      player: this.player,
      enemies: this.enemies,
      map: this.map,
      entrance: this.entrance,
      camera: this.camera,
    });
  }

  renderArea(ctx, clock) {
    this.views.render(ctx, this.entrance, clock);
  }
}
