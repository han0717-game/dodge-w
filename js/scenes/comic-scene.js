/** 一頁漫畫：一格一格跳出來，點一下看下一格。開場與結局共用 */
class ComicScene extends Phaser.Scene {
    init() { this.idx = 0; this.leaving = false; this.autoTimer = null; }

    create() {
        setupView(this);
        const { panels, skipText } = this.page;
        this.cameras.main.setBackgroundColor(Art.C.cream);
        const dots = this.add.graphics().fillStyle(hex('#eccf9a'), 1);
        for (let y = 8; y < GAME_H; y += 18) for (let x = 8 + ((y / 18 | 0) % 2) * 9; x < GAME_W; x += 18) dots.fillCircle(x, y, 2.4);
        panels.forEach(p => {
            const g = this.add.graphics();
            g.lineStyle(3, INK, 0.18).strokeRect(p.x, p.y, p.w, p.h);
        });

        this.prompt = label(this, GAME_W / 2, 914, '點一下繼續 ▶', 20);
        this.tweens.add({ targets: this.prompt, alpha: 0.35, duration: 500, yoyo: true, repeat: -1 });
        button(this, 74, 34, 112, 40, skipText, Art.C.cream, () => this.leave(), 16);
        muteButton(this, GAME_W - 34, 34);

        this.input.on('pointerup', () => this.next());
        this.input.keyboard?.on('keydown-ENTER', () => this.next());
        this.input.keyboard?.on('keydown-SPACE', () => this.next());
        this.next();
    }

    next() {
        if (this.leaving) return;
        const { panels, lastText, auto } = this.page;
        if (this.idx >= panels.length) return this.leave();
        const p = panels[this.idx++];
        const cx = p.x + p.w / 2, cy = p.y + p.h / 2;

        const frame = this.add.graphics();
        frame.fillStyle(INK, 1).fillRect(-p.w / 2 + 5, -p.h / 2 + 5, p.w, p.h);
        const img = this.add.image(0, 0, p.img).setDisplaySize(p.w, p.h);
        const line = this.add.graphics().lineStyle(6, INK, 1).strokeRect(-p.w / 2, -p.h / 2, p.w, p.h);
        pop(this, this.add.container(cx, cy, [frame, img, line]), 0.86, 240);

        if (p.caption) caption(this, p.x + 3, p.captionBottom ? p.y + p.h - 37 : p.y + 3, p.caption);
        if (p.news) this.newsBar(p);
        if (p.bubble) {
            const b = bubble(this, p.bubble).setAlpha(0);
            this.time.delayedCall(160, () => pop(this, b, 0.4));
        }
        audioEngine.stopVoice();
        if (p.voice) audioEngine[p.voice]();
        if (p.shake) this.cameras.main.shake(260, 0.007);
        if (this.idx === panels.length) this.prompt.setText(lastText);

        this.autoTimer?.remove();
        if (auto && this.idx < panels.length) this.autoTimer = this.time.delayedCall(p.hold, () => this.next());
    }

    newsBar(p) {
        const y = p.y + p.h - 52;
        this.add.rectangle(p.x + 3, y, p.w - 6, 49, hex(Art.C.cream)).setOrigin(0);
        this.add.rectangle(p.x + 3, y, 92, 49, hex(Art.C.red)).setOrigin(0);
        this.add.rectangle(p.x + 3, y - 4, p.w - 6, 5, INK).setOrigin(0);
        label(this, p.x + 49, y + 24, '快訊', 26, '#ffffff');
        label(this, p.x + 108, y + 24, p.news, 25, Art.C.ink, { ox: 0 });
    }

    leave() {
        if (this.leaving) return;
        this.leaving = true;
        audioEngine.stopVoice();
        this.scene.start(this.page.nextScene);
    }
}

class StoryScene extends ComicScene {
    constructor() {
        super('StoryScene');
        this.page = { panels: STORY_PANELS, skipText: '跳過', lastText: '點一下，飲料來了 ▶', nextScene: 'PlayScene' };
    }
}

class EndingScene extends ComicScene {
    constructor() {
        super('EndingScene');
        this.page = { panels: ENDING_PANELS, skipText: '看成績', lastText: '點一下看成績 ▶', nextScene: 'ResultScene', auto: true };
    }
}
