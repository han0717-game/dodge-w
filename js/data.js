/** 遊戲常數、平衡數值與文案 */
const GAME_W = 540;
const GAME_H = 960;
const RENDER_SCALE = 2;
const FONT = '"Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';

const BALANCE = {
    maxHp: 100,
    playerSpeed: 580,           // 鍵盤移動速度（px/s）
    playerHalf: 30,             // 店員被判定打中的半寬
    minX: 56,
    maxX: GAME_W - 56,
    nearMiss: 34,               // 離被打中只差這麼多就算「驚險」
    invuln: 0.9,
    // 不選難度：時間越久丟越快
    interval: t => Math.max(0.34, 1.05 - t * 0.012),
    flight: t => Math.max(0.62, 1.25 - t * 0.009),
    waveGap: t => Math.max(5.5, 9 - t * 0.04)
};

const DRINKS = {
    cup: { key: 'cup', radius: 26, dmg: 14, scale: 0.95, slow: 1 },
    big: { key: 'cup-big', radius: 58, dmg: 24, scale: 1.55, slow: 1.25 }
};

const ANGER = [
    { at: 0, label: '不爽' },
    { at: 15, label: '火大' },
    { at: 30, label: '抓狂' },
    { at: 50, label: '失控' },
    { at: 75, label: '整間店的飲料都給你' }
];

// 大招輪流出：畫面字幕要跟音檔念的一樣
const WAVES = [
    { kind: 'wall', shout: '兩個垃圾桶都\n別再那邊用！', voice: 'voice-dad-ban-bins', tip: '找缺口！' },
    { kind: 'sweep', shout: '很臭耶！\n我們在吃東西！', voice: 'voice-dad-burger-throw', tip: '整排掃過來！' },
    { kind: 'rapid', shout: '你蛤什麼蛤？！\n給我吃飲料！', voice: 'voice-dad-provoked-throw', tip: '一直跑別停！' }
];

// 漫畫分鏡（bubbles 座標是整頁座標）
const STORY_PANELS = [
    { img: 'story-1', x: 16, y: 66, w: 508, h: 220, captionBottom: true, caption: '某天，一對父女在速食店吃飯' },
    { img: 'story-2', x: 16, y: 298, w: 248, h: 230, caption: '店員來整理垃圾桶' },
    {
        img: 'story-3', x: 276, y: 298, w: 248, h: 230, voice: 'playEatMuffled', shake: true,
        bubble: { x: 400, y: 334, text: '我們在吃東西！', size: 22, spiky: true, tail: [396, 384] }
    },
    {
        img: 'story-4', x: 16, y: 540, w: 508, h: 300, voice: 'playHuhVoice', caption: '店員沒聽清楚……',
        bubble: { x: 132, y: 672, text: '蛤？', sub: 'ㄏㄚˊ', size: 62, tail: [262, 730] }
    }
];
const ENDING_PANELS = [
    {
        img: 'end-1', x: 16, y: 66, w: 508, h: 320, voice: 'playManagerSorry', hold: 3200, caption: '店經理趕來，彎腰賠不是',
        bubble: { x: 418, y: 108, text: '真的很不好意思，\n這杯飲料請你們喝', size: 18, tail: [332, 152] }
    },
    {
        img: 'end-2', x: 16, y: 398, w: 508, h: 200, voice: 'playDadBanBins', hold: 2600, shake: true,
        bubble: { x: 396, y: 446, text: '兩個垃圾桶都\n別再那邊用！', size: 21, spiky: true, tail: [218, 500] }
    },
    { img: 'end-3', x: 16, y: 610, w: 508, h: 260, voice: 'playNewsChime', hold: 1200, news: '潑飲料男到案　全程不發一語' }
];

const RANKS = [
    { min: 6000, title: '飲料絕緣體' },
    { min: 3500, title: '速食店忍者' },
    { min: 1800, title: '資深閃避店員' },
    { min: 700, title: '半濕工讀生' },
    { min: 0, title: '人形杯墊' }
];
const rankFor = score => RANKS.find(r => score >= r.min);

const Store = {
    get(key) { try { return localStorage.getItem('dodgeW6.' + key); } catch (e) { return null; } },
    set(key, v) { try { localStorage.setItem('dodgeW6.' + key, String(v)); } catch (e) { } }
};
const GAME_STATE = { best: Number(Store.get('best')) || 0, last: null };
