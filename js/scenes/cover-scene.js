class CoverScene extends Phaser.Scene {
    constructor() { super('CoverScene'); }

    create() {
        setupView(this);
        const W = GAME_W, H = GAME_H;
        this.cameras.main.fadeIn(280, 15, 23, 42);
        audioEngine.setIntensity(0.15);

        kenBurns(this, addArtImage(this, 'cover'), { x: 270, y: 330 }, 1.055, 9500, true);
        this.add.image(W / 2, 0, shadeKey(this, '15,23,42', 0.6, 0)).setOrigin(0.5, 0).setDisplaySize(W, 120).setDepth(6);
        this.add.image(W / 2, H, shadeKey(this, '15,23,42', 0, 0.96)).setOrigin(0.5, 1).setDisplaySize(W, 450).setDepth(6);

        drawGlassPanel(this, 22, 606, W - 44, 330, { radius: 24, depth: 10 });
        addPillBadge(this, W / 2, 606, '速食店生存戰 · FAST FOOD SURVIVAL', {
            color: '#ffc72c', padX: 16, borderColor: 0xffc72c, borderAlpha: 0.65, depth: 13
        });
        const title = label(this, W / 2, 674, '閃躲吧！W', 60, '#ffffff', { depth: 12, blur: 10 });
        const grad = title.context.createLinearGradient(0, 0, 0, title.height);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.55, '#fde68a');
        grad.addColorStop(1, '#ffc72c');
        title.setFill(grad);
        pop(this, title, 1.2, 340);
        label(this, W / 2, 734, '一聲「蛤？」引發的檸檬紅茶風暴', 19, '#fca5a5', { depth: 12 });
        const best = GAME_STATE.best ? `歷史最高 ${GAME_STATE.best.toLocaleString()} 分` : '左右滑動（或 ← →）閃開飛來的飲料';
        label(this, W / 2, 776, best, 16, '#e2e8f0', { depth: 12, weight: '700' });

        const start = button(this, W / 2, 844, 310, 62, '點擊進入上班', () => this.go(), { fontSize: '23px', depth: 13 });
        this.tweens.add({ targets: start, scale: 1.035, duration: 680, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        label(this, W / 2, 906, '虛構搞笑作品，角色與店家皆為創作', 12.5, '#94a3b8', { depth: 12, weight: '700' });

        muteButton(this, W - 34, 34);
        this.input.keyboard?.once('keydown-ENTER', () => this.go());
        this.input.keyboard?.once('keydown-SPACE', () => this.go());
    }

    go() {
        audioEngine.startContinuousBGM();
        this.scene.start('StoryScene');
    }
}
