import { FLAT } from '../../data/worldEnd/flat.js';
import { zenRoom } from './zenRoom.mjs';

FLAT.disc = 12;
let prepared = null;

export const apexRoom = async (options) => {
  const visit = zenRoom(3, options);
  if (!prepared) {
    prepared = visit.state.backstage;
    while (prepared.todo.length > 0) prepared.work();
    await new Promise((done) => setImmediate(done));
  }
  visit.state.backstage = prepared;
  visit.game.update();
  return visit;
};
