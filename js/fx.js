/**
 * ============================================================================
 * 共用攝影質感特效、現代化半透明玻璃 UI 與字型工具
 * ============================================================================
 * 刻意避開《街友本色》的黑框網點與牛皮紙漫畫風格，改用乾淨的現代速食店寫實介面。
 */

const FxTextures = {
    generate(scene) {
        const make = (key, w, h, draw) => {
            if (scene.textures.exists(key)) return;
            const canvasTex = scene.textures.createCanvas(key, w, h);
            draw(canvasTex.getContext(), w, h);
            canvasTex.refresh();
        };

        // 柔光圓（室內暖光與救援道具光暈）
        make('fx-glow', 128, 128, (ctx, w, h) => {
            const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
            g.addColorStop(0, 'rgba(255,255,255,1)');
            g.addColorStop(0.28, 'rgba(255,255,255,0.52)');
            g.addColorStop(0.62, 'rgba(255,255,255,0.12)');
            g.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, w, h);
        });

        // 檸檬紅茶水花滴
        make('fx-tea-drop', 24, 24, (ctx, w, h) => {
            const g = ctx.createRadialGradient(w * 0.4, h * 0.38, 1, w / 2, h / 2, w * 0.45);
            g.addColorStop(0, 'rgba(245, 158, 11, 0.95)');
            g.addColorStop(0.55, 'rgba(180, 83, 9, 0.92)');
            g.addColorStop(1, 'rgba(120, 53, 15, 0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(w / 2, h / 2, w * 0.45, 0, Math.PI * 2);
            ctx.fill();
        });

        // 碎冰塊
        make('fx-ice', 18, 18, (ctx) => {
            ctx.fillStyle = 'rgba(224, 242, 254, 0.85)';
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.roundRect(3, 3, 12, 12, 3);
            ctx.fill();
            ctx.stroke();
        });

        // 擦身閃躲 / 回血亮星
        make('fx-spark', 20, 20, (ctx) => {
            const g = ctx.createRadialGradient(10, 10, 0, 10, 10, 10);
            g.addColorStop(0, 'rgba(255, 255, 255, 1)');
            g.addColorStop(0.45, 'rgba(253, 224, 71, 0.85)');
            g.addColorStop(1, 'rgba(250, 204, 21, 0)');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, 20, 20);
        });

        // 被紅茶砸中時的茶漬邊緣暈染
        make('fx-vignette-tea', 270, 480, (ctx, w, h) => {
            const g = ctx.createRadialGradient(w / 2, h * 0.48, w * 0.28, w / 2, h * 0.5, h * 0.62);
            g.addColorStop(0, 'rgba(180, 83, 9, 0)');
            g.addColorStop(1, 'rgba(180, 72, 10, 0.92)');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, w, h);
        });

        // W 記檸檬紅茶小圖示
        make('icon-tea', 96, 96, (ctx) => {
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            // 紅吸管
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.moveTo(52, 30);
            ctx.lineTo(63, 10);
            ctx.stroke();
            // 杯身
            ctx.fillStyle = '#b45309';
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(28, 34);
            ctx.lineTo(68, 34);
            ctx.lineTo(61, 84);
            ctx.lineTo(35, 84);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            // 圓頂杯蓋
            ctx.fillStyle = 'rgba(248, 250, 252, 0.75)';
            ctx.beginPath();
            ctx.arc(48, 34, 21, Math.PI, 0);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            // 檸檬片
            ctx.fillStyle = '#fde047';
            ctx.beginPath();
            ctx.arc(45, 56, 10, 0, Math.PI * 2);
            ctx.fill();
        });
    }
};

function glowKey(scene, color) {
    const key = `fx-glow-${color.toString(16)}`;
    if (scene.textures.exists(key)) return key;
    const { r, g, b } = Phaser.Display.Color.IntegerToRGB(color);
    const canvasTex = scene.textures.createCanvas(key, 128, 128);
    const ctx = canvasTex.getContext();
    const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    [[0, 1], [0.28, 0.52], [0.62, 0.12], [1, 0]].forEach(([s, a]) => grad.addColorStop(s, `rgba(${r},${g},${b},${a})`));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    canvasTex.refresh();
    return key;
}

function shadeKey(scene, rgb, topAlpha, bottomAlpha) {
    const key = `fx-shade-${rgb}-${topAlpha}-${bottomAlpha}`;
    if (scene.textures.exists(key)) return key;
    const canvasTex = scene.textures.createCanvas(key, 4, 256);
    const ctx = canvasTex.getContext();
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, `rgba(${rgb},${topAlpha})`);
    grad.addColorStop(1, `rgba(${rgb},${bottomAlpha})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 4, 256);
    canvasTex.refresh();
    return key;
}

function hexColor(str) {
    return Phaser.Display.Color.HexStringToColor(str).color;
}

function setupView(scene) {
    scene.cameras.main.setZoom(RENDER_SCALE).centerOn(GAME_W / 2, GAME_H / 2);
}

function fitCover(img) {
    const s = Math.max(GAME_W / img.width, GAME_H / img.height);
    img.setPosition(GAME_W / 2, GAME_H / 2).setScale(s);
    img.baseScale = s;
    return img;
}

function addArtImage(scene, key, depth = 0) {
    return fitCover(scene.add.image(GAME_W / 2, GAME_H / 2, key).setDepth(depth));
}

function kenBurns(scene, img, focus, zoom = 1.06, duration = 7000, yoyo = false) {
    scene.tweens.killTweensOf(img);
    const s = img.baseScale;
    img.setPosition(GAME_W / 2, GAME_H / 2).setScale(s);
    scene.tweens.add({
        targets: img,
        scale: s * zoom,
        x: focus.x + (GAME_W / 2 - focus.x) * zoom,
        y: focus.y + (GAME_H / 2 - focus.y) * zoom,
        duration,
        ease: 'Sine.easeInOut',
        yoyo,
        repeat: yoyo ? -1 : 0
    });
}

// 現代圓角半透明面板（替代街友本色的黑框手繪漫畫分格）
function drawGlassPanel(scene, x, y, w, h, opts = {}) {
    const depth = opts.depth ?? 20;
    const radius = opts.radius ?? 18;
    const g = scene.add.graphics().setDepth(depth);
    if (opts.shadow !== false) {
        g.fillStyle(0x020617, 0.38);
        g.fillRoundedRect(x, y + 5, w, h, radius);
    }
    g.fillStyle(opts.fill ?? 0x0f172a, opts.alpha ?? 0.88);
    g.fillRoundedRect(x, y, w, h, radius);
    if (opts.borderWidth !== 0) {
        g.lineStyle(opts.borderWidth ?? 1.5, opts.borderColor ?? 0xffffff, opts.borderAlpha ?? 0.16);
        g.strokeRoundedRect(x, y, w, h, radius);
    }
    return [g];
}

// 膠囊標籤
function addPillBadge(scene, x, y, label, opts = {}) {
    const text = scene.add.text(0, 0, label, {
        fontFamily: opts.fontFamily ?? FONT_UI,
        fontSize: opts.fontSize ?? '13px',
        fontStyle: 'bold',
        color: opts.color ?? '#ffffff'
    }).setOrigin(0.5);
    const padX = opts.padX ?? 14;
    const padY = opts.padY ?? 5;
    const w = text.width + padX * 2;
    const h = text.height + padY * 2;
    const r = opts.radius ?? h / 2;
    const g = scene.add.graphics();
    g.fillStyle(0x020617, 0.35);
    g.fillRoundedRect(-w / 2, -h / 2 + 2, w, h, r);
    g.fillStyle(opts.fill ?? 0xc8102e, opts.alpha ?? 0.96);
    g.fillRoundedRect(-w / 2, -h / 2, w, h, r);
    if (opts.borderColor !== undefined) {
        g.lineStyle(1.5, opts.borderColor, opts.borderAlpha ?? 0.8);
        g.strokeRoundedRect(-w / 2, -h / 2, w, h, r);
    }
    const badge = scene.add.container(x, y, [g, text]).setDepth(opts.depth ?? 22);
    badge.boxW = w;
    badge.boxH = h;
    return badge;
}

// 現代圓角主操作按鈕
function createModernButton(scene, x, y, w, h, label, opts = {}) {
    const r = opts.radius ?? 16;
    const g = scene.add.graphics();
    g.fillStyle(0x020617, 0.45);
    g.fillRoundedRect(-w / 2, -h / 2 + 5, w, h, r);
    g.fillStyle(opts.fill ?? 0xffc72c, 1);
    g.fillRoundedRect(-w / 2, -h / 2, w, h, r);
    g.fillStyle(0xffffff, opts.shine ?? 0.24);
    g.fillRoundedRect(-w / 2 + 2, -h / 2 + 2, w - 4, h * 0.42, { tl: r - 2, tr: r - 2, bl: 4, br: 4 });
    g.lineStyle(opts.border ?? 1.5, opts.borderColor ?? 0xffffff, opts.borderAlpha ?? 0.35);
    g.strokeRoundedRect(-w / 2, -h / 2, w, h, r);

    const text = scene.add.text(0, 0, label, {
        fontFamily: FONT_UI,
        fontSize: opts.fontSize ?? '20px',
        fontStyle: 'bold',
        color: opts.color ?? '#0f172a'
    }).setOrigin(0.5);

    const btn = scene.add.container(x, y, [g, text]).setDepth(opts.depth ?? 25);
    btn.setSize(w, h).setInteractive({ useHandCursor: true });
    btn.on('pointerdown', () => {
        scene.tweens.add({ targets: btn, scale: 0.96, duration: 80 });
    });
    btn.on('pointerup', () => {
        scene.tweens.add({ targets: btn, scale: 1, duration: 100 });
    });
    btn.on('pointerout', () => {
        scene.tweens.add({ targets: btn, scale: 1, duration: 100 });
    });
    return btn;
}

// 圓潤清晰的實境對話泡泡（用於「蛤？！」、台詞爆發，非漫畫鋸齒框）
function drawSpeechBubble(g, w, h, opts = {}) {
    const r = opts.radius ?? 18;
    const fill = opts.fill ?? 0xffffff;
    const stroke = opts.stroke ?? 0x0f172a;
    const strokeW = opts.strokeW ?? 2.5;
    g.clear();
    g.fillStyle(0x020617, 0.35);
    g.fillRoundedRect(-w / 2, -h / 2 + 5, w, h, r);
    g.fillStyle(fill, opts.alpha ?? 0.98);
    g.fillRoundedRect(-w / 2, -h / 2, w, h, r);
    g.lineStyle(strokeW, stroke, 1);
    g.strokeRoundedRect(-w / 2, -h / 2, w, h, r);
    if (opts.tailDir) {
        const ty = opts.tailDir === 'down' ? h / 2 - 1 : -h / 2 + 1;
        const tipY = opts.tailDir === 'down' ? h / 2 + 14 : -h / 2 - 14;
        const tx = opts.tailX ?? 0;
        g.fillStyle(fill, opts.alpha ?? 0.98);
        g.fillTriangle(tx - 10, ty, tx + 10, ty, tx, tipY);
        g.lineStyle(strokeW, stroke, 1);
        g.beginPath();
        g.moveTo(tx - 10, ty);
        g.lineTo(tx, tipY);
        g.lineTo(tx + 10, ty);
        g.strokePath();
    }
}

function wrapCJK(text, font, maxWidth) {
    const ctx = wrapCJK.ctx || (wrapCJK.ctx = document.createElement('canvas').getContext('2d'));
    ctx.font = font;
    return text.split('\n').map(para => {
        const lines = [];
        let line = '';
        for (const ch of para) {
            if (line && ctx.measureText(line + ch).width > maxWidth) {
                lines.push(line);
                line = ch;
            } else {
                line += ch;
            }
        }
        lines.push(line);
        return lines.join('\n');
    }).join('\n');
}

// 產生圓角裁切照片貼圖（兼容 WebGL 與 Canvas 模式，避免 GeometryMask 在縮放攝影機偏移）
function makeRoundedPhotoTexture(scene, srcKey, outKey, w, h, radius = 16, borderHex = '#f59e0b') {
    if (scene.textures.exists(outKey)) return outKey;
    const srcTex = scene.textures.get(srcKey);
    if (!srcTex) return srcKey;
    const img = srcTex.getSourceImage();
    const res = RENDER_SCALE;
    const canvasTex = scene.textures.createCanvas(outKey, w * res, h * res);
    const ctx = canvasTex.getContext();
    ctx.save();
    ctx.scale(res, res);
    ctx.beginPath();
    ctx.roundRect(2, 2, w - 4, h - 4, radius);
    ctx.clip();
    const scale = Math.max(w / img.width, h / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
    ctx.restore();
    ctx.save();
    ctx.scale(res, res);
    ctx.strokeStyle = borderHex;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(2, 2, w - 4, h - 4, radius);
    ctx.stroke();
    ctx.restore();
    canvasTex.refresh();
    return outKey;
}

function loadWebFonts() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    const sample = [
        '閃躲吧速食店生存戰男店員一開始先蛤一聲把垃圾桶的垃圾往下壓白衣男嘴巴吃著大麥克堡很臭我在吃東西',
        '兩個垃圾桶都不要再那邊用不好意思這杯飲料請你們喝我只是把垃圾往下壓而已啊',
        '父女倆在垃圾桶旁邊吃東西背對著左右閃躲女店長出來救場點一下開始點擊進入上班跳過劇情繼續挑選值班時段',
        '平日離峰整理實習晚餐尖峰垃圾桶旁衝突假日親子潮客訴高壓買一送一大杯連發場連假大夜雙桶修羅場',
        '檸檬紅茶大麥克堡冰塊薯條塑膠托盤乾毛巾擦身閃躲連擊存活時間最終得分下載戰績圖再戰一局回到封面',
        ...SHIFTS.map(s => s.name + s.subtitle + s.desc + s.difficultyLabel),
        ...STORY_SLIDES.map(s => s.title + s.text),
        ...RANKS.map(r => r.title + r.quote),
        ...audioEngine.clerkHitLines.map(l => l.text),
        ...audioEngine.dadShoutLines.map(l => l.text)
    ].join('');
    const jobs = [
        ...[500, 700, 900].flatMap(w => [
            document.fonts.load(`${w} 20px "Noto Sans TC"`, sample),
            document.fonts.load(`${w} 20px "Plus Jakarta Sans"`, 'Dodge! W Fast Food Survival LV.123 MAX x0123456789.:s%')
        ])
    ].map(p => p.catch(() => { }));
    return Promise.race([Promise.all(jobs), new Promise(resolve => setTimeout(resolve, 2600))]);
}
