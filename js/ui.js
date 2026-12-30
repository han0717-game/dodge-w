/** 共用介面元件：深藍半透明面板、膠囊標籤、對話框（540x960 邏輯座標） */
const FONT_UI = FONT;

const IMAGES = {
    'cover': 'cover.jpg', 'bg-play': 'bg_play.jpg', 'throw': 'throw.jpg', 'news-photo': 'news_photo.jpg',
    'story1': 'story1.jpg', 'story2': 'story2.jpg', 'story3': 'story3.jpg', 'story4': 'story4.jpg',
    'ending1': 'ending1.jpg', 'ending2': 'ending2.jpg',
    'dad-idle': 'dad_idle.png', 'dad-throw': 'dad_throw.png', 'clerk': 'clerk.png', 'clerk-wet': 'clerk_wet.png',
    'tea': 'tea.png', 'puddle': 'puddle.png'
};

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

function label(scene, x, y, text, size, color = '#f8fafc', opts = {}) {
    const t = scene.add.text(x, y, text, {
        fontFamily: FONT, fontSize: `${size}px`, fontStyle: opts.weight || '900', color, align: opts.align || 'center',
        lineSpacing: opts.lineSpacing ?? 4, resolution: RENDER_SCALE, padding: { x: 4, y: 4 }
    }).setOrigin(opts.ox ?? 0.5, opts.oy ?? 0.5).setDepth(opts.depth ?? 0);
    if (opts.shadow !== false) t.setShadow(0, 2, 'rgba(2,6,23,0.75)', opts.blur ?? 6);
    return t;
}

function bubble(scene, { x, y, text, sub, size = 20, angry = false, tailX = 0 }) {
    const color = angry ? '#991b1b' : '#0f172a';
    const t = label(scene, 0, sub ? -11 : 0, text, size, color, { shadow: false });
    const parts = [t];
    let h = t.height + 18;
    if (sub) { parts.push(label(scene, 0, t.height / 2, sub, 18, '#c8102e', { shadow: false })); h += 22; }
    const g = scene.add.graphics();
    drawSpeechBubble(g, t.width + 34, h, { fill: angry ? 0xfef08a : 0xffffff, stroke: angry ? 0xc8102e : 0x0f172a, strokeW: 3, tailDir: 'down', tailX });
    return scene.add.container(x, y, [g, ...parts]);
}

function button(scene, x, y, w, h, text, onTap, opts = {}) {
    const b = createModernButton(scene, x, y, w, h, text, opts);
    b.label = b.list[1];
    b.on('pointerup', (p, lx, ly, ev) => { ev.stopPropagation(); audioEngine.playUiClick(); onTap(); });
    return b;
}

function muteButton(scene, x, y) {
    const c = scene.add.container(x, y).setSize(48, 48).setInteractive({ useHandCursor: true }).setDepth(90);
    const draw = () => {
        c.removeAll(true);
        const g = scene.add.graphics();
        g.fillStyle(0x0f172a, 0.75).fillCircle(0, 0, 19).lineStyle(1.5, 0xffffff, 0.35).strokeCircle(0, 0, 19);
        g.fillStyle(0xf8fafc, 1).fillRect(-10, -4, 6, 8).fillTriangle(-7, 0, 2, -9, 2, 9);
        if (audioEngine.isMuted()) g.lineStyle(3.5, 0xef4444, 1).lineBetween(-11, 11, 11, -11);
        else { g.lineStyle(2.5, 0xf8fafc, 1); g.beginPath(); g.arc(2, 0, 8, -0.9, 0.9); g.strokePath(); }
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

// 茶滴與被砸中時的茶色暈邊
function makeFxTextures(scene) {
    const make = (key, w, h, draw) => {
        if (scene.textures.exists(key)) return;
        const t = scene.textures.createCanvas(key, w, h);
        draw(t.getContext());
        t.refresh();
    };
    make('fx-drop', 24, 24, c => {
        const g = c.createRadialGradient(9, 8, 1, 12, 12, 11);
        g.addColorStop(0, 'rgba(255,214,140,0.95)');
        g.addColorStop(0.45, 'rgba(190,104,28,0.9)');
        g.addColorStop(1, 'rgba(120,58,15,0)');
        c.fillStyle = g;
        c.fillRect(0, 0, 24, 24);
    });
    make('fx-vignette', 270, 480, c => {
        const g = c.createRadialGradient(135, 240, 90, 135, 240, 290);
        g.addColorStop(0, 'rgba(150,70,12,0)');
        g.addColorStop(1, 'rgba(150,70,12,0.95)');
        c.fillStyle = g;
        c.fillRect(0, 0, 270, 480);
    });
}
