// ----------------------------------------------------------------------------
// MAIN BOOTSTRAP（版本檢查、離線防護、焦點暫停與 Phaser 啟動）
// ----------------------------------------------------------------------------
let phaserGame = null;

function checkForNewVersion() {
    if (IS_LOCAL_FILE || !window.fetch) return;
    const params = new URLSearchParams(location.search);

    if (params.get('v') === APP_VERSION) {
        params.delete('v');
        const query = params.toString();
        history.replaceState(null, '', location.pathname + (query ? `?${query}` : '') + location.hash);
    }

    fetch(`${location.pathname}?vcheck=${Date.now()}`, { cache: 'no-store' })
        .then(r => (r.ok ? r.text() : Promise.reject(r.status)))
        .then(html => {
            const m = /APP_VERSION\s*=\s*'([^']+)'/.exec(html);
            const latest = m && m[1];
            if (!latest || latest === APP_VERSION || params.get('v') === latest) return;
            params.set('v', latest);
            location.replace(`${location.pathname}?${params}${location.hash}`);
        })
        .catch(() => { });
}

function registerServiceWorker() {
    if (IS_LOCAL_FILE || !('serviceWorker' in navigator)) return;
    window.addEventListener('load', () => {
        navigator.serviceWorker.register(withVersion('./sw.js')).catch(() => { });
    });
}

function silenceAllMedia() {
    if (audioEngine.ctx && audioEngine.ctx.state === 'running') {
        audioEngine.ctx.suspend().catch(() => { });
    }
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
}

function setupOfflineGuard() {
    const overlay = document.getElementById('offline-overlay');
    const reloadBtn = document.getElementById('offline-reload-btn');
    if (reloadBtn) reloadBtn.addEventListener('click', () => location.reload());
    if (!overlay) return;

    const goOffline = () => {
        overlay.hidden = false;
        if (phaserGame) phaserGame.pause();
        silenceAllMedia();
    };
    window.addEventListener('offline', goOffline);
    window.addEventListener('online', () => { if (!overlay.hidden) location.reload(); });
    if (navigator.onLine === false) goOffline();
}

function setupVisibilityGuard() {
    let wasCtxRunning = false;
    const onHide = () => {
        wasCtxRunning = !!(audioEngine.ctx && audioEngine.ctx.state === 'running');
        silenceAllMedia();
    };
    const onShow = () => {
        const offlineOverlay = document.getElementById('offline-overlay');
        if (offlineOverlay && !offlineOverlay.hidden) return;
        if (wasCtxRunning && audioEngine.ctx && audioEngine.ctx.state === 'suspended') {
            audioEngine.ctx.resume().catch(() => { });
        }
        wasCtxRunning = false;
    };
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) onHide();
        else onShow();
    });
    window.addEventListener('pagehide', onHide);
}

console.info(`閃躲吧！W v${APP_VERSION}`);
checkForNewVersion();
registerServiceWorker();
setupOfflineGuard();
setupVisibilityGuard();

function bootGame() {
    if (phaserGame) return;
    const config = {
        type: IS_LOCAL_FILE ? Phaser.CANVAS : Phaser.AUTO,
        loader: { imageLoadType: IS_LOCAL_FILE ? 'HTMLImageElement' : 'XHR' },
        parent: 'phaser-container',
        width: GAME_W * RENDER_SCALE,
        height: GAME_H * RENDER_SCALE,
        backgroundColor: '#0f172a',
        disableContextMenu: true,
        scale: {
            mode: Phaser.Scale.FIT,
            autoCenter: Phaser.Scale.CENTER_BOTH
        },
        scene: [BootScene, CoverScene, StoryScene, SelectShiftScene, PlayScene, ResultScene]
    };

    phaserGame = new Phaser.Game(config);
    const offlineOverlay = document.getElementById('offline-overlay');
    if (offlineOverlay && !offlineOverlay.hidden) phaserGame.pause();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootGame, { once: true });
} else {
    bootGame();
}
