/**
 * service worker：不快取遊戲主體檔案，僅在離線啟動時提供簡潔的無法連線提示頁。
 */

const OFFLINE_HTML = `<!DOCTYPE html>
<html lang="zh-TW">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<meta name="theme-color" content="#0f172a">
<title>無法連線 | 閃躲吧！W</title>
<style>
html, body { margin: 0; height: 100dvh; background: #0f172a; color: #f8fafc; font-family: "Noto Sans TC", "PingFang TC", sans-serif; }
.offline {
    position: fixed; inset: 0;
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px;
    padding: 24px; text-align: center; box-sizing: border-box;
    background: radial-gradient(circle at center, #1e293b 0%, #090d16 100%);
}
.offline h2 { margin: 0; font-size: 2rem; font-weight: 900; color: #ffc72c; }
.offline p { margin: 0; font-size: 1rem; font-weight: 700; color: #f8fafc; }
.offline small { font-size: 0.85rem; color: #94a3b8; }
.offline button {
    margin-top: 10px; padding: 12px 32px; border: 0; border-radius: 999px;
    background: linear-gradient(180deg, #ffd84d 0%, #f59e0b 100%); color: #0f172a;
    font: inherit; font-size: 1rem; font-weight: 900; cursor: pointer;
}
</style>
</head>
<body>
<div class="offline">
    <h2>無法連線</h2>
    <p>閃躲吧！W 需要網路連線以載入資源</p>
    <small>請確認網路連線，恢復連線後將自動重新載入</small>
    <button type="button" onclick="location.reload()">重新連線</button>
</div>
<script>window.addEventListener('online', function () { location.reload(); });</script>
</body>
</html>`;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', event => {
    if (event.request.mode !== 'navigate' || event.request.destination === 'iframe' || new URL(event.request.url).origin !== self.location.origin) return;
    event.respondWith(fetch(event.request).catch(() => new Response(OFFLINE_HTML, {
        status: 503,
        headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }
    })));
});
