// ----------------------------------------------------------------------------
// SCENE B: COVER SCENE（寫實插畫速食店封面）
// ----------------------------------------------------------------------------
class CoverScene extends Phaser.Scene {
    constructor() {
        super({ key: 'CoverScene' });
    }

    create() {
        setupView(this);
        const W = GAME_W;
        const H = GAME_H;

        audioEngine.setIntensity(0.15);
        audioEngine.startContinuousBGM();

        this.coverImg = addArtImage(this, 'cover', 0);
        kenBurns(this, this.coverImg, { x: 250, y: 380 }, 1.055, 9500, true);

        this.add.image(W / 2, 0, shadeKey(this, '15,23,42', 0.65, 0)).setOrigin(0.5, 0).setDisplaySize(W, 120).setDepth(6);
        this.add.image(W / 2, H, shadeKey(this, '15,23,42', 0, 0.96)).setOrigin(0.5, 1).setDisplaySize(W, 470).setDepth(6);

        const liveBadge = addPillBadge(this, 108, 36, '● 店內回收區現場', {
            fill: 0xc8102e, color: '#ffffff', fontSize: '12px', padX: 12, padY: 5, depth: 12
        });
        this.tweens.add({ targets: liveBadge, alpha: 0.78, duration: 800, yoyo: true, repeat: -1 });

        this.createMuteControl(W - 36, 36);

        const cardY = 588;
        drawGlassPanel(this, 22, cardY, W - 44, 342, {
            fill: 0x0f172a, alpha: 0.88, radius: 24, borderColor: 0xffffff, borderAlpha: 0.16, depth: 10
        });

        addPillBadge(this, W / 2, cardY, '速食店生存戰 · FAST FOOD SURVIVAL', {
            fill: 0xc8102e, color: '#ffc72c', fontSize: '12px', padX: 16, padY: 5, borderColor: 0xffc72c, borderAlpha: 0.65, depth: 13
        });

        const titleTxt = this.add.text(W / 2, 652, '閃躲吧！W', {
            fontFamily: FONT_TITLE,
            fontSize: '58px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5).setShadow(0, 6, 'rgba(0,0,0,0.65)', 10).setDepth(12);

        const titleGrad = titleTxt.context.createLinearGradient(0, 0, 0, titleTxt.height);
        titleGrad.addColorStop(0, '#ffffff');
        titleGrad.addColorStop(0.58, '#fde68a');
        titleGrad.addColorStop(1, '#ffc72c');
        titleTxt.setFill(titleGrad);

        const subTxt = this.add.text(W / 2, 706, '「唔⋯⋯我們在吃東西！」×「蛤？」大亂鬥', {
            fontFamily: FONT_UI,
            fontSize: '17px',
            fontStyle: 'bold',
            color: '#fca5a5'
        }).setOrigin(0.5).setDepth(12);

        const blurbTxt = this.add.text(W / 2, 764, '父女在垃圾桶旁吃漢堡飲料，店員去清潔卻聽不清喊了一聲「蛤？」\n遭暴怒砸飲料！店經理支開店員彎腰道歉，男子後續還上新聞到案說明！', {
            fontFamily: FONT_UI,
            fontSize: '13.5px',
            color: '#e2e8f0',
            align: 'center',
            lineSpacing: 6
        }).setOrigin(0.5).setDepth(12);

        const bestLine = GAME_STATE.highScore > 0
            ? `🏆 歷史最高紀錄：${GAME_STATE.highScore.toLocaleString()} 分`
            : '🥤 飲料速度越來越快！血條歸零前持續累計分數！';
        const recordTxt = this.add.text(W / 2, 818, bestLine, {
            fontFamily: FONT_UI,
            fontSize: '12.5px',
            fontStyle: 'bold',
            color: '#94a3b8'
        }).setOrigin(0.5).setDepth(12);

        const btnStart = createModernButton(this, W / 2, 876, 300, 58, '點擊進入上班', {
            fill: 0xffc72c, color: '#0f172a', fontSize: '21px', radius: 16, depth: 13
        });
        this.tweens.add({ targets: btnStart, scale: 1.035, duration: 680, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

        titleTxt.setScale(1.18).setAlpha(0);
        [subTxt, blurbTxt, recordTxt].forEach(o => o.setAlpha(0));
        this.tweens.add({ targets: titleTxt, scale: 1, alpha: 1, duration: 360, ease: 'Back.easeOut' });
        this.tweens.add({ targets: [subTxt, blurbTxt, recordTxt], alpha: 1, delay: 200, duration: 380 });

        let entering = false;
        const handleStart = () => {
            if (entering) return;
            entering = true;
            audioEngine.playUiClick();
            this.cameras.main.fadeOut(320, 15, 23, 42);
            this.time.delayedCall(330, () => {
                this.scene.start('StoryScene');
            });
        };

        btnStart.on('pointerup', (pointer, x, y, event) => {
            if (event) event.stopPropagation();
            handleStart();
        });
        this.input.on('pointerup', (pointer) => {
            const wp = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
            if (wp.x > W - 70 && wp.y < 70) return;
            handleStart();
        });
    }

    createMuteControl(x, y) {
        const bg = this.add.circle(0, 0, 20, 0x0f172a, 0.72).setStrokeStyle(1.5, 0xffffff, 0.35);
        const icon = this.add.text(0, 0, audioEngine.isMuted() ? '🔇' : '🔊', {
            fontFamily: FONT_UI, fontSize: '18px'
        }).setOrigin(0.5);
        const btn = this.add.container(x, y, [bg, icon]).setDepth(30).setSize(44, 44).setInteractive({ useHandCursor: true });
        btn.on('pointerup', (pointer, lx, ly, event) => {
            if (event) event.stopPropagation();
            const muted = audioEngine.toggleMute();
            icon.setText(muted ? '🔇' : '🔊');
            if (!muted) audioEngine.playUiClick();
        });
    }
}
