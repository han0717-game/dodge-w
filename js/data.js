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

const ENDLESS_MODE = {
    id: 'endless',
    name: '無限加速生存戰',
    difficultyLabel: '無盡加速',
    badgeColor: '#ffc72c',
    scoreMultiplier: 1.0,
    hitDamage: 20,
    towelInterval: 16
};

/**
 * 開場四章節劇情（一對父女垃圾桶旁吃漢堡飲料 → 店員清潔 → 嘴塞不清喊我們在吃東西 → 聽不清「蛤？」→ 暴怒丟白色 W 紙杯飲料）
 */
const STORY_SLIDES = [
    {
        img: 'story1',
        focus: { x: 250, y: 455 },
        title: '第一章：垃圾桶旁的座位',
        text: '晚餐尖峰，一對父女坐在 W 速食店\n兩個垃圾桶旁邊的座位，\n桌上擺著漢堡與白色 W 紙杯飲料⋯⋯'
    },
    {
        img: 'story2',
        focus: { x: 280, y: 450 },
        title: '第二章：店員前來清潔垃圾桶',
        text: '這時，男店員拿著抹布走上前，\n低頭整理並清潔旁邊的兩個垃圾桶⋯⋯'
    },
    {
        img: 'story3',
        focus: { x: 270, y: 420 },
        title: '第三章：含糊叫罵與聽不清的「蛤？」',
        text: '父親嘴裡吃著東西、口齒不清大聲叫罵：\n「唔⋯⋯我們在吃東西！！」\n男店員聽不清楚，回問了一聲：「蛤？」',
        cue: { match: '我們在吃東西', action: 'eat_then_huh' }
    },
    {
        img: 'story4',
        focus: { x: 270, y: 455 },
        title: '第四章：暴怒狂丟白色 W 紙杯飲料！',
        text: '白衣男子瞬間暴怒，抓起白色 W 紙杯飲料狠砸！\n丟飲料的速度會越來越快，\n快背對左右閃躲累計分數，撐到血條歸零為止！',
        cue: { match: '暴怒', action: 'throw_start' }
    }
];

const ANGER_STAGES = [
    { minTime: 0,  label: 'LV.1 剛回「蛤？」',       color: '#f59e0b', mult: 1.0 },
    { minTime: 14, label: 'LV.2 暴怒加速連丟',       color: '#f97316', mult: 1.3 },
    { minTime: 28, label: 'LV.3 W 紙杯狂潮來襲',     color: '#ef4444', mult: 1.7 },
    { minTime: 45, label: 'LV.4 失控極速掃射',       color: '#dc2626', mult: 2.2 },
    { minTime: 65, label: 'MAX 無限暴雨飲料戰',     color: '#a855f7', mult: 3.0 }
];

const EVENT_WARN = 1.3;

const RAGE_WAVES = {
    trash_ban: {
        banner: '🗑️ 「兩個垃圾桶都別再那邊用！」扇形 W 紙杯連丟！',
        color: '#ef4444',
        shout: '兩個垃圾桶都別再那邊用！',
        voiceKey: 'voice-dad-ban-bins'
    },
    double_volley: {
        banner: '🥤 「很臭耶！我們在吃東西！」高速雙軌夾擊！',
        color: '#f97316',
        shout: '很臭耶！我還怎麼吃東西！',
        voiceKey: 'voice-dad-burger-throw'
    },
    frenzy: {
        banner: '💢 「你蛤什麼蛤？！」暴走加速 W 紙杯雨！',
        color: '#dc2626',
        shout: '你蛤什麼蛤？！給我吃飲料！',
        voiceKey: 'voice-dad-provoked-throw'
    }
};

function angerStageFor(elapsed) {
    for (let i = ANGER_STAGES.length - 1; i >= 0; i--) {
        if (elapsed >= ANGER_STAGES[i].minTime) {
            return { idx: i, stage: ANGER_STAGES[i] };
        }
    }
    return { idx: 0, stage: ANGER_STAGES[0] };
}

const RANKS = [
    {
        min: 18000, color: '#fbbf24',
        title: '【傳說級閃避男店員】',
        quote: '「背對著連閃加速狂飛的 W 紙杯雨！店經理先支開你並彎腰道歉請喝飲料，事後白衣男更上新聞被警通知到案說明！」'
    },
    {
        min: 10000, color: '#4ade80',
        title: '【職安模範工讀生】',
        quote: '「蛇行背影撐過整波極速飲料雨！店經理急忙將你支開並彎腰送上飲料道歉，對方後續也登上新聞被警方傳喚！」'
    },
    {
        min: 4500, color: '#38bdf8',
        title: '【背影閃避大師】',
        quote: '「只是去清個垃圾桶回一聲『蛤？』就挨砸！還好店經理先支開你並彎腰遞飲料賠罪，警方已通知白衣男到案說明。」'
    },
    {
        min: 1500, color: '#fb923c',
        title: '【時薪求生男店員】',
        quote: '「口齒不清真的聽不清楚啊⋯⋯店經理支開你並彎腰說請喝飲料，白衣男還嫌兩個垃圾桶別再用，結果上了新聞！」'
    },
    {
        min: 0, color: '#f87171',
        title: '【濕背菜鳥男店員】',
        quote: '「只因一句聽不清的『蛤？』被白色 W 紙杯飲料淋濕，店經理趕緊支開你並彎腰請喝飲料，事後對方也遭警通知到案說明⋯⋯」'
    }
];

function rankFor(score) {
    return RANKS.find(r => score >= r.min) || RANKS[RANKS.length - 1];
}

const GAME_STATE = {
    selectedShift: ENDLESS_MODE,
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
