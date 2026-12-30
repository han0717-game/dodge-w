// ----------------------------------------------------------------------------
// SCENE G: NEWS EPILOGUE SCENE（後續：男子上了新聞＆被警察要求到案說明）
// ----------------------------------------------------------------------------
class NewsScene extends Phaser.Scene {
    constructor() {
        super({ key: 'NewsScene' });
    }

    create(data) {
        setupView(this);
        const W = GAME_W;
        const H = GAME_H;
        this.leaving = false;
        this.autoToResult = !data || data.autoToResult !== false;

        this.cameras.main.fadeIn(360, 15, 23, 42);

        // 1. 派出所筆錄現場插畫背景
        const bg = addArtImage(this, 'news-police', 0);
        kenBurns(this, bg, { x: 260, y: 420 }, 1.04, 10000, true);

        // 上下新聞框壓暗襯托
        this.add.image(W / 2, 0, shadeKey(this, '15,23,42', 0.78, 0)).setOrigin(0.5, 0).setDisplaySize(W, 130).setDepth(5);
        this.add.image(W / 2, H, shadeKey(this, '15,23,42', 0, 0.96)).setOrigin(0.5, 1).setDisplaySize(W, 380).setDepth(5);

        // 2. 電視新聞 LIVE 抬頭框
        const liveDot = addPillBadge(this, 114, 34, '🔴 LIVE｜晚間社會新聞', {
            fill: 0xc8102e, color: '#ffffff', fontSize: '12.5px', padX: 14, padY: 5, depth: 20
        });
        this.tweens.add({ targets: liveDot, alpha: 0.75, duration: 650, yoyo: true, repeat: -1 });

        addPillBadge(this, W - 92, 34, '📺 警方到案說明', {
            fill: 0x1e3a8a, color: '#fef08a', fontSize: '11.5px', padX: 12, padY: 5, depth: 20
        });

        // 當事人保護馬賽克標籤（對準右側男子胸部下方、不擋臉部與監視器框）
        addPillBadge(this, 372, 616, '當事人畫面已馬賽克處理', {
            fill: 0x0f172a, alpha: 0.88, color: '#94a3b8', fontSize: '10.5px', padX: 10, padY: 3, depth: 18
        });

        // 員警台詞氣泡（對準左側員警頭肩右上方留白處，避開上方派出所招牌與右側監視器）
        const pBubble = this.add.container(258, 224).setDepth(19).setAlpha(0);
        const pbTxt = this.add.text(0, 0, '請你到派出所\n配合做筆錄說明！', {
            fontFamily: FONT_UI, fontSize: '13px', fontStyle: 'bold', color: '#0f172a', align: 'center'
        }).setOrigin(0.5);
        const pbGfx = this.add.graphics();
        drawSpeechBubble(pbGfx, pbTxt.width + 24, pbTxt.height + 16, {
            fill: 0xffffff, stroke: 0x1e3a8a, strokeW: 2.5, radius: 14, tailDir: 'down', tailX: -48
        });
        pBubble.add([pbGfx, pbTxt]);

        // 3. 底部新聞快報標題卡（Chyron）
        const cardTop = 640;
        drawGlassPanel(this, 16, cardTop, W - 32, 248, {
            fill: 0x0f172a, alpha: 0.94, radius: 20, borderColor: 0xef4444, borderAlpha: 0.45, depth: 20
        });

        addPillBadge(this, 88, cardTop, '新聞後續快訊', {
            fill: 0xc8102e, color: '#ffc72c', fontSize: '12px', padX: 14, padY: 4, depth: 23
        });

        this.add.text(32, cardTop + 34, '不滿清潔垃圾桶狂丟飲料！男子上新聞被警通知到案', {
            fontFamily: FONT_TITLE, fontSize: '18.5px', fontStyle: 'bold', color: '#ffc72c'
        }).setOrigin(0, 0.5).setDepth(22);

        const bodyFont = `500 13.5px ${FONT_UI}`;
        this.add.text(32, cardTop + 94, wrapCJK(
            '畫面曝光登上各大新聞版面！該名白衣男子僅因店員清潔垃圾桶時聽不清回了一聲「蛤？」便暴怒砸飲料，事後轄區警方已正式通知男子到派出所製作筆錄、到案說明釐清責任。',
            bodyFont, W - 64
        ), {
            fontFamily: FONT_UI, fontSize: '13.5px', color: '#e2e8f0', lineSpacing: 5
        }).setOrigin(0, 0.5).setDepth(22);

        // 重播新聞/員警配音按鈕 + 操作按鈕
        const btnReplayVoice = createModernButton(this, W / 2, cardTop + 162, W - 64, 42, '🔊 重播新聞主播＆警方通知音檔', {
            fill: 0x1e3a8a, color: '#fef08a', fontSize: '14px', radius: 12, depth: 24
        });
        btnReplayVoice.on('pointerup', () => this.playNewsAudioSequence());

        const thirdW = (W - 64 - 16) / 3;
        const btnRowY = cardTop + 216;
        let autoSec = 10;

        const goResult = () => {
            if (this.leaving) return;
            this.leaving = true;
            if (this.autoResultTimer) { this.autoResultTimer.remove(); this.autoResultTimer = null; }
            if (this.summonsTimer) { this.summonsTimer.remove(); this.summonsTimer = null; }
            audioEngine.stopVoice();
            audioEngine.playUiClick();
            this.scene.start('ResultScene');
        };

        const backLabel = this.autoToResult ? `📊 前往結算 (${autoSec}s)` : '🔙 回結算';
        const btnBack = createModernButton(this, 32 + thirdW / 2, btnRowY, thirdW, 44, backLabel, {
            fill: this.autoToResult ? 0xc8102e : 0x334155, color: '#f8fafc', fontSize: '13.5px', radius: 12, depth: 24
        });
        btnBack.on('pointerup', goResult);

        if (this.autoToResult) {
            this.autoResultTimer = this.time.addEvent({
                delay: 1000,
                repeat: 9,
                callback: () => {
                    if (this.leaving) return;
                    autoSec--;
                    if (autoSec <= 0) {
                        goResult();
                    } else if (btnBack.label) {
                        btnBack.label.setText(`📊 前往結算 (${autoSec}s)`);
                    }
                }
            });
        }

        const btnRetry = createModernButton(this, 32 + thirdW + 8 + thirdW / 2, btnRowY, thirdW, 44, '🔄 再戰一局', {
            fill: 0xffc72c, color: '#0f172a', fontSize: '14px', radius: 12, depth: 24
        });
        btnRetry.on('pointerup', () => {
            if (this.leaving) return;
            this.leaving = true;
            if (this.autoResultTimer) { this.autoResultTimer.remove(); this.autoResultTimer = null; }
            if (this.summonsTimer) { this.summonsTimer.remove(); this.summonsTimer = null; }
            audioEngine.stopVoice();
            audioEngine.playUiClick();
            this.scene.start('PlayScene');
        });

        const btnCover = createModernButton(this, W - 32 - thirdW / 2, btnRowY, thirdW, 44, '🏠 回封面', {
            fill: 0x1e293b, color: '#cbd5e1', fontSize: '14px', radius: 12, depth: 24
        });
        btnCover.on('pointerup', () => {
            if (this.leaving) return;
            this.leaving = true;
            if (this.autoResultTimer) { this.autoResultTimer.remove(); this.autoResultTimer = null; }
            if (this.summonsTimer) { this.summonsTimer.remove(); this.summonsTimer = null; }
            audioEngine.stopVoice();
            audioEngine.playUiClick();
            this.scene.start('CoverScene');
        });

        // 4. 電視底部跑馬燈
        this.add.rectangle(W / 2, H - 22, W, 44, 0x991b1b, 0.96).setDepth(28);
        const ticker = this.add.text(W + 20, H - 22, '【社會快訊】只因店員清垃圾聽不清問一句「蛤？」  男子暴怒狂丟飲料畫面瘋傳上新聞  警方要求到案說明⋯⋯', {
            fontFamily: FONT_UI, fontSize: '13.5px', fontStyle: 'bold', color: '#fef08a'
        }).setOrigin(0, 0.5).setDepth(29);
        this.tweens.add({
            targets: ticker,
            x: -ticker.width - 60,
            duration: 12000,
            repeat: -1
        });

        this.pBubble = pBubble;
        this.summonsTimer = null;
        this.playNewsAudioSequence();
    }

    playNewsAudioSequence() {
        if (this.summonsTimer) {
            this.summonsTimer.remove();
            this.summonsTimer = null;
        }
        this.pBubble.setAlpha(0).setScale(0.6);
        audioEngine.playNewsAnchor();

        this.summonsTimer = this.time.delayedCall(6200, () => {
            if (this.leaving || !this.sys.isActive()) return;
            audioEngine.playPoliceSummons();
            this.tweens.add({
                targets: this.pBubble,
                scale: 1,
                alpha: 1,
                duration: 280,
                ease: 'Back.easeOut'
            });
        });
    }
}
