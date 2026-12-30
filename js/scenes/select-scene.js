// ----------------------------------------------------------------------------
// SCENE D: SELECT SHIFT SCENE（參考街友本色 5 關卡倍率挑選）
// ----------------------------------------------------------------------------
class SelectShiftScene extends Phaser.Scene {
    constructor() {
        super({ key: 'SelectShiftScene' });
    }

    create() {
        setupView(this);
        const W = GAME_W;
        const H = GAME_H;
        this.picking = false;
        this.cameras.main.fadeIn(320, 15, 23, 42);

        this.backdropImg = addArtImage(this, 'story1', 0);
        this.add.rectangle(W / 2, H / 2, W, H, 0x0f172a, 0.56).setDepth(2);

        // 頂部現代標題卡
        drawGlassPanel(this, 18, 36, W - 36, 92, {
            fill: 0x0f172a, alpha: 0.92, radius: 20, borderColor: 0xffc72c, borderAlpha: 0.4, depth: 20
        });
        this.add.text(W / 2, 66, '請選擇今日的「值班尖峰時段」', {
            fontFamily: FONT_TITLE,
            fontSize: '21px',
            fontStyle: 'bold',
            color: '#ffc72c'
        }).setOrigin(0.5).setDepth(21);
        this.add.text(W / 2, 98, '越混亂的時段得分倍率越高，但檸檬紅茶也砸得越兇！', {
            fontFamily: FONT_UI,
            fontSize: '12.5px',
            color: '#cbd5e1'
        }).setOrigin(0.5).setDepth(21);

        this.createCardList();

        this.add.text(W / 2, H - 24, '💡 提示：靠閃躲時擦身而過可觸發「擦身加分」與連擊倍數', {
            fontFamily: FONT_UI,
            fontSize: '12px',
            color: '#94a3b8'
        }).setOrigin(0.5).setDepth(20);
    }

    createCardList() {
        const W = GAME_W;
        const startY = 148;
        const cardH = 140;
        const gap = 10;

        this.cards = [];
        SHIFTS.forEach((shift, idx) => {
            const cy = startY + idx * (cardH + gap) + cardH / 2;
            const accent = hexColor(shift.badgeColor);
            const container = this.add.container(W / 2, cy).setDepth(22);

            const bg = this.add.graphics();
            const drawCard = (hovered) => {
                bg.clear();
                bg.fillStyle(0x020617, 0.42);
                bg.fillRoundedRect(-(W - 36) / 2, -cardH / 2 + 4, W - 36, cardH, 18);
                bg.fillStyle(hovered ? 0x1e293b : 0x0f172a, hovered ? 0.96 : 0.90);
                bg.fillRoundedRect(-(W - 36) / 2, -cardH / 2, W - 36, cardH, 18);
                // 左側難度色條
                bg.fillStyle(accent, 1);
                bg.fillRoundedRect(-(W - 36) / 2, -cardH / 2, 10, cardH, { tl: 18, bl: 18, tr: 0, br: 0 });
                bg.lineStyle(hovered ? 2 : 1.5, hovered ? accent : 0xffffff, hovered ? 0.9 : 0.16);
                bg.strokeRoundedRect(-(W - 36) / 2, -cardH / 2, W - 36, cardH, 18);
            };
            drawCard(false);

            const title = this.add.text(-(W - 36) / 2 + 24, -cardH / 2 + 16, shift.name, {
                fontFamily: FONT_TITLE,
                fontSize: '18.5px',
                fontStyle: 'bold',
                color: '#ffffff'
            });

            const badge = this.add.text((W - 36) / 2 - 18, -cardH / 2 + 18, `${shift.difficultyLabel} ${shift.stars} | x${shift.scoreMultiplier.toFixed(1)}`, {
                fontFamily: FONT_UI,
                fontSize: '13.5px',
                fontStyle: 'bold',
                color: shift.badgeColor
            }).setOrigin(1, 0);

            const sub = this.add.text(-(W - 36) / 2 + 24, -cardH / 2 + 48, shift.subtitle, {
                fontFamily: FONT_UI,
                fontSize: '12.5px',
                fontStyle: 'bold',
                color: '#e2e8f0'
            });

            const descText = wrapCJK(shift.desc, `500 12.5px ${FONT_UI}`, W - 94);
            const desc = this.add.text(-(W - 36) / 2 + 24, -cardH / 2 + 74, descText, {
                fontFamily: FONT_UI,
                fontSize: '12.5px',
                color: '#94a3b8',
                lineSpacing: 4
            });

            container.add([bg, title, badge, sub, desc]);
            container.setSize(W - 36, cardH).setInteractive({ useHandCursor: true });

            container.on('pointerover', () => {
                if (this.picking) return;
                drawCard(true);
                this.tweens.add({ targets: container, scale: 1.015, duration: 90 });
            });
            container.on('pointerout', () => {
                drawCard(false);
                this.tweens.add({ targets: container, scale: 1, duration: 90 });
            });
            container.on('pointerup', () => this.selectShift(shift, container));
            this.cards.push(container);
        });
    }

    selectShift(shift, card) {
        if (this.picking) return;
        this.picking = true;
        GAME_STATE.selectedShift = shift;
        audioEngine.playStartBell();

        const W = GAME_W;
        const H = GAME_H;

        this.tweens.add({ targets: card, scale: 1.04, duration: 140, yoyo: true });
        kenBurns(this, this.backdropImg, { x: 350, y: 430 }, 1.28, 1300);

        const overlay = this.add.rectangle(W / 2, H / 2, W, H, 0x0f172a, 0).setDepth(50);
        this.tweens.add({ targets: overlay, fillAlpha: 0.72, duration: 300 });

        const boxParts = drawGlassPanel(this, 28, H / 2 - 100, W - 56, 200, {
            fill: 0x0f172a, alpha: 0.96, radius: 22, borderColor: hexColor(shift.badgeColor), borderAlpha: 0.85, depth: 55
        });
        const infoTxt = this.add.text(W / 2, H / 2, `即將站上【${shift.name}】\n\n按住左右滑動 / ← → 鍵閃躲檸檬紅茶\n撐過 60 秒等店經理來救援！`, {
            fontFamily: FONT_UI,
            fontSize: '17px',
            fontStyle: 'bold',
            color: '#f8fafc',
            align: 'center',
            lineSpacing: 8
        }).setOrigin(0.5).setDepth(56);

        [...boxParts, infoTxt].forEach(o => o.setAlpha(0));
        this.tweens.add({
            targets: [...boxParts, infoTxt],
            alpha: 1,
            delay: 140,
            duration: 240,
            onComplete: () => {
                this.time.delayedCall(1250, () => {
                    this.cameras.main.fadeOut(280, 15, 23, 42);
                    this.time.delayedCall(290, () => this.scene.start('PlayScene'));
                });
            }
        });
    }
}
