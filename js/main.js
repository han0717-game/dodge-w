// ----------------------------------------------------------------------------
// MAIN BOOTSTRAP（版本檢查、底部廣告列、防擋廣告偵測、離線防護與 Phaser 啟動）
// ----------------------------------------------------------------------------
let phaserGame = null;
let adBlockDetected = false;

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
    audioEngine.stopVoice();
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

/**
 * 底部固定橫幅廣告（468x60）：螢幕比 468px 窄時（手機直向）等比例縮小，避免左右被裁切，
 * 並同步更新 --ad-slot-h 讓 #game-wrapper 扣掉實際廣告高度，重新置中 Phaser 畫布。
 */
function setupAdBarLayout() {
    const AD_W = 468;
    const AD_H = 60;

    const refreshPhaserScale = () => {
        if (phaserGame && phaserGame.scale) {
            phaserGame.scale.getParentBounds();
            phaserGame.scale.refresh();
        }
    };

    const fitAdBar = () => {
        const adSlot = document.getElementById('ad-slot');
        if (!adSlot) return;
        const vw = document.documentElement.clientWidth || window.innerWidth;
        const scale = Math.min(1, vw / AD_W);
        adSlot.style.transform = scale < 1 ? `scale(${scale})` : '';
        document.documentElement.style.setProperty('--ad-slot-h', `${Math.ceil(AD_H * scale)}px`);
        refreshPhaserScale();
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', fitAdBar, { once: true });
    } else {
        fitAdBar();
    }
    window.addEventListener('resize', fitAdBar);
    window.addEventListener('orientationchange', () => {
        fitAdBar();
        setTimeout(fitAdBar, 200);
    });
    if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', fitAdBar);
    }

    const container = document.getElementById('phaser-container');
    if (container && window.ResizeObserver) {
        new ResizeObserver(refreshPhaserScale).observe(container);
    }

    return fitAdBar;
}

/**
 * 禁止開啟廣告遮蔽器：與系列作品相同的四層偵測（底部廣告腳本載入失敗、廣告網域連線測試、
 * EasyList 誘餌元素、#ad-bar DOM 狀態）；本地開發／測試時略過。
 */
function setupAdBlockGuard() {
    const overlay = document.getElementById('guard-overlay');
    if (!overlay) return;

    const isLocalDev = IS_LOCAL_FILE || /^(localhost|127\.0\.0\.1|\[::1\])$/i.test(location.hostname);
    if (isLocalDev) return;

    const reloadBtn = document.getElementById('guard-reload-btn');
    if (reloadBtn) reloadBtn.addEventListener('click', () => location.reload());

    let bait = null;
    let checkTimer = null;

    const activateBlock = (reason) => {
        if (adBlockDetected) return;
        adBlockDetected = true;
        console.warn('[AdGuard] 已觸發遮罩：', reason || 'unknown');
        if (checkTimer) {
            clearInterval(checkTimer);
            checkTimer = null;
        }
        overlay.hidden = false;
        const wrapper = document.getElementById('game-wrapper');
        if (wrapper) {
            wrapper.inert = true;
            wrapper.style.display = 'none';
        }
        overlay.focus();
        if (phaserGame) {
            if (phaserGame.input) phaserGame.input.enabled = false;
            phaserGame.pause();
        }
        silenceAllMedia();
    };

    const confirmOnlineThenBlock = (reason) => {
        if (adBlockDetected || navigator.onLine === false) return;
        if (!window.fetch) {
            activateBlock(reason);
            return;
        }
        fetch(`${location.pathname}?ping=${Date.now()}`, { method: 'HEAD', cache: 'no-store' })
            .then(r => {
                if ((r.ok || r.status > 0) && navigator.onLine !== false) activateBlock(reason);
            })
            .catch(() => { });
    };

    window.addEventListener('error', (e) => {
        const t = e && e.target;
        if (t && t.tagName === 'SCRIPT' && /bauval\.org/i.test(t.src || '')) {
            confirmOnlineThenBlock('bauval-script-error');
        }
    }, true);

    const ensureBait = () => {
        if (bait || !document.body) return;
        bait = document.createElement('div');
        bait.className = 'adsbox ad-banner ad-placement pub_300x250 textads banner-ads';
        bait.setAttribute('aria-hidden', 'true');
        bait.style.cssText = 'position:fixed;left:-9999px;top:-9999px;width:300px;height:250px;pointer-events:none;';
        bait.innerHTML = '&nbsp;';
        document.body.appendChild(bait);
    };

    const isHiddenByFilter = (el, minSize) => {
        if (!el || !document.body.contains(el)) return true;
        const cs = window.getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.1) return true;
        if (el.offsetHeight < minSize || el.getBoundingClientRect().height < minSize) return true;
        return false;
    };

    const checkDomFilters = () => {
        if (adBlockDetected) return;
        ensureBait();
        if (bait && isHiddenByFilter(bait, 10)) {
            activateBlock('bait-hidden');
            return;
        }
        const adBar = document.getElementById('ad-bar');
        const adSlot = document.getElementById('ad-slot');
        if (isHiddenByFilter(adBar, 10)) {
            activateBlock('ad-bar-hidden');
            return;
        }
        if (isHiddenByFilter(adSlot, 10)) {
            activateBlock('ad-slot-hidden');
            return;
        }
        const iframes = adSlot.querySelectorAll('iframe');
        for (let i = 0; i < iframes.length; i++) {
            const ifr = iframes[i];
            if (Number(ifr.getAttribute('width')) >= 100 && Number(ifr.getAttribute('height')) >= 30) {
                if (ifr.style.display !== 'none' && isHiddenByFilter(ifr, 10)) {
                    activateBlock('ad-iframe-hidden');
                    return;
                }
            }
        }
    };

    const probeAdNetwork = () => {
        if (adBlockDetected || !window.fetch || navigator.onLine === false) return;
        fetch(`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?_=${Date.now()}`, {
            mode: 'no-cors',
            cache: 'no-store'
        }).catch(() => {
            confirmOnlineThenBlock('adsbygoogle-probe-blocked');
        });
    };

    const startChecks = () => {
        ensureBait();
        setTimeout(checkDomFilters, 150);
        setTimeout(checkDomFilters, 800);
        checkTimer = setInterval(checkDomFilters, 2500);
        probeAdNetwork();
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', startChecks, { once: true });
    } else {
        startChecks();
    }
}

function setupVisibilityGuard() {
    let wasCtxRunning = false;
    const onHide = () => {
        wasCtxRunning = !!(audioEngine.ctx && audioEngine.ctx.state === 'running');
        silenceAllMedia();
    };
    const onShow = () => {
        const offlineOverlay = document.getElementById('offline-overlay');
        if ((offlineOverlay && !offlineOverlay.hidden) || adBlockDetected) return;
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
setupAdBlockGuard();
setupOfflineGuard();
setupVisibilityGuard();
const fitAdBar = setupAdBarLayout();

function bootGame() {
    fitAdBar();
    if (phaserGame || adBlockDetected) return;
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
        scene: [BootScene, CoverScene, StoryScene, PlayScene, AftermathScene, NewsScene, ResultScene]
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
window.addEventListener('load', fitAdBar, { once: true });
