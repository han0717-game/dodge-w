// ----------------------------------------------------------------------------
// SCENE C: STORY SCENE（父女垃圾桶旁吃東西 → 男店員壓垃圾 → 嫌臭開嗆 → 「蛤？」挑釁）
// ----------------------------------------------------------------------------
const StoryProgress = {
    KEY: 'dodgeW.storySeen.v2',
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

        this.bgFront = addArtImage(this, this.slides[0].img, 1);
        this.bgBack = addArtImage(this, this.slides[0].img, 0);

        this.add.image(W / 2, H, shadeKey(this, '15,23,42', 0, 0.88)).setOrigin(0.5, 1).setDisplaySize(W, 300).setDepth(10);
        this.flashRect = this.add.rectangle(W / 2, H / 2, W, H, 0xffffff, 1).setAlpha(0).setDepth(14);

        this.callout = this.add.container(W / 2, 160).setDepth(24).setAlpha(0);
        this.calloutGfx = this.add.graphics();
        this.calloutTxt = this.add.text(0, 0, '', {
            fontFamily: FONT_TITLE, fontSize: '28px', fontStyle: 'bold', color: '#0f172a', align: 'center'
        }).setOrigin(0.5);
        this.callout.add([this.calloutGfx, this.calloutTxt]);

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

        this.progressDots = this.slides.map((_, i) =>
            this.add.circle(this.boxX + 28 + i * 18, this.boxY + this.boxH - 22, 5, 0xffc72c, 1).setDepth(22)
        );

        this.chapterTag = null;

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
        kenBurns(this, incoming, s.focus, 1.06, 6500);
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

        if (c.action === 'smell') {
            audioEngine.playProvokedSting('很臭！我在吃東西！');
            this.cameras.main.shake(180, 0.006);
            // 氣泡擺在白衣男頭頂上方的牆面留白處，不遮臉
            this.showCallout('🗯️ 「很臭！我在吃東西！」', {
                x: 215, y: 98, w: 300, h: 66, fill: 0xfef08a, color: '#991b1b', stroke: 0xc8102e, fontSize: '20px', tailDir: 'down', tailX: 0
            });
        } else if (c.action === 'huh') {
            audioEngine.playHuhVoice();
            this.flashRect.setFillStyle(0xffffff, 1).setAlpha(0.16);
            this.tweens.add({ targets: this.flashRect, alpha: 0, duration: 240 });
            // 氣泡置於男店員頭頂正上方留白牆面（頭頂在 y≈284，氣泡在 y=175 絕不遮臉與帽子）
            this.showCallout('「蛤？！」', {
                x: 348, y: 175, w: 168, h: 72, fill: 0xffffff, color: '#0f172a', stroke: 0x0f172a, fontSize: '34px', tailDir: 'down', tailX: 6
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
