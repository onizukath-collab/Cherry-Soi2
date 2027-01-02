// ทำให้แอปเปิดแบบออฟไลน์ได้ (เพิ่มเลขเวอร์ชันเมื่อต้องการล้างแคช)
const APP_CACHE = 'cherry-app-v3';
const ICON_CACHE = 'cherry-user-icons';
const APP_FILES = ['./', './index.html', './lottery-sheet.html', './manifest.json', './data.json', './icon-192.png', './icon-512.png'];
const CDN_HOSTS = ['cdn.tailwindcss.com', 'cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', event => {
    event.waitUntil(caches.open(APP_CACHE).then(cache => cache.addAll(APP_FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
    event.waitUntil(caches.keys()
        .then(keys => Promise.all(keys.filter(k => k.startsWith('cherry-app-') && k !== APP_CACHE).map(k => caches.delete(k))))
        .then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
    const request = event.request;
    if (request.method !== 'GET') return;
    const url = new URL(request.url);
    const sameOrigin = url.origin === self.location.origin;
    if (!sameOrigin && !CDN_HOSTS.includes(url.hostname)) return;
    event.respondWith(handle(request, url, sameOrigin));
});

async function handle(request, url, sameOrigin) {
    const cache = await caches.open(APP_CACHE);
    if (sameOrigin) {
        const icons = await caches.open(ICON_CACHE);
        const custom = await icons.match(url.origin + url.pathname);
        if (custom) return custom;
    }
    const key = sameOrigin ? url.origin + url.pathname : request;
    try {
        // ออนไลน์: ใช้ของใหม่เสมอ แล้วเก็บสำเนาไว้
        const response = await fetch(request);
        if (response.ok || response.type === 'opaque') cache.put(key, response.clone());
        return response;
    } catch (error) {
        const saved = await cache.match(key);
        if (saved) return saved;
        throw error;
    }
}
