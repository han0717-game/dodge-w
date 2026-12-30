// ----------------------------------------------------------------------------
// SCENE F1: AFTERMATH CUTSCENE（店員被支開 → 50歲女店長阿姨彎腰送W飲料 → 怒喊兩個垃圾桶別再用 → 自動播新聞）
// ----------------------------------------------------------------------------
class AftermathScene extends Phaser.Scene {
    constructor() {
        super({ key: 'AftermathScene' });
    }

    create() {
        setupView(this);
        const W = GAME_W;
        const H = GAME_H;
        this.leaving = false;
        this.cameras.main.fadeIn(320, 15, 23, 42);

        // 上半部寫實善後舞台（參考現場位置：左為父女入座，右前為50歲女店經理彎腰向左遞飲料，後方男店員退場）
        const bg = this.add.image(W / 2, 72, 'result-aftermath').setOrigin(0.5, 0).setDepth(0);
        bg.setScale(W / bg.width);

        this.add.image(W / 2, 0, shadeKey(this, '15,23,42', 0.96, 0)).setOrigin(0.5, 0).setDisplaySize(W, 136).setDepth(2);
        this.add.image(W / 2, 635, shadeKey(this, '15,23,42', 0, 0.98)).setOrigin(0.5, 1).setDisplaySize(W, 110).setDepth(2);
        this.add.rectangle(W / 2, H, W, H - 620, 0x0f172a, 1).setOrigin(0.5, 1).setDepth(1);

        addPillBadge(this, W / 2, 34, '💦 店員直接被支開！50歲女店經理連忙彎腰送飲料！', {
            fill: 0xc8102e, color: '#ffffff', fontSize: '12.5px', padX: 14, padY: 5, depth: 15
        });

        addPillBadge(this, 266, 286, '↖ 男店員已被店經理支開退場', {
            fill: 0x0f172a, alpha: 0.84, color: '#cbd5e1', fontSize: '10.5px', padX: 10, padY: 3, depth: 12
        });

        // 50歲女店經理阿姨（站桌右側向左彎腰鞠躬，遞出白色 W 紙杯飲料）
        if (this.textures.exists('manager-bow')) {
            const mgr = this.add.image(344, 566, 'manager-bow').setOrigin(0.5, 0.92).setDepth(8);
            const mgrScale = 300 / mgr.height;
            mgr.setScale(mgrScale);
            this.tweens.add({
                targets: mgr,
                angle: -9,
                scaleY: mgrScale * 0.93,
                duration: 520,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut'
            });
        }

        // 對話氣泡與實機配音順序
        this.mgrBubble = this.add.container(364, 218).setDepth(16).setAlpha(0);
        const mTxt = this.add.text(0, 0, '真的很不好意思，\n這杯飲料請你們喝。', {
            fontFamily: FONT_UI, fontSize: '12.5px', fontStyle: 'bold', color: '#0f172a', align: 'center'
        }).setOrigin(0.5);
        const mGfx = this.add.graphics();
        drawSpeechBubble(mGfx, mTxt.width + 20, mTxt.height + 14, {
            fill: 0xffffff, stroke: 0x0f172a, strokeW: 2.2, radius: 12, tailDir: 'down', tailX: -12
        });
        this.mgrBubble.add([mGfx, mTxt]);

        this.dadBubble = this.add.container(140, 128).setDepth(16).setAlpha(0);
        const dTxt = this.add.text(0, 0, '兩個垃圾桶都別再那邊用！', {
            fontFamily: FONT_UI, fontSize: '12.5px', fontStyle: 'bold', color: '#991b1b', align: 'center'
        }).setOrigin(0.5);
        const dGfx = this.add.graphics();
        drawSpeechBubble(dGfx, dTxt.width + 20, dTxt.height + 14, {
            fill: 0xfef08a, stroke: 0xc8102e, strokeW: 2.2, radius: 12, tailDir: 'down', tailX: -48
        });
        this.dadBubble.add([dGfx, dTxt]);

        // 下方字幕劇情卡＋自動銜接新聞倒數
        const cardTop = 640;
        drawGlassPanel(this, 18, cardTop, W - 36, 294, {
            fill: 0x0f172a, alpha: 0.96, radius: 22, borderColor: 0xffc72c, borderAlpha: 0.3, depth: 20
        });

        addPillBadge(this, 102, cardTop, '善後現場還原', {
            fill: 0xf59e0b, color: '#0f172a', fontSize: '12px', padX: 14, padY: 4, depth: 23
        });

        this.subTitle = this.add.text(36, cardTop + 36, '50歲女店經理頻頻彎腰賠不是，並拿白色 W 飲料請客…', {
            fontFamily: FONT_TITLE, fontSize: '15.5px', fontStyle: 'bold', color: '#ffc72c'
        }).setOrigin(0, 0.5).setDepth(22);

        this.subBody = this.add.text(36, cardTop + 98, wrapCJK(
            '男店員第一時間就被支開退場；店經理向坐在垃圾桶旁的父女一直彎腰道歉：「真的很不好意思，這杯飲料請你們喝。」白衣男子仍火氣未消怒吼：「兩個垃圾桶都別再那邊用！」',
            `500 13.5px ${FONT_UI}`, W - 72
        ), {
            fontFamily: FONT_UI, fontSize: '13.5px', color: '#e2e8f0', lineSpacing: 5
        }).setOrigin(0, 0.5).setDepth(22);

        let secLeft = 6;
        const goNews = () => {
            if (this.leaving) return;
            this.leaving = true;
            if (this.countdownTimer) { this.countdownTimer.remove(); this.countdownTimer = null; }
            audioEngine.stopVoice();
            audioEngine.playUiClick();
            this.scene.start('NewsScene', { autoToResult: true });
        };

        const btnNews = createModernButton(this, W / 2, cardTop + 210, W - 72, 48, `📺 結束後自動播放新聞畫面（${secLeft}s ▶）`, {
            fill: 0xc8102e, color: '#ffffff', fontSize: '15.5px', radius: 14, border: 1.5, borderColor: 0xffc72c, borderAlpha: 0.8, depth: 25
        });
        btnNews.on('pointerup', goNews);

        const skipTxt = this.add.text(W / 2, cardTop + 260, '播畢善後對話後將自動播放後續新聞 → 最後再進入結算', {
            fontFamily: FONT_UI, fontSize: '11.5px', color: '#94a3b8'
        }).setOrigin(0.5).setDepth(22);
        this.tweens.add({ targets: skipTxt, alpha: 0.6, duration: 700, yoyo: true, repeat: -1 });

        this.time.delayedCall(250, () => {
            if (this.leaving) return;
            audioEngine.playManagerSorry();
            this.tweens.add({ targets: this.mgrBubble, scale: 1, alpha: 1, duration: 240, ease: 'Back.easeOut' });
        });
        this.time.delayedCall(3100, () => {
            if (this.leaving) return;
            audioEngine.playDadBanBins();
            this.subTitle.setText('白衣男怒嗆：「兩個垃圾桶都別再那邊用！」');
            this.tweens.add({ targets: this.dadBubble, scale: 1, alpha: 1, duration: 240, ease: 'Back.easeOut' });
        });

        this.countdownTimer = this.time.addEvent({
            delay: 1000,
            repeat: 5,
            callback: () => {
                if (this.leaving) return;
                secLeft--;
                if (secLeft <= 0) {
                    goNews();
                } else if (btnNews.label) {
                    btnNews.label.setText(`📺 結束後自動播放新聞畫面（${secLeft}s ▶）`);
                }
            }
        });
    }
}
