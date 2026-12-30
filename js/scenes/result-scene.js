class ResultScene extends Phaser.Scene {
    constructor() { super('ResultScene'); }

    create() {
        setupView(this);
        const W = GAME_W;
        const r = GAME_STATE.last || { score: 0, dodged: 0, near: 0, time: 0, rank: rankFor(0) };
        art(this, W / 2, GAME_H / 2, 'cover-bg');
        const clerk = art(this, W / 2, 250, 'clerk-hit', 0.9);
        this.tweens.add({ targets: clerk, angle: 3, duration: 160, yoyo: true, repeat: -1 });

        inkBox(this, 40, 408, W - 80, 306, Art.C.cream, { r: 16, shadow: 8, line: 6 });
        const head = caption(this, 0, 388, r.rank.title, Art.C.yellow, 34);
        head.x = (W - head.getBounds().width) / 2;
        label(this, W / 2, 516, r.score.toLocaleString(), 88, Art.C.red);
        label(this, W / 2, 582, r.isBest ? '新紀錄！' : `歷史最高 ${GAME_STATE.best.toLocaleString()} 分`, 20);
        this.add.rectangle(W / 2, 610, W - 140, 4, INK);
        [['撐了', `${r.time.toFixed(1)} 秒`], ['閃過', `${r.dodged} 杯`], ['驚險', `${r.near} 次`]].forEach(([k, v], i) => {
            const x = W / 2 + (i - 1) * 142;
            label(this, x, 640, k, 17, '#7a6a5a');
            label(this, x, 674, v, 26);
        });

        button(this, W / 2, 772, 330, 70, '再來一局', Art.C.yellow, () => this.scene.start('PlayScene'), 32);
        const save = button(this, W / 2 - 86, 856, 158, 54, '存戰績圖', Art.C.cream, () => {
            Share.save(this, r).catch(e => { console.error(e); save.label.setText('存圖失敗'); });
        }, 20);
        button(this, W / 2 + 86, 856, 158, 54, '回封面', Art.C.cream, () => this.scene.start('CoverScene'), 20);
        muteButton(this, W - 34, 34);
    }
}
