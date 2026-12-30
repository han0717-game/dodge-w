class ResultScene extends Phaser.Scene {
    constructor() { super('ResultScene'); }

    create() {
        setupView(this);
        const W = GAME_W, cx = W / 2;
        const r = GAME_STATE.last || { score: 0, dodged: 0, near: 0, time: 0, rank: rankFor(0) };
        this.cameras.main.fadeIn(280, 15, 23, 42);
        kenBurns(this, addArtImage(this, 'throw'), { x: 280, y: 300 }, 1.05, 9000, true);
        this.add.image(cx, GAME_H, shadeKey(this, '15,23,42', 0, 0.98)).setOrigin(0.5, 1).setDisplaySize(W, 640);

        drawGlassPanel(this, 26, 420, W - 52, 292, { radius: 24, depth: 10 });
        addPillBadge(this, cx, 420, r.rank.title, { fontSize: '26px', color: '#ffc72c', padX: 24, borderColor: 0xffc72c, depth: 13 });
        label(this, cx, 512, r.score.toLocaleString(), 82, '#ffc72c', { depth: 12, blur: 12 });
        label(this, cx, 580, r.isBest ? '新紀錄！' : `歷史最高 ${GAME_STATE.best.toLocaleString()} 分`, 17, r.isBest ? '#4ade80' : '#94a3b8', { depth: 12 });
        this.add.rectangle(cx, 608, W - 110, 1.5, 0xffffff, 0.18).setDepth(12);
        [['撐了', `${r.time.toFixed(1)} 秒`], ['閃過', `${r.dodged} 杯`], ['驚險', `${r.near} 次`]].forEach(([k, v], i) => {
            const x = cx + (i - 1) * 148;
            label(this, x, 636, k, 15, '#94a3b8', { depth: 12 });
            label(this, x, 670, v, 25, '#f8fafc', { depth: 12 });
        });

        button(this, cx, 772, W - 52, 64, '再來一局', () => this.scene.start('PlayScene'), { fontSize: '25px' });
        const dark = { fill: 0x1e293b, color: '#f8fafc', fontSize: '18px', shine: 0.08 };
        const save = button(this, cx - 125, 852, 238, 54, '存戰績圖', () => {
            Share.save(this, r).catch(e => { console.error(e); save.label.setText('存圖失敗'); });
        }, dark);
        button(this, cx + 125, 852, 238, 54, '回封面', () => this.scene.start('CoverScene'), dark);
        muteButton(this, W - 34, 34);
    }
}
