class CoverScene extends Phaser.Scene {
    constructor() { super('CoverScene'); }

    create() {
        setupView(this);
        const W = GAME_W;
        audioEngine.setIntensity(0.15);

        art(this, W / 2, GAME_H / 2, 'cover-bg');
        const dad = art(this, W / 2 + 6, 520, 'dad-throw', 1.24);
        this.tweens.add({ targets: dad, y: 528, angle: 1.5, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

        [['cup', 82, 420, 1.15, -28], ['cup-big', 466, 610, 1.6, 24], ['cup', 470, 356, 0.8, 38]].forEach(([k, x, y, s, a], i) => {
            const c = art(this, x, y, k, s).setAngle(a);
            this.tweens.add({ targets: c, y: y + 14, angle: a + 10, duration: 620 + i * 130, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        });
        const clerk = art(this, 138, 704, 'clerk-0', 0.9);
        this.tweens.add({ targets: clerk, x: 160, duration: 300, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

        const t1 = label(this, 0, 0, '閃躲吧！', 92, '#ffffff', { stroke: Art.C.ink, strokeW: 20 });
        const mark = this.add.graphics();
        mark.fillStyle(INK, 1).fillCircle(204, 6, 50).fillStyle(hex(Art.C.red), 1).fillCircle(200, 0, 48).lineStyle(6, INK, 1).strokeCircle(200, 0, 48);
        const w = label(this, 200, -2, 'W', 58, Art.C.yellow, { stroke: Art.C.ink, strokeW: 10 });
        t1.x = -44;
        const title = this.add.container(W / 2 - 4, 132, [t1, mark, w]).setAngle(-4);
        title.setScale(1.4).setAlpha(0);
        this.tweens.add({ targets: title, scale: 1, alpha: 1, duration: 320, ease: 'Back.easeOut' });
        caption(this, 118, 200, '只是回了一聲「蛤？」而已', Art.C.cream, 23).setAngle(-4);

        const start = button(this, W / 2, 850, 300, 70, '開始遊戲', Art.C.yellow, () => this.go(), 32);
        this.tweens.add({ targets: start, y: 844, duration: 480, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        const info = GAME_STATE.best ? `歷史最高 ${GAME_STATE.best.toLocaleString()} 分` : '左右滑動（或 ← →）閃開飲料';
        label(this, W / 2, 914, info, 18, '#ffffff', { stroke: Art.C.ink, strokeW: 7 });
        label(this, W / 2, 942, '虛構搞笑作品，角色與店家皆為創作', 12, '#ffffff', { stroke: Art.C.ink, strokeW: 4 });

        muteButton(this, W - 34, 34);
        this.input.keyboard?.once('keydown-ENTER', () => this.go());
        this.input.keyboard?.once('keydown-SPACE', () => this.go());
    }

    go() {
        audioEngine.startContinuousBGM();
        this.scene.start('StoryScene');
    }
}
