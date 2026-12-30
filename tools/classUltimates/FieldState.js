import { MapState } from '../../states/MapState.js';

export class FieldState extends MapState {
  constructor(game) {
    super(game);
    this.showsGuide = false;
    this.autosaves = false;
    this.speed = 1;
    this.onLand = null;
  }

  arrange(path, foes) {
    const { player, game } = this;
    this.enemies = [];
    this.camps = null;
    this.spawner.update = () => {};
    this.grantTitles = () => {};
    player.levelCap = 100;
    player.level = 80;
    player.setPath(path);
    player.hp = player.maxHp;
    this.enemies = foes.map(({ type, x, y }) => {
      const enemy = this.spawner.createEnemy(type, { x: player.x + x, y: player.y + y });
      return Object.assign(enemy, { maxHp: 1e9, hp: 1e9, dormantUntil: Infinity, level: 80 });
    });
    this.camera.follow(player, this.map);
    Object.assign(game.input.mouse, this.camera.worldToScreen({ x: player.x + 230, y: player.y }));
  }

  follow() {
    const { player, game } = this;
    const { ultimate, lock } = player;
    ultimate.land(game.clock - ultimate.last.settings.notBefore, this);
    [lock.target] = this.enemies;
    player.current.set(1);
  }

  cast() {
    const { player, game } = this;
    const { x, y } = game.input.mouse;
    player.aimPoint = this.camera.screenToWorld({ x, y });
    player.aimAngle = Math.atan2(player.aimPoint.y - player.y, player.aimPoint.x - player.x);
    player.ultimate.resume({ charge: 1, readyAt: -Infinity });
    player.ultimate.use(game.clock, this);
  }

  pause() {}

  updateCinematic(realDt) {
    super.updateCinematic(this.ultimateScene ? realDt * this.speed : realDt);
  }

  endUltimate() {
    super.endUltimate();
    this.onLand?.();
  }
}
