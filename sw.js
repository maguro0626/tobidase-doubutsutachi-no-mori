// バイナリアセット（音声・モデル・アイコン）は base64 テキスト分割で配布し、
// この Service Worker が fetch を横取りして元のバイナリに復元する。
// GitHub への push 経路がテキストのみのため（PlayWeb の audio/parts 方式と同じ考え方）。
const MIME = {
  ogg: 'audio/ogg',
  wav: 'audio/wav',
  glb: 'model/gltf-binary',
  png: 'image/png',
  ico: 'image/x-icon',
};
let indexPromise = null;
function getIndex() {
  if (!indexPromise) {
    indexPromise = fetch('assets/b64-index.json').then((r) => {
      if (!r.ok) throw new Error('b64-index');
      return r.json();
    });
  }
  return indexPromise;
}
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  const m = url.pathname.match(/\/assets\/(.+\.(?:ogg|wav|glb|png|ico))$/);
  if (!m) return;
  e.respondWith(
    (async () => {
      const rel = 'assets/' + m[1];
      const idx = await getIndex();
      const parts = idx[rel];
      if (!parts) return fetch(e.request);
      let b64 = '';
      for (let i = 1; i <= parts; i++) {
        const r = await fetch(rel + '.b64.' + i);
        if (!r.ok) throw new Error(rel + '.b64.' + i);
        b64 += await r.text();
      }
      const bin = atob(b64.replace(/\s/g, ''));
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const ext = m[1].split('.').pop();
      return new Response(bytes, {
        headers: {
          'Content-Type': MIME[ext] || 'application/octet-stream',
          'Cache-Control': 'public, max-age=86400',
        },
      });
    })()
  );
});
