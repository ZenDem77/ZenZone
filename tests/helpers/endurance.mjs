import test from 'node:test';
import assert from 'node:assert/strict';
import { bossRoom } from './bossRoom.mjs';

export const endurance = (id) => test(`${id} fights on for minutes in every rank without getting stuck or repeating a combo`, () => {
  for (const rank of ['C', 'S']) {
    const { boss, game, player, state } = bossRoom(id, { rank });
    if (rank === 'S') boss.hp = boss.maxHp * 0.4;
    let idle = 0;
    let last = null;
    let previous = null;
    for (let i = 0; i < 60 * 80; i++) {
      player.hp = player.maxHp;
      if (i % 240 === 0) Object.assign(player, { x: 200 + ((i * 7) % 1040), y: 250 + ((i * 3) % 500) });
      game.update();
      idle = boss.state === 'chasing' ? idle + 1 : 0;
      assert.ok(idle < 60 * 5, `${id} ${rank} stands idle`);
      assert.equal(state.map.blocksEntity({ x: boss.x, y: boss.y, radius: boss.radius - 1 }), false, `${id} ${rank} is inside a wall`);
      const { combo } = boss.brain;
      if (combo && combo !== last && boss.kit.combos.includes(combo)) {
        assert.notEqual(combo, previous);
        previous = combo;
      }
      last = combo;
      state.render(game.ctx);
    }
    assert.ok(player.alive);
  }
});
