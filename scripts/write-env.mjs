import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const envFile = join(root, '.env');
const outFile = join(root, 'data', 'env.js');

function readDotEnv(path) {
  if (!existsSync(path)) return {};
  const values = {};
  readFileSync(path, 'utf8').split(/\r?\n/).forEach((line) => {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (!match) return;
    values[match[1]] = match[2].replace(/^(['"])(.*)\1$/, '$2');
  });
  return values;
}

const local = readDotEnv(envFile);
const supabaseUrl = process.env.SUPABASE_URL || local.SUPABASE_URL || '';
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || local.SUPABASE_ANON_KEY || '';
const serverUrl = process.env.GAME_SERVER_URL || local.GAME_SERVER_URL || '';

if (!supabaseUrl || !supabaseAnonKey) {
  if (existsSync(outFile)) rmSync(outFile);
  console.log('write-env: SUPABASE_URL or SUPABASE_ANON_KEY missing, the game will run guest-only.');
  process.exit(0);
}

writeFileSync(outFile, `export const ENV = ${JSON.stringify({ supabaseUrl, supabaseAnonKey, serverUrl }, null, 2)};\n`);
console.log(`write-env: wrote data/env.js${serverUrl ? '' : ' (no GAME_SERVER_URL, the game server is off)'}`);
