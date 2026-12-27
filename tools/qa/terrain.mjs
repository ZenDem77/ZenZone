import { newRun } from '../../tests/helpers/headless.mjs';
import { CONFIG } from '../../data/config.js';

const CELL = 8;
const problems = [];
for (const difficulty of [1, 2, 3]) {
  const game = newRun('melee', difficulty);
  const { player } = game.run;
  game.run.difficulty = difficulty;
  game.changeState('Map', { resume: true, rescale: true, player });
  const state = game.currentState;
  const { map } = state;
  const { radius } = CONFIG.player;
  const cols = Math.floor(map.width / CELL);
  const rows = Math.floor(map.height / CELL);
  const open = new Uint8Array(cols * rows);
  for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) open[row * cols + col] = map.blocksEntity({ x: (col + 0.5) * CELL, y: (row + 0.5) * CELL, radius }) ? 0 : 1;
  const label = new Int32Array(cols * rows);
  const areas = [];
  for (let start = 0; start < open.length; start++) {
    if (!open[start] || label[start]) continue;
    const id = areas.length + 1;
    const queue = [start];
    label[start] = id;
    let size = 0;
    while (queue.length) {
      const at = queue.pop();
      size++;
      const col = at % cols;
      for (const next of [col > 0 ? at - 1 : -1, col < cols - 1 ? at + 1 : -1, at - cols, at + cols]) {
        if (next < 0 || next >= open.length || !open[next] || label[next]) continue;
        label[next] = id;
        queue.push(next);
      }
    }
    areas.push({ id, size, x: Math.round((start % cols) * CELL), y: Math.round(Math.floor(start / cols) * CELL) });
  }
  const labelNear = ({ x, y }, reach = 40) => {
    for (let far = 0; far <= reach; far += CELL) for (let angle = 0; angle < 16; angle++) {
      const col = Math.floor((x + Math.cos(angle * 0.3927) * far) / CELL);
      const row = Math.floor((y + Math.sin(angle * 0.3927) * far) / CELL);
      const found = label[row * cols + col];
      if (found) return found;
    }
    return 0;
  };
  const main = labelNear(map.center, 200);
  const pockets = areas.filter(({ id, size }) => id !== main && size * CELL * CELL > 200);
  console.log(`difficulty ${difficulty}: ${map.width}x${map.height}, ${map.obstacles.length} obstacles, ${pockets.length} closed pockets ${JSON.stringify(pockets.slice(0, 12))}`);
  const { landscape } = map;
  const places = [
    ['entrance', state.entrance], ['entrance exit', state.entrance.exitPoint], ['center', map.center],
    ...(landscape?.waypoints ?? []).map((spot) => [`waypoint ${spot.id}`, { x: spot.x, y: spot.y + CONFIG.landscape.waypoint.arrive }]),
    ...(state.camps?.camps ?? []).map((spot) => [`camp ${spot.id}`, spot]),
    ...(state.settlements?.residents ?? []).map((spot) => [`resident ${spot.id}`, spot]),
    ...state.enemies.map((spot) => [`enemy ${spot.tierId}`, spot]),
    ...game.run.gates.open.map((spot) => [`gate ${spot.id}`, spot]),
  ];
  for (const [name, spot] of places) if (labelNear(spot, 60) !== main) problems.push(`d${difficulty} ${name} at ${Math.round(spot.x)},${Math.round(spot.y)} cannot be reached`);
  for (const enemy of state.enemies) if (map.blocksCircle({ ...enemy, x: enemy.x, y: enemy.y, radius: enemy.radius - 1 })) problems.push(`d${difficulty} ${enemy.tierId} starts in a wall`);
  let trapped = 0;
  for (let i = 0; i < 4000; i++) {
    const body = { x: Math.random() * map.width, y: Math.random() * map.height, radius };
    for (let tick = 0; tick < 5; tick++) map.resolveCircle(body);
    if (map.blocksCircle({ ...body, radius: radius - 1 })) { trapped++; if (trapped < 4) problems.push(`d${difficulty} a body placed in rock stays in it at ${Math.round(body.x)},${Math.round(body.y)}`); }
  }
  console.log(`  ${places.length} places checked, ${trapped} of 4000 random drops stay inside rock`);
}
console.log(problems.length ? problems.join('\n') : 'No terrain problems.');
process.exit(problems.length ? 1 : 0);
