/** 滿版照片＋下方文字面板的劇情頁，開場與結局共用 */
class PagesScene extends Phaser.Scene {
    init() { this.idx = -1; this.leaving = false; this.typing = null; this.autoTimer = null; this.extras = []; }

    create() {
        setupView(this);
        const W = GAME_W, H = GAME_H;
        this.cameras.main.fadeIn(280, 15, 23, 42);
        this.back = addArtImage(this, this.cfg.pages[0].img, 0);
        this.front = addArtImage(this, this.cfg.pages[0].img, 1);
        this.add.image(W / 2, H, shadeKey(this, '15,23,42', 0, 0.85)).setOrigin(0.5, 1).setDisplaySize(W, 330).setDepth(10);
        [this.panel] = drawGlassPanel(this, 18, H - 206, W - 36, 184, { radius: 22, alpha: 0.92, depth: 20 });
        this.body = label(this, 38, H - 176, '', 19, '#f8fafc', { ox: 0, oy: 0, align: 'left', lineSpacing: 7, depth: 22 });
        this.dots = this.cfg.pages.map((p, i) => this.add.circle(48 + i * 18, H - 44, 5, 0x475569).setDepth(22));
        this.prompt = label(this, W - 38, H - 45, '', 15, '#ffc72c', { ox: 1, depth: 22 });
        this.tweens.add({ targets: this.prompt, alpha: 0.4, duration: 550, yoyo: true, repeat: -1 });
        // 沒看完過就不能跳過；完整看過一次後才出現跳過按鈕
        if (Store.get(this.cfg.seenKey)) {
            button(this, 78, 36, 116, 40, this.cfg.skipText, () => this.leave(), {
                fill: 0x1e293b, color: '#e2e8f0', fontSize: '14px', radius: 20, shine: 0.08, depth: 30
            });
        }
        muteButton(this, W - 34, 36);

        const tap = () => (this.typing ? this.finishTyping() : this.next());
        this.input.on('pointerup', tap);
        this.input.keyboard?.on('keydown-ENTER', tap);
        this.input.keyboard?.on('keydown-SPACE', tap);
        this.next();
    }

    next() {
        if (this.leaving) return;
        const { pages, lastText } = this.cfg;
        if (++this.idx >= pages.length) return this.finish();
        const p = pages[this.idx], last = this.idx === pages.length - 1;

        [this.back, this.front] = [this.front, this.back];
        this.back.setDepth(0);
        this.front.setTexture(p.img).setDepth(1);
        fitCover(this.front);
        kenBurns(this, this.front, p.focus, 1.06, 6500);
        if (this.idx) { this.front.setAlpha(0); this.tweens.add({ targets: this.front, alpha: 1, duration: 320 }); }

        this.extras.forEach(o => o.destroy());
        this.extras = [];
        [this.panel, this.body].forEach(o => o.setVisible(!p.article));
        if (p.title) {
            const tag = addPillBadge(this, 0, GAME_H - 206, p.title, {
                fill: p.hot ? 0xc8102e : 0x1e293b, color: p.hot ? '#ffc72c' : '#f8fafc', fontSize: '16px', borderColor: 0xffffff, borderAlpha: 0.25, depth: 23
            });
            tag.x = 36 + tag.boxW / 2;
            this.extras.push(tag);
        }
        if (p.bubble) this.extras.push(pop(this, bubble(this, p.bubble).setDepth(24), 0.45, 260));
        if (p.article) this.showArticle(p.article);

        audioEngine.stopVoice();
        if (p.voice) audioEngine[p.voice]();
        else if (p.chime) audioEngine.playNewsChime();
        if (p.shake) this.cameras.main.shake(220, 0.006);

        this.dots.forEach((d, i) => d.setFillStyle(i === this.idx ? 0xffc72c : 0x475569).setScale(i === this.idx ? 1.2 : 1));
        this.prompt.setText(last ? lastText : '點擊繼續 ▶');
        this.full = p.text || '';
        let n = 0;
        this.body.setText('');
        this.typing = p.article ? null : this.time.addEvent({
            delay: 32, loop: true, callback: () => {
                this.body.setText(this.full.slice(0, ++n));
                if (n >= this.full.length) this.finishTyping();
            }
        });
        this.autoTimer?.remove();
        this.autoTimer = p.hold ? this.time.delayedCall(p.hold, () => this.next()) : null;
    }

    finishTyping() {
        this.typing?.remove();
        this.typing = null;
        this.body.setText(this.full);
    }

    // 網路新聞稿版面：標題、記者、內文、照片、圖說
    showArticle(a) {
        const W = GAME_W, pad = 26, y0 = 72, h = 810;
        const g = this.add.graphics().setDepth(12);
        g.fillStyle(0x0f172a, 1).fillRect(0, 0, W, GAME_H).fillStyle(0xffffff, 1).fillRect(0, y0, W, h);
        const text = (y, str, size, color, weight, lineSpacing) => {
            const t = label(this, pad - 4, y, str, size, color, { ox: 0, oy: 0, align: 'left', shadow: false, depth: 13, weight, lineSpacing });
            t.setWordWrapWidth(W - pad * 2, true);
            this.extras.push(t);
            return t.y + t.height;
        };
        this.extras.push(g);
        let y = text(y0 + 16, a.headline, 34, '#262626', '900', 6);
        y = text(y + 14, a.byline, 16, '#404040', '700', 0);
        y = text(y + 10, a.body, 19, '#262626', '500', 9);
        const w = W - pad * 2, capH = 34, top = y + 14, ph = Math.min(w * 630 / 960, y0 + h - top - capH - 12);
        const img = this.add.image(W / 2, top + ph / 2, a.photo).setDepth(13);
        // 高度不夠時裁上下，不壓扁照片
        const s = w / img.width, cropH = ph / s;
        img.setScale(s).setCrop(0, (img.height - cropH) / 2, img.width, cropH);
        g.fillStyle(0xd4d4d4, 1).fillRect(pad, top + ph, w, capH);
        this.extras.push(img, label(this, pad + 8, top + ph + capH / 2, a.caption, 15, '#262626', { ox: 0, shadow: false, depth: 13, weight: '700' }));
    }

    finish() { this.leave(); }

    leave() {
        if (this.leaving) return;
        this.leaving = true;
        Store.set(this.cfg.seenKey, 1);
        audioEngine.stopVoice();
        this.scene.start(this.cfg.nextScene);
    }
}

class StoryScene extends PagesScene {
    constructor() {
        super('StoryScene');
        this.cfg = { pages: STORY_PAGES, seenKey: 'storySeen', skipText: '跳過劇情', lastText: '點擊開始遊戲 ▶', nextScene: 'PlayScene' };
    }

    // 「蛤？」之後飲料直接砸過來，接著進遊戲
    finish() {
        if (this.leaving) return;
        this.leaving = true;
        Store.set(this.cfg.seenKey, 1);
        this.extras.forEach(o => o.destroy());
        const img = addArtImage(this, 'throw', 50);
        const s = img.scale;
        img.setScale(s * 1.18);
        this.tweens.add({ targets: img, scale: s, duration: 260, ease: 'Cubic.easeOut' });
        this.cameras.main.shake(320, 0.012);
        audioEngine.playProvokedSting();
        this.add.image(GAME_W / 2, 0, shadeKey(this, '15,23,42', 0.85, 0)).setOrigin(0.5, 0).setDisplaySize(GAME_W, 260).setDepth(51);
        pop(this, label(this, GAME_W / 2, 112, '遊戲開始！', 72, '#ffc72c', { depth: 52, blur: 14 }), 1.8, 240);
        this.time.delayedCall(1500, () => this.scene.start('PlayScene'));
    }
}

class EndingScene extends PagesScene {
    constructor() {
        super('EndingScene');
        this.cfg = { pages: ENDING_PAGES, seenKey: 'endingSeen', skipText: '看成績', lastText: '點擊看成績 ▶', nextScene: 'ResultScene' };
    }
}
