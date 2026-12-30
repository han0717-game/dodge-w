/**
 * ============================================================================
 * 閃躲吧！W（速食店生存戰）：遊戲資料與平衡設定
 * ============================================================================
 * 參考《街友本色》多場景結構（封面 → 開場劇情 → 難度挑選 → 60 秒實戰 → 結算分享），
 * 整體視覺採用寫實速食店實景攝影美學與現代極簡 HUD，不走暗巷漫畫線稿風。
 */

const GAME_W = 540;
const GAME_H = 960;
const RENDER_SCALE = 2;
const ADD = Phaser.BlendModes.ADD;

const FONT_SANS = '"Plus Jakarta Sans", "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';
const FONT_UI = FONT_SANS;
const FONT_TITLE = FONT_SANS;
const FONT_NUM = FONT_SANS;

// 建立 Text 時固定套用 RENDER_SCALE 解析度，在 Retina / 縮放畫布維持銳利
(function patchTextResolution() {
    const factory = Phaser.GameObjects.GameObjectFactory.prototype;
    const createText = factory.text;
    factory.text = function (x, y, text, style) {
        return createText.call(this, x, y, text, { ...style, resolution: RENDER_SCALE });
    };
})();

const SHIFT_DURATION = 60; // 一場 60 秒，撐過等店經理趕來救援

/**
 * 5 個值班尖峰難度（對應街友本色 5 個關卡／倍率選擇）
 */
const SHIFTS = [
    {
        id: 'offpeak',
        name: '平日離峰・清潔實習',
        subtitle: '下午茶空檔，老爸手上只有兩杯中杯檸檬紅茶',
        stars: '★☆☆☆☆',
        difficultyLabel: '簡單',
        badgeColor: '#22c55e',
        scoreMultiplier: 1.0,
        spawnInterval: [0.95, 0.56], // 開始間隔 -> 後期最短間隔(秒)
        projSpeed: [260, 410],       // 飛行速度範圍(px/s)
        aimChance: 0.25,             // 朝玩家當前 X 微調追蹤的機率
        waveGap: 7.5,                // 突發暴走波段平均空檔
        waveMulti: 3,                // 扇形波射出數量
        towelInterval: 14,           // 經理送救援乾毛巾間隔
        hitDamage: 18,
        desc: '投擲節奏慢、空隙寬，適合先熟悉左右閃躲與擦身得分手感。'
    },
    {
        id: 'dinner',
        name: '晚餐尖峰・原景現場',
        subtitle: '下班尖峰客滿，回收台前剛好正要收垃圾',
        stars: '★★☆☆☆',
        difficultyLabel: '適中',
        badgeColor: '#f59e0b',
        scoreMultiplier: 1.6,
        spawnInterval: [0.78, 0.43],
        projSpeed: [300, 480],
        aimChance: 0.42,
        waveGap: 6.2,
        waveMulti: 4,
        towelInterval: 15,
        hitDamage: 20,
        desc: '寫實參考照片原型現場！檸檬紅茶越丟越快，還會夾雜薯條亂飛。'
    },
    {
        id: 'weekend',
        name: '假日親子潮・客訴高壓',
        subtitle: '內用一位難求，兩個垃圾桶早就塞滿餐盤',
        stars: '★★★☆☆',
        difficultyLabel: '困難',
        badgeColor: '#f97316',
        scoreMultiplier: 2.6,
        spawnInterval: [0.64, 0.34],
        projSpeed: [340, 540],
        aimChance: 0.55,
        waveGap: 5.2,
        waveMulti: 5,
        towelInterval: 16,
        hitDamage: 22,
        desc: '暴怒老爸連塑膠托盤都抓起來橫飛，需要更果斷的大幅度橫移！'
    },
    {
        id: 'bogo',
        name: '買一送一・大杯連發場',
        subtitle: '飲料買一送一優惠日，整桌排滿特大杯彈藥',
        stars: '★★★★☆',
        difficultyLabel: '地獄',
        badgeColor: '#ef4444',
        scoreMultiplier: 4.0,
        spawnInterval: [0.50, 0.27],
        projSpeed: [390, 610],
        aimChance: 0.68,
        waveGap: 4.4,
        waveMulti: 6,
        towelInterval: 17,
        hitDamage: 25,
        desc: '雙手並用高速連發加斜角鎖定！慢半拍就會被冰檸檬紅茶洗臉！'
    },
    {
        id: 'holiday',
        name: '連假大夜・垃圾桶修羅場',
        subtitle: '全店客滿、垃圾桶全爆，理智線在三秒內蒸發',
        stars: '★★★★★',
        difficultyLabel: '傳說',
        badgeColor: '#a855f7',
        scoreMultiplier: 6.0,
        spawnInterval: [0.40, 0.21],
        projSpeed: [440, 690],
        aimChance: 0.78,
        waveGap: 3.7,
        waveMulti: 7,
        towelInterval: 18,
        hitDamage: 25,
        desc: '六倍暴利積分！全場瘋狂掃射檸檬紅茶、薯條與寬幅托盤，極限求生！'
    }
];

/**
 * 開場四章節寫實劇情（對齊參考圖片 + 店員先「蛤？」一聲讓對方覺得被挑釁開始丟東西）
 */
const STORY_SLIDES = [
    {
        img: 'story1',
        focus: { x: 270, y: 420 },
        title: '第一章：晚餐尖峰的回收台',
        text: '晚上七點的 W 速食店內用區人聲鼎沸。\n女店員站在兩個垃圾桶旁低頭整理托盤，\n穿米白衛衣的男子端著餐盤走了過來…'
    },
    {
        img: 'story2',
        focus: { x: 270, y: 340 },
        title: '第二章：那聲無心的「蛤？」',
        text: '男子開口抱怨了一句，店內太吵實在聽不清楚。\n店員沒多想、轉頭脫口而出一個響亮又直白的──\n「蛤？」',
        cue: { match: '「蛤？」', action: 'huh' }
    },
    {
        img: 'story3',
        focus: { x: 275, y: 370 },
        title: '第三章：一秒覺得被挑釁！',
        text: '這聲「蛤？」在男子耳裡聽起來充滿挑釁！\n他理智線當場斷裂，指著垃圾桶怒吼：\n「你蛤什麼蛤？！兩個垃圾桶都別給我在那邊用！」',
        cue: { match: '你蛤什麼蛤', action: 'rage' }
    },
    {
        img: 'story4',
        focus: { x: 270, y: 440 },
        title: '第四章：狂砸檸檬紅茶大戰！',
        text: '暴怒老爸直接抄起餐盤上的冰檸檬紅茶狠狠砸來！\n「我只是想收垃圾啊…」\n左右閃躲飛來的飲料與雜物，撐過 60 秒等經理來救援！'
    }
];

/**
 * 60 秒實戰中的怒氣等級階段（與原版 dodge-w LEVELS 呼應）
 */
const ANGER_STAGES = [
    { minTime: 0,  label: 'LV.1 剛喊完「蛤？」', color: '#f59e0b' },
    { minTime: 15, label: 'LV.2 怒指垃圾桶',     color: '#f97316' },
    { minTime: 28, label: 'LV.3 全場暴走掃射',   color: '#ef4444' },
    { minTime: 44, label: 'MAX 終極狂丟模式',    color: '#dc2626' }
];

const EVENT_WARN = 1.4;

const RAGE_WAVES = {
    trash_ban: {
        banner: '🗑️ 「兩個垃圾桶都別給我在那邊用！」扇形連丟！',
        color: '#ef4444',
        shout: '兩個垃圾桶都別給我在那邊用！'
    },
    tray_toss: {
        banner: '🍽️ 暴怒抓起大托盤！注意寬幅橫飛！',
        color: '#f97316',
        shout: '連托盤都別給我用！'
    },
    fries_rain: {
        banner: '🍟 桌上餐點全掀了！薯條＋紅茶混砸！',
        color: '#eab308',
        shout: '吃個飯心情全毀了！'
    },
    frenzy: {
        banner: '💢 理智歸零！檸檬紅茶暴風雨來襲！',
        color: '#dc2626',
        shout: '你剛才到底是在蛤三小？！'
    }
};

function buildShiftEvents(shift) {
    const list = [];
    let t = Phaser.Math.FloatBetween(6.5, 8.5);
    let idx = 0;
    while (t < SHIFT_DURATION - 4.5) {
        let kind;
        if (t >= 44 && Math.random() < 0.65) {
            kind = 'frenzy';
        } else {
            const pool = idx % 3 === 0
                ? ['trash_ban']
                : ['trash_ban', 'tray_toss', 'fries_rain'];
            kind = pool[Math.floor(Math.random() * pool.length)];
        }
        list.push({
            kind,
            at: t,
            state: 'pending'
        });
        idx++;
        t += shift.waveGap * Phaser.Math.FloatBetween(0.78, 1.18);
    }
    return list;
}

const RANKS = [
    {
        min: 18000, color: '#fbbf24',
        title: '【傳說級閃避工讀生】',
        quote: '「檸檬紅茶滿場飛一滴都沒沾到，店經理跪下來問你要不要直接升副店長！」'
    },
    {
        min: 10000, color: '#4ade80',
        title: '【職安模範生】',
        quote: '「蛇行走位像在拍駭客任務，老爸丟到手抽筋還沒砸中你半下！」'
    },
    {
        min: 4500, color: '#38bdf8',
        title: '【閃避大師】',
        quote: '「雖然圍裙沾了幾滴紅茶，還是咬牙守住崗位撐到店長衝出來九十度鞠躬！」'
    },
    {
        min: 1500, color: '#fb923c',
        title: '【時薪求生者】',
        quote: '「為了時薪拼命左右橫移，下班只想立刻去買件乾衣服，順便發誓再也不講『蛤？』！」'
    },
    {
        min: 0, color: '#f87171',
        title: '【濕身菜鳥】',
        quote: '「只是無心回了一句『蛤？』，結果整身檸檬紅茶味回家…今天這班上得太刺激了。」'
    }
];

function rankFor(score) {
    return RANKS.find(r => score >= r.min) || RANKS[RANKS.length - 1];
}

// 共用遊戲狀態
const GAME_STATE = {
    selectedShift: SHIFTS[1],
    lastResult: null,
    highScore: (() => {
        try { return Number(localStorage.getItem('dodgeW.highScore') || 0); }
        catch (e) { return 0; }
    })()
};

function saveHighScore(score) {
    if (score > GAME_STATE.highScore) {
        GAME_STATE.highScore = score;
        try { localStorage.setItem('dodgeW.highScore', String(score)); } catch (e) { }
        return true;
    }
    return false;
}
