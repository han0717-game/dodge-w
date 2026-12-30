/** 共用的漫畫風介面元件（全部用 540x960 的邏輯座標） */
const hex = c => Phaser.Display.Color.HexStringToColor(c).color;
const INK = hex(Art.C.ink);

function setupView(scene) {
    const cam = scene.cameras.main;
    cam.setZoom(RENDER_SCALE);
    cam.centerOn(GAME_W / 2, GAME_H / 2);
}

// 貼圖都以 2 倍解析度產生，這裡換算回邏輯尺寸
function art(scene, x, y, key, scale = 1) {
    return scene.add.image(x, y, key).setScale(scale / RENDER_SCALE);
}

function label(scene, x, y, text, size, color = Art.C.ink, opts = {}) {
    const t = scene.add.text(x, y, text, {
        fontFamily: FONT, fontSize: `${size}px`, fontStyle: '900', color, align: opts.align || 'center',
        lineSpacing: opts.lineSpacing ?? 2, resolution: RENDER_SCALE,
        // 中文字的上緣常被裁掉，預留一點空間
        padding: { x: 4, y: 4 }
    }).setOrigin(opts.ox ?? 0.5, opts.oy ?? 0.5);
    if (opts.stroke) t.setStroke(opts.stroke, opts.strokeW || 8);
    return t;
}

function inkBox(scene, x, y, w, h, fill, { r = 10, shadow = 5, line = 4 } = {}) {
    const g = scene.add.graphics();
    if (shadow) g.fillStyle(INK, 1).fillRoundedRect(x + shadow, y + shadow, w, h, r);
    g.fillStyle(hex(fill), 1).fillRoundedRect(x, y, w, h, r);
    g.lineStyle(line, INK, 1).strokeRoundedRect(x, y, w, h, r);
    return g;
}

function caption(scene, x, y, text, fill = Art.C.yellow, size = 17) {
    const t = label(scene, 0, 0, text, size, Art.C.ink, { ox: 0, oy: 0 });
    const g = inkBox(scene, 0, 0, t.width + 16, t.height + 4, fill, { r: 3, shadow: 0, line: 3.5 });
    t.setPosition(8, 2);
    return scene.add.container(x, y, [g, t]);
}

// 對話框：spiky 為怒吼爆炸框；tail 是尾巴指向的位置
function bubble(scene, { x, y, text, sub, size = 20, spiky = false, tail }) {
    const t = label(scene, 0, sub ? -10 : 0, text, size, spiky ? Art.C.redD : Art.C.ink);
    const parts = [t];
    let h = t.height;
    if (sub) {
        const s = label(scene, 0, t.height / 2 - 6, sub, 20, Art.C.red);
        parts.push(s);
        h += 22;
    }
    const rx = t.width / 2 + (spiky ? 24 : 20), ry = h / 2 + (spiky ? 18 : 12);
    const pts = [];
    const n = spiky ? 36 : 48;
    for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, k = spiky ? (i % 2 ? 0.9 : 1.1 + (i % 3) * 0.05) : 1;
        // 超橢圓：比正橢圓更貼合方塊字
        const c = Math.cos(a), s = Math.sin(a), e = 0.72;
        pts.push({ x: Math.sign(c) * Math.abs(c) ** e * rx * k, y: Math.sign(s) * Math.abs(s) ** e * ry * k });
    }
    const g = scene.add.graphics();
    const tri = () => {
        if (!tail) return null;
        const dx = tail[0] - x, dy = tail[1] - y, d = Math.hypot(dx, dy) || 1;
        const nx = -dy / d * 12, ny = dx / d * 12, bx = dx / d * ry * 0.55, by = dy / d * ry * 0.55;
        return [{ x: bx + nx, y: by + ny }, { x: dx, y: dy }, { x: bx - nx, y: by - ny }];
    };
    const tp = tri();
    g.lineStyle(9, INK, 1);
    if (tp) g.strokePoints(tp, true, true);
    g.strokePoints(pts, true, true);
    g.fillStyle(spiky ? hex('#fff0a8') : 0xffffff, 1);
    if (tp) g.fillPoints(tp, true);
    g.fillPoints(pts, true);
    return scene.add.container(x, y, [g, ...parts]);
}

function button(scene, x, y, w, h, text, fill, onTap, size = 24) {
    const g = inkBox(scene, -w / 2, -h / 2, w, h, fill, { r: 14, shadow: 6, line: 5 });
    const t = label(scene, 0, 0, text, size, fill === Art.C.red ? '#ffffff' : Art.C.ink);
    const c = scene.add.container(x, y, [g, t]).setSize(w, h).setInteractive({ useHandCursor: true });
    c.label = t;
    c.on('pointerdown', () => c.setScale(0.95));
    c.on('pointerout', () => c.setScale(1));
    c.on('pointerup', (p, lx, ly, ev) => {
        ev.stopPropagation();
        c.setScale(1);
        audioEngine.playUiClick();
        onTap();
    });
    return c;
}

function muteButton(scene, x, y) {
    const c = scene.add.container(x, y).setSize(48, 48).setInteractive({ useHandCursor: true }).setDepth(90);
    const draw = () => {
        c.removeAll(true);
        const g = scene.add.graphics();
        g.fillStyle(hex(Art.C.cream), 1).fillCircle(0, 0, 18).lineStyle(4, INK, 1).strokeCircle(0, 0, 18);
        g.fillStyle(INK, 1).fillRect(-10, -4, 6, 8).fillTriangle(-7, 0, 2, -9, 2, 9);
        if (audioEngine.isMuted()) g.lineStyle(4, hex(Art.C.red), 1).lineBetween(-11, 11, 11, -11);
        else { g.lineStyle(3, INK, 1); g.beginPath(); g.arc(2, 0, 8, -0.9, 0.9); g.strokePath(); }
        c.add(g);
    };
    draw();
    c.on('pointerdown', (p, lx, ly, ev) => ev.stopPropagation());
    c.on('pointerup', (p, lx, ly, ev) => { ev.stopPropagation(); audioEngine.init(); audioEngine.toggleMute(); draw(); });
    return c;
}

function pop(scene, obj, from = 0.5, duration = 220) {
    obj.setScale(from).setAlpha(0);
    scene.tweens.add({ targets: obj, scale: 1, alpha: 1, duration, ease: 'Back.easeOut' });
    return obj;
}
