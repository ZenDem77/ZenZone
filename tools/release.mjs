import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const out = path.resolve(process.argv[2] ?? path.join(root, 'dist'));
const LEFT_OUT = new Set(['node_modules', 'docs', 'tests', 'tools', 'dist']);
const SERVED = new Set(['.html', '.js', '.wav', '.mp3', '.m4a', '.png', '.webmanifest']);
const MARKER = '.zenzone-release';

const listFiles = (folder) => fs.readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
  if (entry.name.startsWith('.') || (folder === root && LEFT_OUT.has(entry.name))) return [];
  const full = path.join(folder, entry.name);
  if (entry.isDirectory()) return listFiles(full);
  return SERVED.has(path.extname(entry.name)) ? [path.relative(root, full).replaceAll('\\', '/')] : [];
});
const hash = (content) => createHash('sha256').update(content).digest('hex').slice(0, 16);

if (fs.existsSync(out) && fs.readdirSync(out).length > 0 && !fs.existsSync(path.join(out, MARKER))) {
  throw new Error(`${out} has other files in it. Choose an empty folder.`);
}
const contents = new Map(listFiles(root).sort().map((file) => [file, fs.readFileSync(path.join(root, file))]));
const worker = fs.readFileSync(path.join(root, 'tools/release/worker.js'), 'utf8');
const release = hash([worker, ...[...contents].map(([file, content]) => `${file}:${hash(content)}`)].join('\n'));
const page = contents.get('index.html').toString('utf8').replace('</title>', `</title>\n  <meta name="release" content="${release}">`);
contents.set('index.html', Buffer.from(page));
const hashes = Object.fromEntries([...contents].map(([file, content]) => [file, hash(content)]));

fs.rmSync(out, { recursive: true, force: true });
for (const [file, content] of contents) {
  fs.mkdirSync(path.dirname(path.join(out, file)), { recursive: true });
  fs.writeFileSync(path.join(out, file), content);
}
fs.writeFileSync(path.join(out, 'sw.js'), worker.replace('__RELEASE__', release).replace('__FILES__', () => JSON.stringify(hashes)));
fs.writeFileSync(path.join(out, MARKER), release);
const size = [...contents.values()].reduce((sum, content) => sum + content.length, 0);
console.log(`Release ${release}: ${contents.size} files, ${(size / 1e6).toFixed(1)} MB in ${out}`);
