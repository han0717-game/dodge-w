/**
 * ============================================================================
 * 閃躲吧！W（速食店生存戰）：遊戲資料與平衡設定
 * ============================================================================
 */

const GAME_W = 540;
const GAME_H = 960;
const RENDER_SCALE = 2;
const ADD = Phaser.BlendModes.ADD;

const FONT_SANS = '"Plus Jakarta Sans", "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';
const FONT_UI = FONT_SANS;
const FONT_TITLE = FONT_SANS;
const FONT_NUM = FONT_SANS;

(function patchTextResolution() {
    const factory = Phaser.GameObjects.GameObjectFactory.prototype;
    const createText = factory.text;
    factory.text = function (x, y, text, style) {
        return createText.call(this, x, y, text, { ...style, resolution: RENDER_SCALE });
    };
})();

const SHIFT_DURATION = 60;

/**
 * 5 個值班尖峰難度（參考《街友本色》關卡倍率選擇方式）
 */
const SHIFTS = [
    {
        id: 'offpeak',
        name: '平日離峰・整理實習',
        subtitle: '下午空檔壓垃圾，白衣男手上剛拿著飲料與漢堡',
        stars: '★☆☆☆☆',
        difficultyLabel: '簡單',
        badgeColor: '#22c55e',
        scoreMultiplier: 1.0,
        spawnInterval: [0.95, 0.56],
        projSpeed: [260, 410],
        aimChance: 0.25,
        waveGap: 7.5,
        waveMulti: 3,
        towelInterval: 14,
        hitDamage: 18,
        desc: '投擲節奏慢、空隙寬，適合先習慣背對畫面左右閃躲的手感。'
    },
    {
        id: 'dinner',
        name: '晚餐尖峰・垃圾桶旁衝突',
        subtitle: '父女倆剛坐垃圾桶旁吃大麥克堡，現場火藥味十足',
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
        desc: '標準衝突現場！檸檬紅茶與吃一半的大麥克堡會輪流飛過來。'
    },
    {
        id: 'weekend',
        name: '假日親子潮・客訴高壓',
        subtitle: '兩個垃圾桶滿到溢出來，一壓下去就引爆戰火',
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
        desc: '白衣男不只丟飲料，還會連同薯條與塑膠托盤一起朝你橫掃！'
    },
    {
        id: 'bogo',
        name: '買一送一・大杯連發場',
        subtitle: '飲料買一送一優惠日，整桌擺滿特大杯檸檬紅茶',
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
        desc: '雙手並用扇形連丟加上斜角預判，慢半拍就會被紅茶淋滿背！'
    },
    {
        id: 'holiday',
        name: '連假大夜・雙桶修羅場',
        subtitle: '全店客滿又吵雜，一聲「蛤？」立刻讓理智徹底斷線',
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
        desc: '六倍暴利積分！全餐盤餐點、漢堡與檸檬紅茶狂風暴雨掃射！'
    }
];

/**
 * 開場四章節劇情（完全對應指定情節）
 */
const STORY_SLIDES = [
    {
        img: 'story1',
        focus: { x: 250, y: 460 },
        title: '第一章：垃圾桶旁的晚餐',
        text: '晚餐尖峰，白衣男子帶著女兒\n就坐在 W 速食店的兩個垃圾桶旁邊吃東西，\n男子的嘴裡正大口吃著雙層大麥克堡。'
    },
    {
        img: 'story2',
        focus: { x: 270, y: 440 },
        title: '第二章：壓垃圾引發不滿！',
        text: '男店員走過來，伸手把垃圾桶的垃圾往下壓。\n白衣男嘴巴嚼著大麥克堡，突然兇狠開嗆：\n「很臭！我在吃東西！」',
        cue: { match: '很臭！我在吃東西', action: 'smell' }
    },
    {
        img: 'story3',
        focus: { x: 290, y: 380 },
        title: '第三章：一聲「蛤？」點燃挑釁',
        text: '店內太吵沒聽清楚，男店員回頭說了聲──\n「蛤？」\n這聲「蛤？」讓白衣男覺得被挑釁，當場暴走！',
        cue: { match: '「蛤？」', action: 'huh' }
    },
    {
        img: 'story4',
        focus: { x: 270, y: 460 },
        title: '第四章：白衣男開始狂丟東西！',
        text: '白衣男抓起飲料與大麥克堡朝男店員狠狠砸去！\n男店員只能背對著左右閃躲，\n撐過 60 秒等女店長出來救場！'
    }
];

const ANGER_STAGES = [
    { minTime: 0,  label: 'LV.1 剛喊完「蛤？」', color: '#f59e0b' },
    { minTime: 15, label: 'LV.2 嘴巴喊很臭開砸', color: '#f97316' },
    { minTime: 28, label: 'LV.3 全場暴走掃射',   color: '#ef4444' },
    { minTime: 44, label: 'MAX 終極狂丟模式',    color: '#dc2626' }
];

const EVENT_WARN = 1.4;

const RAGE_WAVES = {
    trash_ban: {
        banner: '🗑️ 「兩個垃圾桶都不要再那邊用！」扇形連丟！',
        color: '#ef4444',
        shout: '兩個垃圾桶都不要再那邊用！'
    },
    burger_toss: {
        banner: '🍔 連大麥克堡都拿起來砸過來了！',
        color: '#f97316',
        shout: '很臭耶！我還怎麼吃東西！'
    },
    tray_toss: {
        banner: '🍽️ 暴怒抓起大托盤！注意寬幅橫飛！',
        color: '#eab308',
        shout: '連托盤都別想收！'
    },
    frenzy: {
        banner: '💢 理智斷線！飲料漢堡全餐狂砸！',
        color: '#dc2626',
        shout: '你剛才是在「蛤？」什麼東西？！'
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
                : ['trash_ban', 'burger_toss', 'tray_toss'];
            kind = pool[Math.floor(Math.random() * pool.length)];
        }
        list.push({ kind, at: t, state: 'pending' });
        idx++;
        t += shift.waveGap * Phaser.Math.FloatBetween(0.78, 1.18);
    }
    return list;
}

const RANKS = [
    {
        min: 18000, color: '#fbbf24',
        title: '【傳說級閃避男店員】',
        quote: '「背對著連閃整桌飲料和大麥克堡都一滴沒沾，女店長出來請喝飲料時直接幫你加薪！」'
    },
    {
        min: 10000, color: '#4ade80',
        title: '【職安模範工讀生】',
        quote: '「蛇行背影走位堪比動作片，白衣男砸到手痠還差點把大麥克丟到垃圾桶裡！」'
    },
    {
        min: 4500, color: '#38bdf8',
        title: '【背影閃避大師】',
        quote: '「雖然背後沾了點檸檬紅茶，還是硬撐到女店長走出來說不好意思這杯飲料請你們喝！」'
    },
    {
        min: 1500, color: '#fb923c',
        title: '【時薪求生男店員】',
        quote: '「只是把垃圾往下壓而已啊…為了時薪拼命左右橫跳，下次再也不回『蛤？』了！」'
    },
    {
        min: 0, color: '#f87171',
        title: '【濕背菜鳥男店員】',
        quote: '「才回一聲『蛤？』背後就被檸檬紅茶與漢堡狂砸，還好女店長趕來請對方喝飲料解圍…」'
    }
];

function rankFor(score) {
    return RANKS.find(r => score >= r.min) || RANKS[RANKS.length - 1];
}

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
