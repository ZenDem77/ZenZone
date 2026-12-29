const RELEASE = '__RELEASE__';
const FILES = __FILES__;
const PREFIX = 'zenzone-';
const CACHE = `${PREFIX}${RELEASE}`;
const LANES = 12;

const urlOf = (file) => new URL(file === 'index.html' ? './' : file, self.registration.scope).href;

const hashOf = async (response) => {
  const digest = await crypto.subtle.digest('SHA-256', await response.arrayBuffer());
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('').slice(0, 16);
};

const matches = async (response, hash) => Boolean(response?.ok) && await hashOf(response.clone()) === hash;

const install = async () => {
  const names = (await caches.keys()).filter((name) => name.startsWith(PREFIX));
  const kept = await Promise.all(names.map((name) => caches.open(name)));
  const cache = await caches.open(CACHE);
  const queue = Object.entries(FILES);
  const bring = async (file, hash) => {
    const url = urlOf(file);
    for (const old of kept) {
      const stored = await old.match(url);
      if (await matches(stored, hash)) return stored;
    }
    const fresh = await fetch(url, { cache: 'no-cache' });
    if (!await matches(fresh, hash)) throw new Error(`Wrong version of ${file}`);
    return fresh;
  };
  const work = async () => {
    while (queue.length > 0) {
      const [file, hash] = queue.shift();
      await cache.put(urlOf(file), await bring(file, hash));
    }
  };
  await Promise.all(Array.from({ length: LANES }, work));
};

const activate = async () => {
  const names = await caches.keys();
  await Promise.all(names.filter((name) => name.startsWith(PREFIX) && name !== CACHE).map((name) => caches.delete(name)));
  await self.clients.claim();
};

let opened = null;

const answer = async (request) => {
  opened ??= caches.open(CACHE);
  const cache = await opened;
  const page = request.mode === 'navigate' ? urlOf('index.html') : request.url.split(/[?#]/)[0];
  const stored = await cache.match(page);
  if (!stored) return fetch(request);
  return new Response(await stored.arrayBuffer(), { headers: stored.headers });
};

self.addEventListener('install', (event) => event.waitUntil(install()));
self.addEventListener('activate', (event) => event.waitUntil(activate()));
self.addEventListener('message', ({ data }) => {
  if (data === 'switch') self.skipWaiting();
});
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method === 'GET' && request.url.startsWith(self.registration.scope)) event.respondWith(answer(request));
});
