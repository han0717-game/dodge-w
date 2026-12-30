/** 遊戲常數、平衡數值與文案 */
const GAME_W = 540;
const GAME_H = 960;
const RENDER_SCALE = 2;
const FONT = '"Plus Jakarta Sans", "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';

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
    cup: { key: 'tea', radius: 26, dmg: 14, height: 118, slow: 1 },
    big: { key: 'tea', radius: 58, dmg: 24, height: 190, slow: 1.25 }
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
    { kind: 'wall', shout: '兩個垃圾桶都別再那邊用！', voice: 'voice-dad-ban-bins', tip: '找缺口！' },
    { kind: 'sweep', shout: '很臭耶！我還怎麼吃東西！', voice: 'voice-dad-burger-throw', tip: '整排掃過來！' },
    { kind: 'rapid', shout: '你蛤什麼蛤？！給我吃飲料！', voice: 'voice-dad-provoked-throw', tip: '一直跑別停！' }
];

/**
 * 劇情頁。bubble 的 x、y 是對話框中心，tailX 是尾巴相對中心的位移；
 * hold 有值的頁面會自動翻頁（毫秒）
 */
const STORY_PAGES = [
    {
        img: 'story1', focus: { x: 240, y: 480 }, title: '第一章：父女倆在吃飯',
        text: '晚餐時間的速食店，\n一名白衣男子帶著女兒，\n在垃圾桶旁的座位吃飯。'
    },
    {
        img: 'story2', focus: { x: 270, y: 340 }, title: '第二章：店員來整理垃圾桶',
        text: '值班的男店員走了過來，\n低頭整理旁邊的兩個垃圾桶……'
    },
    {
        img: 'story3', focus: { x: 270, y: 300 }, title: '第三章：「我們在吃東西！」', hot: true,
        text: '白衣男子當場不爽，兇了店員一句：\n「我們在吃東西！」',
        voice: 'playEatMuffled', shake: true,
        bubble: { x: 270, y: 150, text: '💢「我們在吃東西！」', size: 25, angry: true, tailX: 0 }
    },
    {
        img: 'story4', focus: { x: 280, y: 420 }, title: '第四章：那一聲「蛤？」', hot: true,
        text: '店內太吵，店員沒聽清楚，\n頭一歪，回了一句：「蛤？」',
        voice: 'playHuhVoice',
        bubble: { x: 300, y: 168, text: '「蛤？」', sub: 'ㄏㄚˊ', size: 50, tailX: -10 }
    }
];
const ENDING_PAGES = [
    {
        img: 'ending1', focus: { x: 330, y: 420 }, title: '店經理趕來救場', hold: 5000, voice: 'playManagerSorry',
        text: '店經理連忙拿著一杯新的飲料，\n走到座位旁向父女倆賠不是。',
        bubble: { x: 398, y: 200, text: '真的很不好意思，\n這杯飲料請你們喝。', size: 20, tailX: 62 }
    },
    {
        img: 'ending2', focus: { x: 290, y: 400 }, title: '但對方還是不爽', hot: true, hold: 4200,
        text: '男子指著旁邊的垃圾桶撂話：\n「兩個垃圾桶都別再那邊用！」',
        voice: 'playDadBanBins', shake: true,
        bubble: { x: 270, y: 112, text: '「兩個垃圾桶都別再那邊用！」', size: 23, angry: true, tailX: -60 }
    },
    {
        img: 'throw', focus: { x: 270, y: 480 }, chime: true,
        article: {
            headline: '速食店潑飲料男到案！\n一聲「蛤？」引爆衝突',
            byline: '記者小W／綜合報導',
            body: '一間速食店日前發生消費糾紛，男子帶著女兒用餐時，男店員在座位旁整理垃圾桶。男子出言提醒後，店員回了一聲「蛤？」並繼續工作，男子竟當場失控，拿起桌上的檸檬紅茶朝店員潑灑。事後男子到警局說明時，卻戴著帽子、口罩遮住整張臉，面對媒體不發一語。',
            photo: 'news-photo',
            caption: '▲男子到案說明，全程不發一語。（虛構劇情示意圖）'
        }
    }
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
    get(key) { try { return localStorage.getItem('dodgeW7.' + key); } catch (e) { return null; } },
    set(key, v) { try { localStorage.setItem('dodgeW7.' + key, String(v)); } catch (e) { } }
};
const GAME_STATE = { best: Number(Store.get('best')) || 0, last: null };
