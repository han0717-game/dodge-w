/**
 * ============================================================================
 * 戰績圖匯出工具（完全以 RealisticArt 畫布繪製，離線與網頁皆可匯出）
 * ============================================================================
 */
const SHARE_W = 1080;
const SHARE_BASE_H = 1070;
const SHARE_BANNER_H = 310;

const ShareKit = {
    isMobile() {
        const ua = navigator.userAgent;
        return /Android|iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    },

    makeImage(info) {
        const shift = info.shift;
        const cjk = ['閃躲吧速食店生存戰最終結算分數存活時間閃避件數擦身不好意思這杯飲料請你們喝兩個垃圾桶都不要再那邊用', shift.name, shift.difficultyLabel, info.rank.title].join('');
        const fontsReady = document.fonts && document.fonts.load
            ? Promise.all([700, 900].flatMap(w => [
                document.fonts.load(`${w} 30px "Noto Sans TC"`, cjk),
                document.fonts.load(`${w} 30px "Plus Jakarta Sans"`, 'Dodge! W 0123456789.sx')
            ])).catch(() => { })
            : Promise.resolve();
        return fontsReady.then(() => ShareKit.renderCard(info));
    },

    renderCard(info) {
        const W = SHARE_W;
        const baseH = SHARE_BASE_H;
        const canvas = document.createElement('canvas');
        canvas.width = W;
        canvas.height = baseH + SHARE_BANNER_H;
        const ctx = canvas.getContext('2d');

        // 1. 優先以載入的高畫質 result-aftermath 與彎腰店經理繪製戰績圖背景
        const hasGameTex = typeof phaserGame !== 'undefined' && phaserGame && phaserGame.textures;
        const srcTex = (hasGameTex && phaserGame.textures.exists('result-aftermath'))
            ? phaserGame.textures.get('result-aftermath').getSourceImage()
            : null;
        if (srcTex && srcTex.width && srcTex.height) {
            const scale = Math.max(W / srcTex.width, baseH / srcTex.height);
            const dw = srcTex.width * scale;
            const dh = srcTex.height * scale;
            ctx.drawImage(srcTex, (W - dw) / 2, (baseH - dh) / 2, dw, dh);
            const mgrTex = (hasGameTex && phaserGame.textures.exists('manager-bow'))
                ? phaserGame.textures.get('manager-bow').getSourceImage()
                : null;
            if (mgrTex && mgrTex.width && mgrTex.height) {
                const mh = 580;
                const mw = mgrTex.width * (mh / mgrTex.height);
                ctx.drawImage(mgrTex, 688 - mw / 2, 988 - mh * 0.92, mw, mh);
            }
        } else {
            ctx.save();
            ctx.scale(W / GAME_W, baseH / 535);
            RealisticArt.drawResultAftermath(ctx, GAME_W, 535);
            ctx.restore();
        }

        // 頂部標題壓暗與標題
        const topShade = ctx.createLinearGradient(0, 0, 0, 220);
        topShade.addColorStop(0, 'rgba(15, 23, 42, 0.86)');
        topShade.addColorStop(1, 'rgba(15, 23, 42, 0)');
        ctx.fillStyle = topShade;
        ctx.fillRect(0, 0, W, 220);
        cardText(ctx, '閃躲吧！W', 60, 70, { size: 52, color: '#ffc72c', align: 'left', shadow: 4 });
        cardText(ctx, '速食店生存戰・兩個垃圾桶都別再那邊用', 62, 124, { size: 22, weight: 700, color: '#f8fafc', align: 'left', shadow: 2 });

        drawShareSpeech(ctx, 290, 224, '兩個垃圾桶都別再那邊用！', '#fef08a', '#991b1b', '#c8102e');
        drawShareSpeech(ctx, 740, 320, '真的很不好意思，這杯飲料請你們喝。', '#ffffff', '#0f172a', '#0f172a');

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
    cardText(ctx, `${shift.name} · ${shift.maxStageLabel || '無限加速'}`, left, top + 68, {
        size: 28, weight: 700, color: shift.badgeColor || '#ffc72c', align: 'left', maxW: right - left
    });
    cardText(ctx, info.rank.title, left, top + 144, {
        size: 44, color: info.rank.color, align: 'left', maxW: right - left, shadow: 3
    });
    cardText(ctx, `存活 ${info.elapsedText}s ｜ 閃避 ${info.dodged} 件 ｜ 擦身 ${info.nearMisses} 次`, left, top + 228, {
        size: 27, weight: 700, color: '#cbd5e1', align: 'left', maxW: right - left
    });

    const cx = (divX + W) / 2;
    cardText(ctx, '最終結算分數', cx, top + 76, { size: 28, weight: 700, color: '#94a3b8' });
    cardText(ctx, info.score.toLocaleString(), cx, top + 180, {
        size: 108, color: '#ffc72c', shadow: 5, maxW: W - divX - 60
    });
}

function drawShareSpeech(ctx, cx, cy, text, fill, color, stroke) {
    ctx.save();
    ctx.font = `900 24px ${FONT_SANS}`;
    const tw = ctx.measureText(text).width;
    const bw = tw + 44;
    const bh = 54;
    const rx = cx - bw / 2;
    const ry = cy - bh / 2;
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(rx, ry, bw, bh, 20);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 12, cy + bh / 2 - 2);
    ctx.lineTo(cx, cy + bh / 2 + 18);
    ctx.lineTo(cx + 12, cy + bh / 2 - 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, cx, cy + 1);
    ctx.restore();
}
