/** 載入音檔、字型，並把 SVG 美術轉成貼圖 */
class BootScene extends Phaser.Scene {
    constructor() { super('BootScene'); }

    preload() {
        // file:// 不能用 XHR 讀檔，改由 audioEngine 的 <audio> 備援播放
        if (!IS_LOCAL_FILE) Object.entries(VOICE_FILES).forEach(([key, url]) => this.load.audio(key, withVersion(url)));
    }

    create() {
        setupView(this);
        const tip = label(this, GAME_W / 2, GAME_H / 2, '飲料裝填中…', 24, Art.C.yellow);
        // Google 中文字型依用到的字分包下載，所以把所有文案一起交給它；最多等 2.5 秒
        const text = JSON.stringify([STORY_PANELS, ENDING_PANELS, WAVES, ANGER, RANKS]) + '閃躲吧左右滑動開始遊戲歷史最高分咻驚險閃過杯秒跳過點一下繼續血條再來一局存戰績圖回封面新紀錄撐了虛構角色快訊0123456789';
        const fonts = document.fonts
            ? Promise.race([document.fonts.load('900 30px "Noto Sans TC"', text).catch(() => { }), new Promise(r => setTimeout(r, 2500))])
            : Promise.resolve();
        Promise.all([Art.load(this), fonts])
            .then(() => this.scene.start('CoverScene'))
            .catch(e => { console.error(e); tip.setText('載入失敗，請重新整理'); });
    }
}
