import { mkdirSync, writeFileSync } from 'node:fs';
import { ServerEnv } from '../src/ServerEnv.js';
import { AdminClient } from '../src/persistence/AdminClient.js';
import { SaveMigration } from '../src/persistence/SaveMigration.js';
import { CharacterRows } from '../src/persistence/CharacterRows.js';

const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const value = (name) => {
  const index = args.indexOf(`--${name}`);
  return index === -1 ? null : args[index + 1] ?? null;
};

ServerEnv.loadLocalFile();
const env = ServerEnv.read();
const db = AdminClient.create(env);

const profiles = await AdminClient.selectAll(db, 'profiles', 'user_id, username');
const saves = await AdminClient.selectAll(db, 'saves', 'user_id, data, version, updated_at');
const usernames = new Map(profiles.map((profile) => [profile.user_id, profile.username]));
const nameOf = (userId) => usernames.get(userId) ?? `(no username) ${userId.slice(0, 8)}`;
const only = value('verify') ?? value('user');
const selected = saves.filter((save) => !only || usernames.get(save.user_id)?.toLowerCase() === only.toLowerCase());
if (only && selected.length === 0) {
  console.error(`No cloud save found for username ${only}.`);
  process.exit(1);
}

const describe = (row) => `slot ${row.slot}: ${row.class_id} lv ${row.level} (+${row.level_progress}) difficulty ${row.difficulty} playtime ${row.playtime}s bosses [${row.bosses_defeated.join(',')}] items ${Object.values(row.inventory).reduce((sum, count) => sum + count, 0)}${row.moment ? ` moment ${row.moment.atEntrance ? 'at entrance' : `${Math.round(row.moment.x)},${Math.round(row.moment.y)}`} hp ${row.moment.hp ?? '-'}` : ''}`;

const converted = selected.map((save) => ({ save, ...SaveMigration.convert(save.user_id, save.data) }));

if (value('verify') !== null || flag('verify')) {
  const existing = await AdminClient.selectAll(db, 'characters', '*');
  let problems = 0;
  converted.forEach(({ save, rows, error }) => {
    console.log(`\n${nameOf(save.user_id)}`);
    if (error) {
      problems++;
      console.log(`  ERROR ${error}`);
      return;
    }
    const stored = existing.filter((row) => row.user_id === save.user_id);
    rows.forEach((expected) => {
      const actual = stored.find((row) => row.slot === expected.slot);
      const differences = actual ? SaveMigration.compare(expected, actual) : ['missing row'];
      if (differences.length) problems++;
      console.log(`  ${differences.length ? 'MISMATCH' : 'match   '} ${describe(expected)}${differences.length ? `  -> ${differences.join(', ')}` : ''}`);
    });
    stored.filter((row) => !rows.some((expected) => expected.slot === row.slot)).forEach((row) => {
      problems++;
      console.log(`  EXTRA    ${describe(row)}`);
    });
    if (only) {
      console.log('  Cloud record and stored row, side by side:');
      rows.forEach((expected) => {
        const raw = save.data.slots?.[expected.slot]?.record ?? {};
        const actual = stored.find((row) => row.slot === expected.slot);
        console.log(`    slot ${expected.slot} cloud: ${JSON.stringify({ classId: raw.classId, level: raw.level, levelProgress: raw.levelProgress, difficulty: raw.difficulty, playtime: raw.playtime, bossesDefeated: raw.bossesDefeated, inventory: raw.inventory })}`);
        console.log(`    slot ${expected.slot} table: ${JSON.stringify(actual ? CharacterRows.summary(actual) : null)}`);
      });
    }
  });
  console.log(problems === 0 ? '\nVerify passed: every slot matches its cloud save.' : `\nVerify found ${problems} problem(s).`);
  process.exit(problems === 0 ? 0 : 1);
}

mkdirSync(new URL('../backups/', import.meta.url), { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const backup = new URL(`../backups/saves-${stamp}.json`, import.meta.url);
writeFileSync(backup, JSON.stringify({ takenAt: new Date().toISOString(), profiles, saves }, null, 2));
console.log(`Backup of ${saves.length} cloud save(s) and ${profiles.length} profile(s) written to server/backups/saves-${stamp}.json`);

const existing = await AdminClient.selectAll(db, 'characters', 'user_id, slot');
const apply = flag('apply');
const overwrite = flag('overwrite');
let written = 0;
for (const { save, rows, skipped, error } of converted) {
  console.log(`\n${nameOf(save.user_id)}`);
  if (error) {
    console.log(`  ERROR ${error}, not migrated`);
    continue;
  }
  rows.forEach((row) => console.log(`  ${describe(row)}`));
  skipped.forEach((entry) => console.log(`  SKIPPED slot ${entry.slot}: ${entry.reason}`));
  if (rows.length === 0) console.log('  no characters');
  const already = existing.some((row) => row.user_id === save.user_id);
  if (!apply) continue;
  if (already && !overwrite) {
    console.log('  already migrated, left as is (use --overwrite to replace)');
    continue;
  }
  if (rows.length) {
    const { error: writeError } = await db.from('characters').upsert(rows, { onConflict: 'user_id,slot' });
    if (writeError) {
      console.log(`  WRITE FAILED ${writeError.message}`);
      continue;
    }
    written += rows.length;
  }
  console.log('  migrated');
}

if (apply) {
  const stats = profiles.map((profile) => ({ user_id: profile.user_id }));
  if (stats.length) {
    const { error } = await db.from('player_stats').upsert(stats, { onConflict: 'user_id', ignoreDuplicates: true });
    if (error) console.log(`player_stats: ${error.message}`);
  }
  console.log(`\nWrote ${written} character row(s). Run with --verify to compare them with the cloud saves.`);
} else {
  console.log('\nDry run: nothing was written. Run again with --apply to migrate.');
}
