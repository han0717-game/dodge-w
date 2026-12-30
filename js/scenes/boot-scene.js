/** 載入圖片、音檔與字型 */
class BootScene extends Phaser.Scene {
    constructor() { super('BootScene'); }

    preload() {
        setupView(this);
        this.tip = label(this, GAME_W / 2, GAME_H / 2, '載入中…', 22, '#ffc72c');
        this.load.on('progress', v => this.tip.setText(`載入中… ${Math.round(v * 100)}%`));
        this.load.on('loaderror', f => { if (f.type === 'image') this.failed = true; });
        Object.entries(IMAGES).forEach(([key, file]) => this.load.image(key, withVersion(`./images/${file}`)));
        // file:// 不能用 XHR 讀檔，改由 audioEngine 的 <audio> 備援播放
        if (!IS_LOCAL_FILE) Object.entries(VOICE_FILES).forEach(([key, url]) => this.load.audio(key, withVersion(url)));
    }

    create() {
        if (this.failed) return void this.tip.setText('圖片載入失敗，請重新整理');
        makeFxTextures(this);
        // Google 中文字型依用到的字分包下載，所以把所有文案一起交給它；最多等 2.5 秒
        const text = JSON.stringify([STORY_PAGES, ENDING_PAGES, WAVES, ANGER, RANKS]) + '閃躲吧左右滑動點擊進入上班歷史最高紀錄速食店生存戰引發的檸檬紅茶風暴驚險閃過杯秒跳過劇情繼續血條再來一局存戰績圖回封面新撐了虛構角色與家皆為創作看成績開始遊戲快訊全身濕透怒氣上升離開圈飛分次';
        const fonts = document.fonts
            ? Promise.race([document.fonts.load('900 30px "Noto Sans TC"', text).then(() => document.fonts.load('500 17px "Noto Sans TC"', text)).catch(() => { }), new Promise(r => setTimeout(r, 2500))])
            : Promise.resolve();
        fonts.then(() => this.scene.start('CoverScene'));
    }
}
