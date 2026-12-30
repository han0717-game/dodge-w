// ----------------------------------------------------------------------------
// SCENE F: RESULT SCENE（男的怒喊「兩個垃圾桶都不要再那邊用」＋女店長請喝飲料）
// ----------------------------------------------------------------------------
class ResultScene extends Phaser.Scene {
    constructor() {
        super({ key: 'ResultScene' });
    }

    create() {
        setupView(this);
        const W = GAME_W;
        const H = GAME_H;
        const res = GAME_STATE.lastResult || {
            score: 0,
            survived: false,
            isNewRecord: false,
            shift: ENDLESS_MODE,
            rank: rankFor(0),
            elapsedText: '0.0',
            dodged: 0,
            nearMisses: 0,
            hits: 0,
            maxCombo: 0
        };

        this.leaving = false;
        this.cameras.main.fadeIn(360, 15, 23, 42);

        // 上半部寫實善後插畫舞台（540 x 535）
        const bg = this.add.image(W / 2, 0, 'result-aftermath').setOrigin(0.5, 0).setDepth(0);
        bg.setScale(W / bg.width);

        this.add.image(W / 2, 0, shadeKey(this, '15,23,42', 0.72, 0)).setOrigin(0.5, 0).setDisplaySize(W, 96).setDepth(2);
        this.add.image(W / 2, 540, shadeKey(this, '15,23,42', 0, 0.99)).setOrigin(0.5, 1).setDisplaySize(W, 90).setDepth(2);
        this.add.rectangle(W / 2, H, W, H - 530, 0x0f172a, 1).setOrigin(0.5, 1).setDepth(1);

        // 頂部結論標題
        const headerText = res.survived
            ? '🙇 店員已被支開！店經理一直彎腰道歉送飲料！'
            : '💦 店員直接被支開！店經理連忙彎腰道歉送飲料！';
        addPillBadge(this, W / 2, 26, headerText, {
            fill: res.survived ? 0x16a34a : 0xc8102e, color: '#ffffff', fontSize: '12.5px', padX: 14, padY: 5, depth: 12
        });

        // 走廊被支開的男店員標籤
        addPillBadge(this, 208, 126, '🚶 男店員已被店經理支開退場', {
            fill: 0x0f172a, alpha: 0.78, color: '#cbd5e1', fontSize: '10.5px', padX: 10, padY: 3, depth: 12
        });

        // 左前動畫人物：店經理一直彎腰道歉並送上一杯白色 W 飲料（朝右面向白衣男鞠躬）
        if (this.textures.exists('manager-bow')) {
            const mgr = this.add.image(164, 488, 'manager-bow').setOrigin(0.5, 0.92).setDepth(8).setFlipX(true);
            const mgrScale = 278 / mgr.height;
            mgr.setScale(mgrScale);
            this.tweens.add({
                targets: mgr,
                angle: 9,
                scaleY: mgrScale * 0.94,
                duration: 540,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut'
            });
        }

        // 三段結算對話氣泡＋真實配音音檔順序播放
        this.placePhotoSpeech(152, 186, '真的很不好意思，這杯飲料請你們喝。', 0xffffff, '#0f172a', 0x0f172a, -8, true);
        this.placePhotoSpeech(390, 114, '兩個垃圾桶都別再那邊用！', 0xfef08a, '#991b1b', 0xc8102e, 0, true);

        this.time.delayedCall(260, () => {
            if (!this.leaving) audioEngine.playManagerSorry();
        });
        this.time.delayedCall(3100, () => {
            if (!this.leaving) audioEngine.playDadBanBins();
        });

        this.shareResult = res;
        this.makeShareImage();

        // 下半部現代結算卡
        const cardTop = 530;
        drawGlassPanel(this, 16, cardTop, W - 32, H - cardTop - 14, {
            fill: 0x0f172a, alpha: 0.96, radius: 22, borderColor: 0xffffff, borderAlpha: 0.16, depth: 20
        });

        const stageStr = (res.shift && res.shift.maxStageLabel) ? res.shift.maxStageLabel : '無限加速';
        this.add.text(36, cardTop + 24, `${res.shift.name} · ${stageStr}`, {
            fontFamily: FONT_UI, fontSize: '12.5px', fontStyle: 'bold', color: res.shift.badgeColor || '#ffc72c'
        }).setOrigin(0, 0.5).setDepth(22);

        if (res.isNewRecord) {
            addPillBadge(this, W - 82, cardTop + 24, '🔥 新紀錄', {
                fill: 0xf59e0b, color: '#0f172a', fontSize: '11.5px', padX: 10, padY: 3, depth: 22
            });
        }

        const rankTxt = this.add.text(36, cardTop + 56, res.rank.title, {
            fontFamily: FONT_TITLE, fontSize: '21.5px', fontStyle: 'bold', color: res.rank.color
        }).setOrigin(0, 0.5).setDepth(22);

        this.add.text(W - 36, cardTop + 42, '最終結算分數', {
            fontFamily: FONT_UI, fontSize: '11px', color: '#94a3b8'
        }).setOrigin(1, 0.5).setDepth(22);
        const scoreNum = this.add.text(W - 36, cardTop + 70, '0', {
            fontFamily: FONT_NUM, fontSize: '33px', fontStyle: 'bold', color: '#ffc72c'
        }).setOrigin(1, 0.5).setDepth(22);

        const gridY = cardTop + 124;
        const boxW = (W - 72 - 18) / 4;
        const stats = [
            { label: '存活時間', val: `${res.elapsedText}s` },
            { label: '閃避件數', val: `${res.dodged}` },
            { label: '擦身閃躲', val: `${res.nearMisses}` },
            { label: '歷史最高', val: GAME_STATE.highScore.toLocaleString() }
        ];
        stats.forEach((st, i) => {
            const bx = 36 + i * (boxW + 6) + boxW / 2;
            const g = this.add.graphics().setDepth(21);
            g.fillStyle(0x1e293b, 0.92);
            g.fillRoundedRect(bx - boxW / 2, gridY - 26, boxW, 52, 12);
            g.lineStyle(1, 0xffffff, 0.1);
            g.strokeRoundedRect(bx - boxW / 2, gridY - 26, boxW, 52, 12);
            this.add.text(bx, gridY - 10, st.label, {
                fontFamily: FONT_UI, fontSize: '10.5px', color: '#94a3b8'
            }).setOrigin(0.5).setDepth(22);
            this.add.text(bx, gridY + 11, st.val, {
                fontFamily: FONT_NUM, fontSize: '15px', fontStyle: 'bold', color: '#f8fafc'
            }).setOrigin(0.5).setDepth(22);
        });

        const quoteY = cardTop + 188;
        const qBox = this.add.graphics().setDepth(21);
        qBox.fillStyle(0x1e293b, 0.65);
        qBox.fillRoundedRect(36, quoteY - 27, W - 72, 54, 14);
        const quoteFont = `500 12px ${FONT_UI}`;
        this.add.text(W / 2, quoteY, wrapCJK(res.rank.quote, quoteFont, W - 104), {
            fontFamily: FONT_UI, fontSize: '12px', color: '#e2e8f0', align: 'center', lineSpacing: 3
        }).setOrigin(0.5).setDepth(22);

        // 主顯眼按鈕：後續男子上新聞＆警方通知到案說明（含自動播放倒數，保證必出新聞畫面！）
        let autoSec = 7;
        const btnNews = createModernButton(this, W / 2, cardTop + 248, W - 72, 46, `📺 看後續：男子上新聞到案說明（${autoSec}s 自動播放 ▶）`, {
            fill: 0xc8102e, color: '#ffffff', fontSize: '15px', radius: 14, border: 1.5, borderColor: 0xffc72c, borderAlpha: 0.75, depth: 26
        });
        this.tweens.add({ targets: btnNews, scale: 1.02, duration: 680, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

        const goNews = () => {
            if (this.leaving) return;
            this.leaving = true;
            if (this.autoNewsTimer) { this.autoNewsTimer.remove(); this.autoNewsTimer = null; }
            audioEngine.stopVoice();
            audioEngine.playUiClick();
            this.scene.start('NewsScene');
        };
        btnNews.on('pointerup', goNews);

        this.autoNewsTimer = this.time.addEvent({
            delay: 1000,
            repeat: 6,
            callback: () => {
                if (this.leaving) return;
                autoSec--;
                if (autoSec <= 0) {
                    goNews();
                } else if (btnNews.label) {
                    btnNews.label.setText(`📺 看後續：男子上新聞到案說明（${autoSec}s 自動播放 ▶）`);
                }
            }
        });

        // 下排三個按鈕：分享 / 再戰 / 回封面
        const thirdW = (W - 72 - 16) / 3;
        const rowY = cardTop + 310;
        const btnShare = createModernButton(this, 36 + thirdW / 2, rowY, thirdW, 46, '📣 戰績圖', {
            fill: 0x334155, color: '#f8fafc', fontSize: '14.5px', radius: 13, depth: 25
        });
        btnShare.on('pointerup', () => {
            if (this.autoNewsTimer) {
                this.autoNewsTimer.remove();
                this.autoNewsTimer = null;
                if (btnNews.label) btnNews.label.setText('📺 立即看新聞後續：警方要求到案說明 ▶');
            }
            this.downloadShareImage();
        });

        const btnRetry = createModernButton(this, 36 + thirdW + 8 + thirdW / 2, rowY, thirdW, 46, '🔄 再戰一局', {
            fill: 0xffc72c, color: '#0f172a', fontSize: '14.5px', radius: 13, depth: 25
        });
        btnRetry.on('pointerup', () => {
            if (this.leaving) return;
            this.leaving = true;
            if (this.autoNewsTimer) { this.autoNewsTimer.remove(); this.autoNewsTimer = null; }
            audioEngine.stopVoice();
            audioEngine.playUiClick();
            this.scene.start('PlayScene');
        });

        const btnHome = createModernButton(this, W - 36 - thirdW / 2, rowY, thirdW, 46, '🏠 回封面', {
            fill: 0x1e293b, color: '#cbd5e1', fontSize: '14.5px', radius: 13, depth: 25
        });
        btnHome.on('pointerup', () => {
            if (this.leaving) return;
            this.leaving = true;
            if (this.autoNewsTimer) { this.autoNewsTimer.remove(); this.autoNewsTimer = null; }
            audioEngine.stopVoice();
            audioEngine.playUiClick();
            this.scene.start('CoverScene');
        });

        rankTxt.setAlpha(0);
        this.tweens.add({ targets: rankTxt, alpha: 1, duration: 300, delay: 120 });
        this.tweens.addCounter({
            from: 0,
            to: res.score,
            delay: 160,
            duration: 900,
            ease: 'Cubic.easeOut',
            onUpdate: tw => scoreNum.setText(Math.floor(tw.getValue()).toLocaleString())
        });
    }

    placePhotoSpeech(x, y, text, fill, color, stroke, tailX = 0, useTail = true) {
        const container = this.add.container(x, y).setDepth(14);
        const txt = this.add.text(0, 0, text, {
            fontFamily: FONT_UI, fontSize: '11.5px', fontStyle: 'bold', color
        }).setOrigin(0.5);
        const gfx = this.add.graphics();
        drawSpeechBubble(gfx, txt.width + 18, txt.height + 12, {
            fill, stroke, strokeW: 2, radius: 12, tailDir: useTail ? 'down' : null, tailX
        });
        container.add([gfx, txt]);
        container.setScale(0.7).setAlpha(0);
        this.tweens.add({ targets: container, scale: 1, alpha: 0.96, duration: 280, delay: 200, ease: 'Back.easeOut' });
    }

    makeShareImage() {
        this.shareImage = null;
        ShareKit.makeImage(this.shareResult)
            .then(file => { this.shareImage = file; })
            .catch(() => { this.shareImage = false; });
    }

    downloadShareImage() {
        const file = this.shareImage;
        if (file === false) {
            this.makeShareImage();
            this.showToast('戰績圖產生失敗，正在重試中…');
            return;
        }
        if (!file) {
            this.showToast('戰績圖產生中，請再按一次');
            return;
        }
        ShareKit.download(file);
        this.showToast(ShareKit.isMobile()
            ? '戰績圖已下載！可在「檔案」或相簿中分享'
            : '戰績圖已下載！', 4500);
    }

    showToast(msg, duration = 3500) {
        if (this.toast) {
            this.tweens.killTweensOf(this.toast);
            this.toast.destroy();
        }
        const txt = this.add.text(0, 0, msg, {
            fontFamily: FONT_UI, fontSize: '12.5px', fontStyle: 'bold', color: '#fef3c7', align: 'center'
        }).setOrigin(0.5);
        const bg = this.add.graphics();
        bg.fillStyle(0x0f172a, 0.95).fillRoundedRect(-(txt.width + 28) / 2, -(txt.height + 16) / 2, txt.width + 28, txt.height + 16, 12);
        bg.lineStyle(1.5, 0xffc72c, 0.8).strokeRoundedRect(-(txt.width + 28) / 2, -(txt.height + 16) / 2, txt.width + 28, txt.height + 16, 12);
        this.toast = this.add.container(GAME_W / 2, 910, [bg, txt]).setDepth(60).setAlpha(0);
        this.tweens.add({ targets: this.toast, alpha: 1, duration: 150 });
        this.tweens.add({ targets: this.toast, alpha: 0, delay: duration, duration: 350 });
    }
}
