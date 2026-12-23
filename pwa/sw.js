// Service Worker。ゲームのファイルを全部端末に保存して、電波がなくても遊べるようにする。
// build のとき、vite.config.ts が __VERSION__ と __FILES__ を埋めて dist/sw.js に書き出す。
// 1 つでもファイルが変わると sw.js の中身も変わるので、ブラウザが新しい版に気づく。

const VERSION = __VERSION__;
/** 保存するファイルと、中身のハッシュ */
const FILES = __FILES__;

// 保存場所は同じドメインのほかのページと共用なので、このページの場所を名前に入れて、自分の分だけを触る。
const PREFIX = `eisgames-proto|${self.registration.scope}|`;
const CACHE = PREFIX + VERSION;

self.addEventListener('install', (event) => {
  event.waitUntil(install());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// ページは、自分のファイルを全部読み終わってから、これを送る。そこで初めて、前の版の保存分を消す。
self.addEventListener('message', (event) => {
  if (event.data === 'loaded') event.waitUntil(deleteOldCaches());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method === 'GET' && request.url.startsWith(self.registration.scope)) event.respondWith(respond(request));
});

/**
 * 全部そろったときだけ保存して、すぐ新しい版に替わる。途中で失敗したら何も保存されず、前の版のまま動く。
 * ハッシュ（integrity）が合わないファイルも失敗になるので、公開の途中に読んでも、2 つの版が混ざらない。
 * 開いているページは、もうファイルを全部読み終わっているので、替わっても影響がない。
 */
async function install() {
  const cache = await caches.open(CACHE);
  await cache.addAll(FILES.map(([url, integrity]) => new Request(url, { integrity, cache: 'no-cache' })));
  await self.skipWaiting();
}

async function respond(request) {
  const url = new URL(request.url);
  url.search = '';
  url.hash = '';
  if (url.pathname.endsWith('/index.html')) url.pathname = url.pathname.slice(0, -'index.html'.length);
  // 前の版のページを読み込んでいる最中に替わったときのために、今の版になければ、残っている前の版からも探す。
  for (const cacheName of [CACHE, ...(await oldCaches())]) {
    const saved = await caches.match(url.href, { cacheName, ignoreVary: true });
    if (saved) return saved;
  }
  return fetch(request);
}

async function oldCaches() {
  return (await caches.keys()).filter((name) => name.startsWith(PREFIX) && name !== CACHE);
}

async function deleteOldCaches() {
  await Promise.all((await oldCaches()).map((name) => caches.delete(name)));
}
