import { ServerEnv } from '../src/ServerEnv.js';
import { AdminClient } from '../src/persistence/AdminClient.js';
import { CharacterStore } from '../src/persistence/CharacterStore.js';
import { CharacterWriter } from '../src/persistence/CharacterWriter.js';
import { SoloGame } from '../../world/SoloGame.js';
import { ITEMS } from '../../data/items.js';

const index = process.argv.indexOf('--user');
const username = index === -1 ? null : process.argv[index + 1];
if (!username) {
  console.error('Usage: node server/scripts/test-store.mjs --user <test account username> [--slot 3]');
  process.exit(1);
}
const slotIndex = process.argv.indexOf('--slot');
const slot = slotIndex === -1 ? 3 : Number(process.argv[slotIndex + 1]);

ServerEnv.loadLocalFile();
const db = AdminClient.create(ServerEnv.read());
const store = new CharacterStore(db);
const { data: profile, error } = await db.from('profiles').select('user_id').ilike('username', username).maybeSingle();
if (error || !profile) {
  console.error(`No profile named ${username}.`);
  process.exit(1);
}
const userId = profile.user_id;
if (await store.get(userId, slot)) {
  console.error(`${username} already has a character in slot ${slot}; this test only uses an empty slot.`);
  process.exit(1);
}

let failures = 0;
const check = (label, ok, detail = '') => {
  if (!ok) failures++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${detail ? `  (${detail})` : ''}`);
};

try {
  const created = await store.create(userId, slot, 'melee');
  check('create a new character', created.level === 1 && created.classId === 'melee' && created.moment === null);
  const game = new SoloGame(created, 3);
  const writer = new CharacterWriter(store, userId, slot, game, created.revision);
  game.player.inventory.add(ITEMS.shard1.id, 7);
  game.player.x = 1234;
  game.player.y = 567;
  game.player.hp = 9;
  await writer.saveProgress();
  const afterProgress = await store.get(userId, slot);
  check('progress write stored the inventory', afterProgress.inventory.shard1 === 7);
  check('progress write left the moment alone', afterProgress.moment === null);
  await writer.saveMoment();
  const afterMoment = await store.get(userId, slot);
  check('moment write stored position and HP', afterMoment.moment?.x === 1234 && afterMoment.moment?.y === 567 && afterMoment.moment?.hp === 9);
  check('revision went up', afterMoment.revision > created.revision, `${created.revision} -> ${afterMoment.revision}`);
  const restored = new SoloGame(afterMoment, 4);
  check('a new session restores from the row', restored.player.x === 1234 && restored.player.hp === 9 && restored.player.inventory.count('shard1') === 7);
  const listed = await store.list(userId);
  check('list includes the character', listed.some((record) => record.slot === slot));
  let rejected = false;
  try {
    await store.create(userId, 9, 'melee');
  } catch {
    rejected = true;
  }
  check('an invalid slot is refused', rejected);
} finally {
  await store.remove(userId, slot);
  check('test character removed', (await store.get(userId, slot)) === null);
}

console.log(failures === 0 ? '\nStore test passed.' : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
