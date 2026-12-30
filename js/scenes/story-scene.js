// ----------------------------------------------------------------------------
// SCENE C: STORY SCENE（四章寫實劇情：店員先「蛤？」一聲 → 對方被挑釁 → 開始丟東西）
// 第一次遊玩必須看完，看過一次之後左上角會出現「跳過劇情」按鈕
// ----------------------------------------------------------------------------
const StoryProgress = {
    KEY: 'dodgeW.storySeen',
    seenThisSession: false,

    isSeen() {
        if (this.seenThisSession) return true;
        try { return localStorage.getItem(this.KEY) === '1'; }
        catch (e) { return false; }
    },

    markSeen() {
        this.seenThisSession = true;
        try { localStorage.setItem(this.KEY, '1'); }
        catch (e) { }
    }
};

class StoryScene extends Phaser.Scene {
    constructor() {
        super({ key: 'StoryScene' });
    }

    create() {
        setupView(this);
        const W = GAME_W;
        const H = GAME_H;
        this.cameras.main.fadeIn(360, 15, 23, 42);

        this.slides = STORY_SLIDES;
        this.currentSlideIndex = 0;
        this.typing = false;
        this.leaving = false;
        this.typeTimer = null;
        this.pendingCue = null;
        this.cueAt = 0;

        // 兩層寫實劇照交替淡入
        this.bgFront = addArtImage(this, this.slides[0].img, 1);
        this.bgBack = addArtImage(this, this.slides[0].img, 0);

        this.add.image(W / 2, H, shadeKey(this, '15,23,42', 0, 0.88)).setOrigin(0.5, 1).setDisplaySize(W, 300).setDepth(10);
        this.flashRect = this.add.rectangle(W / 2, H / 2, W, H, 0xffffff, 1).setAlpha(0).setDepth(14);

        // 浮動台詞強調泡泡（用來強調「蛤？！」與「覺得被挑釁！」）
        this.callout = this.add.container(W / 2, 235).setDepth(24).setAlpha(0);
        this.calloutGfx = this.add.graphics();
        this.calloutTxt = this.add.text(0, 0, '', {
            fontFamily: FONT_TITLE, fontSize: '34px', fontStyle: 'bold', color: '#0f172a', align: 'center'
        }).setOrigin(0.5);
        this.callout.add([this.calloutGfx, this.calloutTxt]);

        // 現代玻璃質感旁白對話框
        this.boxX = 18;
        this.boxY = H - 208;
        this.boxW = W - 36;
        this.boxH = 184;
        drawGlassPanel(this, this.boxX, this.boxY, this.boxW, this.boxH, {
            fill: 0x0f172a, alpha: 0.92, radius: 22, borderColor: 0xffffff, borderAlpha: 0.18, depth: 20
        });

        this.storyTxt = this.add.text(this.boxX + 22, this.boxY + 34, '', {
            fontFamily: FONT_UI,
            fontSize: '16.5px',
            fontStyle: 'bold',
            color: '#f8fafc',
            lineSpacing: 10
        }).setDepth(22);

        this.nextPrompt = this.add.text(this.boxX + this.boxW - 22, this.boxY + this.boxH - 22, '點擊繼續 ▶', {
            fontFamily: FONT_UI,
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#ffc72c'
        }).setOrigin(1, 0.5).setDepth(22);

        this.tweens.add({ targets: this.nextPrompt, alpha: 0.4, duration: 550, yoyo: true, repeat: -1 });

        // 進度圓點
        this.progressDots = this.slides.map((_, i) =>
            this.add.circle(this.boxX + 28 + i * 18, this.boxY + this.boxH - 22, 5, 0xffc72c, 1).setDepth(22)
        );

        this.chapterTag = null;

        // 看過一次後才顯示「跳過劇情」
        if (StoryProgress.isSeen()) {
            const skipBtn = createModernButton(this, 76, 46, 114, 38, '跳過劇情 ⏭', {
                fill: 0x1e293b, color: '#e2e8f0', fontSize: '13px', radius: 19, border: 1.5, borderAlpha: 0.35, depth: 30
            });
            skipBtn.on('pointerup', (pointer, lx, ly, event) => {
                if (event) event.stopPropagation();
                if (this.leaving) return;
                this.leaving = true;
                if (this.typeTimer) { this.typeTimer.remove(); this.typeTimer = null; }
                audioEngine.playUiClick();
                this.scene.start('SelectShiftScene');
            });
        }

        this.showSlide(0);

        this.input.on('pointerup', (pointer) => {
            if (this.leaving) return;
            const wp = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
            if (StoryProgress.isSeen() && wp.x < 145 && wp.y < 80) return;
            audioEngine.playUiClick();
            if (this.typing) {
                this.finishTyping();
                return;
            }
            this.currentSlideIndex++;
            if (this.currentSlideIndex < this.slides.length) {
                this.showSlide(this.currentSlideIndex);
            } else {
                this.leaving = true;
                StoryProgress.markSeen();
                this.scene.start('SelectShiftScene');
            }
        });
    }

    showSlide(idx) {
        const s = this.slides[idx];

        const incoming = this.bgBack;
        this.bgBack = this.bgFront;
        this.bgFront = incoming;
        incoming.setTexture(s.img);
        fitCover(incoming);
        incoming.setDepth(1).setAlpha(idx === 0 ? 1 : 0);
        this.bgBack.setDepth(0);
        kenBurns(this, incoming, s.focus, 1.065, 6500);
        if (idx > 0) {
            this.tweens.add({ targets: incoming, alpha: 1, duration: 420 });
        }

        this.tweens.killTweensOf(this.callout);
        this.callout.setAlpha(0);

        if (this.chapterTag) this.chapterTag.destroy();
        this.chapterTag = addPillBadge(this, 0, this.boxY, s.title, {
            fill: idx === 2 || idx === 3 ? 0xc8102e : 0x1e293b,
            color: idx === 2 || idx === 3 ? '#ffc72c' : '#f8fafc',
            fontSize: '13.5px',
            padX: 14,
            padY: 5,
            borderColor: 0xffffff,
            borderAlpha: 0.25,
            depth: 23
        });
        this.chapterTag.x = this.boxX + 18 + this.chapterTag.boxW / 2;

        this.progressDots.forEach((dot, i) => {
            dot.setFillStyle(i === idx ? 0xffc72c : 0x475569, 1);
            dot.setScale(i === idx ? 1.2 : 1);
        });
        this.nextPrompt.setText(idx === this.slides.length - 1 ? '點擊挑選值班時段 ▶' : '點擊繼續 ▶');

        this.pendingCue = s.cue || null;
        this.cueAt = s.cue ? s.text.indexOf(s.cue.match) + s.cue.match.length : 0;
        this.typeText(s.text);
    }

    triggerCue() {
        const c = this.pendingCue;
        if (!c) return;
        this.pendingCue = null;

        if (c.action === 'huh') {
            audioEngine.playHuhVoice();
            this.showCallout('「蛤？！」', {
                x: 205, y: 205, w: 170, h: 74, fill: 0xffffff, color: '#0f172a', stroke: 0x0f172a, fontSize: '36px', tailDir: 'down', tailX: 25
            });
            this.tweens.add({ targets: this.bgFront, scale: this.bgFront.scale * 1.045, duration: 220, ease: 'Back.easeOut' });
        } else if (c.action === 'rage') {
            audioEngine.playProvokedSting();
            this.cameras.main.shake(220, 0.008);
            this.flashRect.setFillStyle(0xef4444, 1).setAlpha(0.22);
            this.tweens.add({ targets: this.flashRect, alpha: 0, duration: 300 });
            this.showCallout('💢 覺得被挑釁！\n「兩個垃圾桶都別給我用！」', {
                x: GAME_W / 2, y: 178, w: 350, h: 86, fill: 0xfef08a, color: '#991b1b', stroke: 0xc8102e, fontSize: '20px', tailDir: 'down', tailX: 0
            });
        }
    }

    showCallout(text, opts) {
        this.tweens.killTweensOf(this.callout);
        this.callout.setPosition(opts.x, opts.y).setScale(0.45).setAlpha(0);
        drawSpeechBubble(this.calloutGfx, opts.w, opts.h, {
            fill: opts.fill, stroke: opts.stroke, strokeW: 3, tailDir: opts.tailDir, tailX: opts.tailX
        });
        this.calloutTxt.setText(text).setColor(opts.color).setFontSize(opts.fontSize);
        this.tweens.add({
            targets: this.callout,
            scale: 1,
            alpha: 1,
            duration: 240,
            ease: 'Back.easeOut'
        });
    }

    typeText(fullText) {
        if (this.typeTimer) this.typeTimer.remove();
        this.fullText = fullText;
        this.typedLen = 0;
        this.typing = true;
        this.storyTxt.setText('');
        this.nextPrompt.setVisible(false);
        this.typeTimer = this.time.addEvent({
            delay: 28,
            loop: true,
            callback: () => {
                this.typedLen++;
                this.storyTxt.setText(this.fullText.slice(0, this.typedLen));
                if (this.pendingCue && this.typedLen >= this.cueAt) this.triggerCue();
                if (this.typedLen >= this.fullText.length) this.finishTyping();
            }
        });
    }

    finishTyping() {
        if (this.typeTimer) {
            this.typeTimer.remove();
            this.typeTimer = null;
        }
        this.storyTxt.setText(this.fullText);
        this.typing = false;
        this.nextPrompt.setVisible(true);
        this.triggerCue();
    }
}
