const bad = (value) => typeof value !== 'number' || !Number.isFinite(value);

export const inspect = (game) => {
  const state = game.currentState;
  const { player } = state;
  if (bad(game.clock)) return 'clock is not a number';
  if (!player || !state.map || !state.enemies) return null;
  if (bad(player.x) || bad(player.y)) return `player place is ${player.x},${player.y}`;
  if (bad(player.hp) || player.hp < 0 || player.hp > player.maxHp + 0.01) return `player hp ${player.hp} of ${player.maxHp}`;
  if (player.current && !(player.current.share >= 0 && player.current.share <= 1)) return `bar ${player.current.share}`;
  if (player.dashCharges < 0 || player.dashCharges > 2 || bad(player.dashCharges)) return `dash charges ${player.dashCharges}`;
  if (player.ultimate && (bad(player.ultimate.charge) || player.ultimate.charge < 0 || player.ultimate.charge > 1.0001)) return `ultimate charge ${player.ultimate.charge}`;
  const { width, height } = state.map;
  if (player.x < 0 || player.y < 0 || player.x > width || player.y > height) return 'player outside the map';
  for (const [id, count] of Object.entries(player.inventory.stacks)) if (!Number.isInteger(count) || count < 1) return `inventory ${id} ${count}`;
  for (const enemy of state.enemies) {
    if (bad(enemy.x) || bad(enemy.y)) return `${enemy.tierId} place is ${enemy.x},${enemy.y} in ${enemy.state}`;
    if (bad(enemy.hp) || enemy.hp > enemy.maxHp + 0.01) return `${enemy.tierId} hp ${enemy.hp} of ${enemy.maxHp}`;
    if (enemy.isBody && enemy.parts.length === 0) continue;
    if (enemy.x < 0 || enemy.y < 0 || enemy.x > width || enemy.y > height) return `${enemy.tierId} outside the map`;
  }
  for (const shot of state.projectiles) if (bad(shot.x) || bad(shot.y)) return `projectile place ${shot.constructor.name}`;
  for (const drop of state.drops.drops) if (bad(drop.x) || bad(drop.y)) return `drop place ${drop.item?.id}`;
  if (state.projectiles.length > 400) return `${state.projectiles.length} projectiles`;
  if (state.enemies.length > 400) return `${state.enemies.length} enemies`;
  const shown = ['worldEffects', 'screenEffects', 'gameEffects', 'gusts'].reduce((sum, key) => sum + state.effects[key].length, 0);
  if (shown > 1500) return `${shown} effects`;
  return null;
};

export class WallWatch {
  constructor() {
    this.inside = new Map();
  }

  check(game) {
    const state = game.currentState;
    if (!state.player || !state.map || !state.enemies || state.paused || state.cinematic || state.dying) return null;
    for (const body of [state.player, ...state.enemies]) {
      if (body.intangible || body.captor) continue;
      const stuck = state.map.blocksCircle({ x: body.x, y: body.y, radius: body.radius - 3 });
      const count = stuck ? (this.inside.get(body) ?? 0) + 1 : 0;
      this.inside.set(body, count);
      if (count > 90) return `${body.tierId ?? 'player'} stays inside a wall (${body.state ?? ''}) in ${game.currentStateName}`;
    }
    return null;
  }
}
