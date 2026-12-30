// hoshinonaka sw.js — オフラインで動かす。新しい版は、メニューの「更新する」を押すまで切り替えない
const VERSION = '1.2.0', CORE = 'hoshinonaka-core-' + VERSION, MEDIA = 'hoshinonaka-media-1';
const CORE_FILES = ["index.html", "app.js", "style.css", "manifest.json", "icon_180.png", "icon_192.png", "icon_512.png", "lobby_noon.webp", "thumb_noon.webp", "lobby_dusk.webp", "thumb_dusk.webp", "lobby_night.webp", "thumb_night.webp", "splash_1.webp", "splash_2.webp", "splash_3.webp", "splash_5.webp", "face_1.webp", "bar_1.webp", "face_2.webp", "bar_2.webp", "face_3.webp", "bar_3.webp", "face_4.webp", "bar_4.webp", "face_5.webp", "bar_5.webp", "face_6.webp", "bar_6.webp", "icon_h1.webp", "icon_h2.webp", "icon_h3.webp", "icon_h4.webp", "icon_h5.webp", "icon_h6.webp", "icon_h7.webp", "icon_h8.webp", "pattern.jpg", "it_200.woff2", "it_300.woff2", "it_400.woff2", "it_500.woff2", "it_600.woff2"];
const MEDIA_FILES = ["lobby_noon.mp4", "lobby_dusk.mp4", "lobby_night.mp4", "bgm_1.m4a", "bgm_2.m4a", "bgm_3.m4a", "bgm_4.m4a", "bgm_5.m4a", "bgm_6.m4a", "bgm_7.m4a", "bgm_8.m4a", "bgm_9.m4a", "bgm_10.m4a", "bgm_11.m4a", "bgm_12.m4a", "voice_03.m4a", "voice_04.m4a", "voice_05.m4a", "voice_06.m4a", "voice_07.m4a", "voice_08.m4a", "voice_09.m4a", "voice_10.m4a", "voice_11.m4a", "voice_12.m4a", "room.glb", "hoshino.glb", "room.js"];
const grab = async (c, f) => { const r = await fetch(new Request(f, { cache: 'reload' })); if (!r.ok || r.status !== 200) throw new Error('取得できませんでした: ' + f); await c.put(f, r); };
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(CORE); await Promise.all(CORE_FILES.map(f => grab(c, f)));
  if (!self.registration.active) await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('hoshinonaka-') && k !== CORE && k !== MEDIA) await caches.delete(k);
  await self.clients.claim();
})()));
// 動画・音・3Dは、画面が出たあとで1つずつ取り込む
const fill = async () => { const c = await caches.open(MEDIA); for (const f of MEDIA_FILES) { try { if (!(await c.match(f))) await grab(c, f); } catch (x) {} } };
self.addEventListener('message', e => { const d = e.data || {}; if (d.type === 'skip') self.skipWaiting(); if (d.type === 'ver' && e.ports[0]) e.ports[0].postMessage({ version: VERSION }); if (d.type === 'fill') e.waitUntil(fill()); });
// iPhoneは動画と音を少しずつ要求するので、保存した中から切り出して返す
const slice = async (r, range) => { const b = await r.blob(), m = /bytes=(\d*)-(\d*)/.exec(range), n = b.size; let s = m && m[1] ? +m[1] : 0, t = m && m[2] ? Math.min(+m[2], n - 1) : n - 1; if (m && !m[1] && m[2]) { s = Math.max(0, n - +m[2]); t = n - 1; } if (s >= n) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${n}` } }); return new Response(b.slice(s, t + 1, b.type), { status: 206, headers: { 'Content-Type': r.headers.get('Content-Type') || b.type, 'Content-Range': `bytes ${s}-${t}/${n}`, 'Content-Length': String(t - s + 1), 'Accept-Ranges': 'bytes' } }); };
self.addEventListener('fetch', e => {
  const q = e.request; if (q.method !== 'GET') return; const u = new URL(q.url); if (u.origin !== location.origin) return;
  const name = u.pathname.split('/').pop() || 'index.html', range = q.headers.get('range');
  e.respondWith((async () => {
    const core = await caches.open(CORE); if (q.mode === 'navigate') return (await core.match('index.html')) || fetch(q);
    const hit = await core.match(name); if (hit) return hit;
    if (!MEDIA_FILES.includes(name)) return fetch(q);
    const md = await caches.open(MEDIA), m = await md.match(name); if (m) return range ? slice(m, range) : m;
    if (range) return fetch(q); const r = await fetch(q); if (r.ok && r.status === 200) await md.put(name, r.clone()); return r;
  })());
});
