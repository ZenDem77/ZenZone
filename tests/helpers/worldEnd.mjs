import { graphics } from './headless.mjs';
import { fakeGl } from './fakeGl.mjs';
import { zenRoom } from './zenRoom.mjs';
import { FLAT } from '../../data/worldEnd/flat.js';

FLAT.disc = 12;
const prepared = {};

export const finish = async (backstage, state) => {
  for (let turn = 0; backstage.queue.length > 0 && turn < 2000; turn++) backstage.work(state);
  await new Promise((done) => setImmediate(done));
};

export const stageRoom = (version, options) => {
  graphics.make = version === 'solid' ? fakeGl : () => null;
  return zenRoom(3, options);
};

export const apexRoom = async ({ version = 'flat', ...options } = {}) => {
  const visit = stageRoom(version, options);
  if (!prepared[version]) {
    prepared[version] = visit.state.backstage;
    prepared[version].steps(visit.state);
    await finish(prepared[version], visit.state);
  }
  visit.state.backstage = prepared[version];
  visit.game.update();
  return visit;
};
