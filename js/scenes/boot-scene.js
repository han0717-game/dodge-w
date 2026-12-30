// ----------------------------------------------------------------------------
// SCENE A: BOOT & PRELOAD SCENE
// ----------------------------------------------------------------------------
class BootScene extends Phaser.Scene {
    constructor() {
        super({ key: 'BootScene' });
    }

    preload() {
        setupView(this);
        const W = GAME_W;
        const H = GAME_H;

        this.loadingTxt = this.add.text(W / 2, H / 2, '正在載入速食店寫實場景與角色...', {
            fontFamily: FONT_UI,
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#ffc72c'
        }).setOrigin(0.5);

        const barBg = this.add.rectangle(W / 2, H / 2 + 40, 260, 8, 0x334155).setOrigin(0.5);
        const barFill = this.add.rectangle(W / 2 - 130, H / 2 + 40, 0, 8, 0xffc72c).setOrigin(0, 0.5);

        // 寫實插畫場景與後續新聞畫面
        this.load.image('cover', withVersion('./images/cover.jpg'));
        this.load.image('story1', withVersion('./images/story1.jpg'));
        this.load.image('story2', withVersion('./images/story2.jpg'));
        this.load.image('story3', withVersion('./images/story3.jpg'));
        this.load.image('story4', withVersion('./images/story4.jpg'));
        this.load.image('bg-play', withVersion('./images/bg_play.jpg'));
        this.load.image('hit-cutin', withVersion('./images/hit_cutin.jpg'));
        this.load.image('result-aftermath', withVersion('./images/result_aftermath.jpg'));
        this.load.image('news-police', withVersion('./images/news_police.jpg'));

        // 去背插畫角色（男店員背對著 + 暴走白衣男 + 彎腰道歉店經理）
        this.load.image('clerk-back-dodge', withVersion('./images/clerk_back_dodge.png'));
        this.load.image('clerk-back-soaked', withVersion('./images/clerk_back_soaked.png'));
        this.load.image('dad-idle', withVersion('./images/dad_idle.png'));
        this.load.image('dad-throw', withVersion('./images/dad_throw.png'));
        this.load.image('manager-bow', withVersion('./images/manager_bow.png'));

        // 投擲道具與救援毛巾
        this.load.image('proj-tea', withVersion('./images/proj_tea.png'));
        this.load.image('proj-burger', withVersion('./images/proj_burger.png'));
        this.load.image('proj-tray', withVersion('./images/proj_tray.png'));
        this.load.image('proj-fries', withVersion('./images/proj_fries.png'));
        this.load.image('proj-towel', withVersion('./images/proj_towel.png'));

        // 全部關鍵角色對話與新聞音檔
        for (const [k, url] of Object.entries(VOICE_FILES)) {
            this.load.audio(k, withVersion(url));
        }

        this.load.on('progress', p => {
            if (this.loadingTxt && this.loadingTxt.active) {
                this.loadingTxt.setText(`正在載入速食店寫實場景... ${Math.round(p * 100)}%`);
                barFill.width = 260 * p;
            }
        });
        this.load.on('complete', () => {
            barBg.destroy();
            barFill.destroy();
        });
    }

    create() {
        if (this.loadingTxt && this.loadingTxt.active) {
            this.loadingTxt.setText('正在初始化光影特效與字型...');
        }
        loadWebFonts().then(() => {
            if (!this.sys || !this.sys.isActive()) return;
            FxTextures.generate(this);
            RealisticArt.generateAllTextures(this);
            this.showTapToStart();
        });
    }

    showTapToStart() {
        const W = GAME_W;
        const H = GAME_H;
        if (this.loadingTxt) this.loadingTxt.destroy();

        addArtImage(this, 'cover').setAlpha(0.42);
        this.add.rectangle(W / 2, H / 2, W, H, 0x0f172a, 0.55).setDepth(2);

        drawGlassPanel(this, 42, 260, W - 84, 420, { fill: 0x0f172a, alpha: 0.9, radius: 24, depth: 10 });

        const badgeBg = this.add.graphics().setDepth(12);
        badgeBg.fillStyle(0xc8102e, 1);
        badgeBg.fillRoundedRect(W / 2 - 40, 298, 80, 80, 20);
        badgeBg.lineStyle(2, 0xffc72c, 0.9);
        badgeBg.strokeRoundedRect(W / 2 - 40, 298, 80, 80, 20);
        this.add.text(W / 2, 338, 'W', {
            fontFamily: FONT_TITLE,
            fontSize: '46px',
            fontStyle: 'bold',
            color: '#ffc72c'
        }).setOrigin(0.5).setDepth(13);

        this.add.text(W / 2, 412, '閃躲吧！W', {
            fontFamily: FONT_TITLE,
            fontSize: '40px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5).setDepth(12);

        this.add.text(W / 2, 454, '速食店生存戰 · Dodge! W', {
            fontFamily: FONT_UI,
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#ffc72c'
        }).setOrigin(0.5).setDepth(12);

        this.add.text(W / 2, 496, '開啟聲音體驗「很臭我在吃東西！」與「蛤？」衝突現場', {
            fontFamily: FONT_UI,
            fontSize: '12px',
            color: '#cbd5e1',
            align: 'center'
        }).setOrigin(0.5).setDepth(12);

        const btn = createModernButton(this, W / 2, 574, 260, 58, '點一下開始', {
            fill: 0xffc72c, color: '#0f172a', fontSize: '22px', radius: 18, depth: 13
        });
        this.tweens.add({ targets: btn, scale: 1.04, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

        this.add.text(W / 2, 644, `v${APP_VERSION}`, {
            fontFamily: FONT_NUM,
            fontSize: '12px',
            color: '#64748b'
        }).setOrigin(0.5).setDepth(12);

        this.input.once('pointerup', () => {
            audioEngine.init();
            audioEngine.playStartBell();
            this.scene.start('CoverScene');
        });
    }
}
