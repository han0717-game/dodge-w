/**
 * ============================================================================
 * 戰績圖匯出工具（結算畫面下載一張寫實劇照戰績卡）
 * ============================================================================
 */
const SHARE_BASE_IMAGE = './images/result_aftermath.jpg';
const SHARE_BASE_DATA_SCRIPT = './js/share-base-data.js';
const SHARE_W = 1080;
const SHARE_BANNER_H = 290;

const ShareKit = {
    isMobile() {
        const ua = navigator.userAgent;
        return /Android|iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    },

    loadBase() {
        if (!ShareKit.basePromise) {
            ShareKit.basePromise = ShareKit.baseSrc()
                .then(src => new Promise((resolve, reject) => {
                    const img = new Image();
                    img.onload = () => resolve(img);
                    img.onerror = () => reject(new Error('share base image load failed'));
                    img.src = src;
                }))
                .catch(err => {
                    ShareKit.basePromise = null;
                    throw err;
                });
        }
        return ShareKit.basePromise;
    },

    baseSrc() {
        if (!IS_LOCAL_FILE) return Promise.resolve(withVersion(SHARE_BASE_IMAGE));
        if (window.SHARE_BASE_DATA_URL) return Promise.resolve(window.SHARE_BASE_DATA_URL);
        return new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = withVersion(SHARE_BASE_DATA_SCRIPT);
            script.onload = () => (window.SHARE_BASE_DATA_URL ? resolve(window.SHARE_BASE_DATA_URL) : reject(new Error('no SHARE_BASE_DATA_URL')));
            script.onerror = () => {
                script.remove();
                reject(new Error('share-base-data.js load failed'));
            };
            document.head.appendChild(script);
        });
    },

    makeImage(info) {
        const shift = info.shift;
        const cjk = ['閃躲吧速食店生存戰最終結算分數存活時間閃避杯數擦身', shift.name, shift.difficultyLabel, info.rank.title].join('');
        const fontsReady = document.fonts && document.fonts.load
            ? Promise.all([700, 900].flatMap(w => [
                document.fonts.load(`${w} 30px "Noto Sans TC"`, cjk),
                document.fonts.load(`${w} 30px "Plus Jakarta Sans"`, 'Dodge! W 0123456789.sx')
            ])).catch(() => { })
            : Promise.resolve();
        const base = ShareKit.loadBase().catch(() => null);
        return Promise.all([base, fontsReady]).then(([img]) => ShareKit.renderCard(img, info));
    },

    renderCard(base, info) {
        const W = SHARE_W;
        const baseH = base ? Math.round(W * base.naturalHeight / base.naturalWidth) : 1350;
        const canvas = document.createElement('canvas');
        canvas.width = W;
        canvas.height = baseH + SHARE_BANNER_H;
        const ctx = canvas.getContext('2d');

        if (base) {
            ctx.drawImage(base, 0, 0, W, baseH);
            // 頂部標題浮印
            const topShade = ctx.createLinearGradient(0, 0, 0, 220);
            topShade.addColorStop(0, 'rgba(15, 23, 42, 0.78)');
            topShade.addColorStop(1, 'rgba(15, 23, 42, 0)');
            ctx.fillStyle = topShade;
            ctx.fillRect(0, 0, W, 220);
            cardText(ctx, '閃躲吧！W', 60, 76, { size: 54, color: '#ffc72c', align: 'left', shadow: 4 });
            cardText(ctx, '速食店生存戰・60 秒檸檬紅茶閃避實錄', 62, 130, { size: 24, weight: 700, color: '#f8fafc', align: 'left', shadow: 2 });
        } else {
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(0, 0, W, baseH);
        }

        drawResultFooter(ctx, baseH, W, SHARE_BANNER_H, info);

        return new Promise((resolve, reject) => {
            try {
                canvas.toBlob(blob => {
                    if (blob) resolve(new File([blob], `dodge-w-score-${info.score}.jpg`, { type: 'image/jpeg' }));
                    else reject(new Error('toBlob failed'));
                }, 'image/jpeg', 0.9);
            } catch (e) {
                reject(e);
            }
        });
    },

    download(file) {
        const url = URL.createObjectURL(file);
        const a = document.createElement('a');
        a.href = url;
        a.download = file.name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 60000);
    }
};

function cardText(ctx, str, x, y, opts) {
    let size = opts.size;
    const font = s => `${opts.weight ?? 900} ${s}px ${FONT_SANS}`;
    ctx.font = font(size);
    if (opts.maxW) {
        while (size > 12 && ctx.measureText(str).width > opts.maxW) ctx.font = font(--size);
    }
    ctx.textAlign = opts.align ?? 'center';
    ctx.textBaseline = 'middle';
    if (opts.shadow) {
        ctx.fillStyle = 'rgba(0,0,0,0.65)';
        ctx.fillText(str, x + opts.shadow, y + opts.shadow);
    }
    ctx.fillStyle = opts.color ?? '#fff';
    ctx.fillText(str, x, y);
}

function drawResultFooter(ctx, top, W, h, info) {
    const shift = info.shift;
    const bg = ctx.createLinearGradient(0, top, 0, top + h);
    bg.addColorStop(0, '#0f172a');
    bg.addColorStop(1, '#020617');
    ctx.fillStyle = bg;
    ctx.fillRect(0, top, W, h);
    ctx.fillStyle = '#c8102e';
    ctx.fillRect(0, top, W, 10);

    const divX = 650;
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(divX, top + 46, 2, h - 92);

    const left = 60;
    const right = divX - 36;
    cardText(ctx, `${shift.name}  x${shift.scoreMultiplier.toFixed(1)}`, left, top + 64, {
        size: 28, weight: 700, color: shift.badgeColor, align: 'left', maxW: right - left
    });
    cardText(ctx, info.rank.title, left, top + 138, {
        size: 46, color: info.rank.color, align: 'left', maxW: right - left, shadow: 3
    });
    cardText(ctx, `存活 ${info.elapsedText}s ｜ 閃避 ${info.dodged} 件 ｜ 擦身 ${info.nearMisses} 次`, left, top + 216, {
        size: 27, weight: 700, color: '#cbd5e1', align: 'left', maxW: right - left
    });

    const cx = (divX + W) / 2;
    cardText(ctx, '最終結算分數', cx, top + 72, { size: 28, weight: 700, color: '#94a3b8' });
    cardText(ctx, info.score.toLocaleString(), cx, top + 174, {
        size: 108, color: '#ffc72c', shadow: 5, maxW: W - divX - 60
    });
}
