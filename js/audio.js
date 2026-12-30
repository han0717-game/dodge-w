/**
 * ============================================================================
 * 音效與實機 MP3 角色配音引擎（Web Audio 配樂音效 + 預載真人語音檔）
 * ============================================================================
 * 所有關鍵對話均對應獨立 .mp3 音檔（./audio/*.mp3）：
 * - dad_eat_muffled.mp3   ：父親嘴塞漢堡講話不清怒吼「我們在吃東西！」
 * - clerk_huh.mp3         ：男店員聽不清楚回問「蛤？」
 * - dad_provoked_throw.mp3：白衣男暴怒反嗆「你蛤什麼蛤？！給我吃飲料！」
 * - dad_ban_bins.mp3      ：結算白衣男不爽「兩個垃圾桶都別再那邊用！」
 * - manager_sorry.mp3     ：店經理一直彎腰道歉「真的很不好意思，這杯飲料請你們喝。」
 * - news_anchor.mp3       ：後續新聞主播快訊「畫面登上新聞，警方已通知到案說明」
 * - police_summons.mp3    ：警察要求「請你到派出所配合做筆錄到案說明」
 */

const VOICE_FILES = {
    'voice-dad-eat-muffled': './audio/dad_eat_muffled.mp3',
    'voice-clerk-huh': './audio/clerk_huh.mp3',
    'voice-dad-provoked-throw': './audio/dad_provoked_throw.mp3',
    'voice-dad-ban-bins': './audio/dad_ban_bins.mp3',
    'voice-dad-burger-throw': './audio/dad_burger_throw.mp3',
    'voice-dad-tray-throw': './audio/dad_tray_throw.mp3',
    'voice-clerk-hit-1': './audio/clerk_hit_1.mp3',
    'voice-clerk-hit-2': './audio/clerk_hit_2.mp3',
    'voice-clerk-hit-3': './audio/clerk_hit_3.mp3',
    'voice-manager-sorry': './audio/manager_sorry.mp3',
    'voice-news-anchor': './audio/news_anchor.mp3',
    'voice-police-summons': './audio/police_summons.mp3'
};

class FastFoodAudioEngine {
    constructor() {
        this.ctx = null;
        this.muted = false;
        try {
            this.muted = localStorage.getItem('dodgeW.muted') === '1';
        } catch (e) { }

        this.isPlayingBGM = false;
        this.bgmStep = 0;
        this.bgmTimer = null;
        this.intensity = 0;
        this.activeVoice = null;
        this.htmlAudioCache = {};

        this.cachedVoices = [];
        if ('speechSynthesis' in window) {
            this.cachedVoices = window.speechSynthesis.getVoices() || [];
            if (typeof window.speechSynthesis.addEventListener === 'function') {
                window.speechSynthesis.addEventListener('voiceschanged', () => {
                    this.cachedVoices = window.speechSynthesis.getVoices() || [];
                });
            }
        }

        this.clerkHitLines = [
            { text: '好冰！不要再丟了！', key: 'voice-clerk-hit-1', tts: '好冰！不要再丟了！' },
            { text: '哇！整背都是檸檬紅茶！', key: 'voice-clerk-hit-2', tts: '哇！整背都是檸檬紅茶！' },
            { text: '我只是在清潔垃圾桶啊！', key: 'voice-clerk-hit-3', tts: '我只是在清潔垃圾桶啊！' }
        ];

        this.dadShoutLines = [
            { text: '兩個垃圾桶都別再那邊用！', key: 'voice-dad-ban-bins', tts: '兩個垃圾桶都別再那邊用！' },
            { text: '很臭耶！我們在吃東西！', key: 'voice-dad-burger-throw', tts: '很臭耶！我還怎麼吃東西！' },
            { text: '你蛤什麼蛤？！給我吃飲料！', key: 'voice-dad-provoked-throw', tts: '你哈什麼哈！給我吃飲料！' }
        ];

        this.lineBags = {};
    }

    isMuted() {
        return this.muted;
    }

    stopVoice() {
        if (this.activeVoice) {
            try {
                if (typeof this.activeVoice.stop === 'function') this.activeVoice.stop();
                else if (typeof this.activeVoice.pause === 'function') {
                    this.activeVoice.pause();
                    this.activeVoice.currentTime = 0;
                }
            } catch (e) { }
            this.activeVoice = null;
        }
        if ('speechSynthesis' in window) {
            try { window.speechSynthesis.cancel(); } catch (e) { }
        }
    }

    toggleMute() {
        this.muted = !this.muted;
        try {
            localStorage.setItem('dodgeW.muted', this.muted ? '1' : '0');
        } catch (e) { }
        if (this.muted) this.stopVoice();
        return this.muted;
    }

    drawLine(group, pool) {
        const state = this.lineBags[group] || (this.lineBags[group] = { bag: [], last: null });
        if (!state.bag.length) {
            const bag = pool.slice();
            for (let i = bag.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [bag[i], bag[j]] = [bag[j], bag[i]];
            }
            if (bag.length > 1 && bag[bag.length - 1] === state.last) {
                [bag[0], bag[bag.length - 1]] = [bag[bag.length - 1], bag[0]];
            }
            state.bag = bag;
        }
        return (state.last = state.bag.pop());
    }

    init() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) this.ctx = new AudioCtx();
            if ('speechSynthesis' in window) window.speechSynthesis.getVoices();
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => { });
        }
    }

    playVoiceFile(voiceKey, fallbackText = '', role = 'clerk', volume = 0.98) {
        if (this.muted) return;
        this.init();
        this.stopVoice();

        // 1. 優先使用 Phaser 已預載解碼的真實 MP3 音檔
        try {
            if (typeof phaserGame !== 'undefined' && phaserGame && phaserGame.sound
                && phaserGame.cache && phaserGame.cache.audio && phaserGame.cache.audio.exists(voiceKey)) {
                const snd = phaserGame.sound.add(voiceKey, { volume });
                this.activeVoice = snd;
                snd.once('complete', () => {
                    if (this.activeVoice === snd) this.activeVoice = null;
                    snd.destroy();
                });
                snd.play();
                return;
            }
        } catch (e) { }

        // 2. 次優先使用 HTMLAudioElement 直接播放 ./audio/*.mp3
        const url = VOICE_FILES[voiceKey];
        if (url && typeof Audio !== 'undefined') {
            try {
                let a = this.htmlAudioCache[voiceKey];
                if (!a) {
                    const verUrl = typeof withVersion === 'function' ? withVersion(url) : url;
                    a = new Audio(verUrl);
                    this.htmlAudioCache[voiceKey] = a;
                }
                a.currentTime = 0;
                a.volume = volume;
                this.activeVoice = a;
                const p = a.play();
                if (p && typeof p.catch === 'function') {
                    p.catch(() => {
                        if (fallbackText) this.speakFallback(fallbackText, role);
                    });
                }
                return;
            } catch (e) { }
        }

        if (fallbackText) this.speakFallback(fallbackText, role);
    }

    speakFallback(text, role = 'clerk') {
        if (this.muted || !('speechSynthesis' in window)) return;
        try {
            window.speechSynthesis.cancel();
            const voices = this.cachedVoices.length ? this.cachedVoices : (window.speechSynthesis.getVoices() || []);
            const tw = voices.find(v => /^zh[-_](TW|Hant)/i.test(v.lang));
            const utter = new SpeechSynthesisUtterance(text);
            utter.lang = 'zh-TW';
            utter.pitch = role === 'dad' || role === 'police' ? 0.65 : (role === 'manager' || role === 'news' ? 1.05 : 0.85);
            utter.rate = 1.04;
            if (tw) utter.voice = tw;
            window.speechSynthesis.speak(utter);
        } catch (e) { }
    }

    noiseBuffer(seconds, shape) {
        const len = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (shape ? shape(i / len) : 1);
        return buf;
    }

    playTone({ freq, freqEnd, dur, type = 'sine', vol = 0.14, delay = 0 }) {
        if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
        try {
            const now = this.ctx.currentTime + delay;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, now);
            if (freqEnd) osc.frequency.exponentialRampToValueAtTime(freqEnd, now + dur);
            gain.gain.setValueAtTime(0.001, now);
            gain.gain.linearRampToValueAtTime(vol, now + 0.01);
            gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + dur + 0.02);
        } catch (e) { }
    }

    playNoise({ dur, type = 'bandpass', freq = 1000, freqEnd, q = 1.2, vol = 0.18, delay = 0, shape }) {
        if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
        try {
            const now = this.ctx.currentTime + delay;
            const src = this.ctx.createBufferSource();
            src.buffer = this.noiseBuffer(dur, shape);
            const filter = this.ctx.createBiquadFilter();
            filter.type = type;
            filter.Q.value = q;
            filter.frequency.setValueAtTime(freq, now);
            if (freqEnd) filter.frequency.exponentialRampToValueAtTime(freqEnd, now + dur);
            const gain = this.ctx.createGain();
            gain.gain.setValueAtTime(vol, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
            src.connect(filter);
            filter.connect(gain);
            gain.connect(this.ctx.destination);
            src.start(now);
        } catch (e) { }
    }

    startContinuousBGM() {
        this.init();
        if (this.isPlayingBGM) return;
        this.isPlayingBGM = true;

        const bassPattern = [
            130.81, 0, 130.81, 164.81,
            174.61, 0, 174.61, 196.00,
            196.00, 0, 196.00, 164.81,
            146.83, 0, 164.81, 196.00
        ];
        const leadPattern = [
            523.25, 0, 659.25, 587.33,
            523.25, 659.25, 783.99, 0,
            698.46, 0, 659.25, 587.33,
            523.25, 587.33, 659.25, 0
        ];

        this.bgmTimer = setInterval(() => {
            if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
            const i = this.bgmStep % 16;
            const bass = bassPattern[i];
            const lead = leadPattern[i];
            const drive = 0.72 + this.intensity * 0.42;

            if (bass > 0) this.playTone({ freq: bass, dur: 0.14, type: 'triangle', vol: 0.065 * drive });
            if (lead > 0 && (this.intensity > 0.15 || i % 2 === 0)) {
                this.playTone({ freq: lead, dur: 0.11, type: 'sine', vol: 0.026 * drive });
            }
            if (i % 4 === 0) {
                this.playTone({ freq: 115, freqEnd: 42, dur: 0.1, type: 'sine', vol: 0.09 });
            } else if (i % 4 === 2) {
                this.playNoise({ dur: 0.075, type: 'highpass', freq: 1400, vol: 0.045, shape: t => Math.exp(-t * 8) });
            } else {
                this.playNoise({ dur: 0.03, type: 'highpass', freq: 5200, vol: 0.018, shape: t => Math.exp(-t * 10) });
            }
            this.bgmStep++;
        }, 165);
    }

    setIntensity(level01) {
        this.intensity = Math.max(0, Math.min(1, level01));
    }

    playUiClick() {
        this.init();
        this.playTone({ freq: 720, freqEnd: 940, dur: 0.06, type: 'sine', vol: 0.1 });
    }

    playStartBell() {
        this.init();
        this.playTone({ freq: 783.99, dur: 0.14, type: 'triangle', vol: 0.12 });
        this.playTone({ freq: 1046.5, dur: 0.24, type: 'triangle', vol: 0.14, delay: 0.11 });
    }

    // 父親口齒不清大聲叫罵：「唔⋯⋯我們在吃東西！」
    playEatMuffled() {
        this.init();
        this.playTone({ freq: 175, freqEnd: 90, dur: 0.25, type: 'sawtooth', vol: 0.14 });
        this.playVoiceFile('voice-dad-eat-muffled', '我們在吃東西！', 'dad', 1.0);
    }

    // 男店員聽不清楚回問：「蛤？」（唸作 ㄏㄚˊ）
    playHuhVoice() {
        this.init();
        this.playTone({ freq: 310, freqEnd: 560, dur: 0.18, type: 'triangle', vol: 0.14 });
        this.playVoiceFile('voice-clerk-huh', '哈？', 'clerk', 1.0);
    }

    // 白衣男被「蛤？」挑釁暴走：「你哈什麼哈！給我吃飲料！」
    playProvokedSting(customText = null) {
        this.init();
        this.playTone({ freq: 185, freqEnd: 92, dur: 0.28, type: 'sawtooth', vol: 0.15 });
        this.playNoise({ dur: 0.2, type: 'lowpass', freq: 900, vol: 0.18, shape: t => Math.exp(-t * 6) });
        this.playVoiceFile('voice-dad-provoked-throw', customText || '你哈什麼哈！給我吃飲料！', 'dad', 0.98);
    }

    playWarnAlert() {
        this.init();
        this.playTone({ freq: 880, dur: 0.1, type: 'square', vol: 0.05 });
        this.playTone({ freq: 1046, dur: 0.14, type: 'square', vol: 0.06, delay: 0.12 });
    }

    playThrowWhoosh() {
        this.playNoise({ dur: 0.16, type: 'bandpass', freq: 550, freqEnd: 1550, q: 1.6, vol: 0.1, shape: t => Math.sin(t * Math.PI) });
    }

    playNearMiss() {
        this.playTone({ freq: 920, freqEnd: 1580, dur: 0.1, type: 'sine', vol: 0.08 });
    }

    playTeaSplash() {
        this.init();
        this.playTone({ freq: 170, freqEnd: 48, dur: 0.24, type: 'sine', vol: 0.24 });
        this.playNoise({ dur: 0.34, type: 'bandpass', freq: 1450, freqEnd: 420, q: 0.9, vol: 0.24, shape: t => Math.exp(-t * 5.5) });
    }

    playClerkHitShout() {
        this.playTeaSplash();
        const item = this.drawLine('clerkHit', this.clerkHitLines);
        this.playVoiceFile(item.key, item.tts, 'clerk', 0.96);
        return item.text;
    }

    playDadWaveShout(text, voiceKey = 'voice-dad-ban-bins') {
        this.playWarnAlert();
        this.playVoiceFile(voiceKey, text, 'dad', 0.98);
    }

    playPickupTowel() {
        this.init();
        [880, 1174.66, 1567.98].forEach((f, i) => {
            this.playTone({ freq: f, dur: 0.18, type: 'sine', vol: 0.11, delay: i * 0.06 });
        });
    }

    // 結算女店經理一直彎腰道歉：「真的很不好意思，這杯飲料請你們喝。」
    playManagerSorry() {
        this.init();
        [523.25, 659.25, 783.99].forEach((f, i) => {
            this.playTone({ freq: f, dur: 0.24, type: 'triangle', vol: 0.11, delay: i * 0.08 });
        });
        this.playVoiceFile('voice-manager-sorry', '真的很不好意思，這杯飲料請你們喝。', 'manager', 0.98);
    }

    // 結算白衣男仍不爽：「兩個垃圾桶都別再那邊用！」
    playDadBanBins() {
        this.init();
        this.playTone({ freq: 165, freqEnd: 88, dur: 0.22, type: 'sawtooth', vol: 0.12 });
        this.playVoiceFile('voice-dad-ban-bins', '兩個垃圾桶都別再那邊用！', 'dad', 1.0);
    }

    playClearFanfare() {
        this.playManagerSorry();
    }

    playGameOverSting() {
        this.init();
        [440, 392, 349.23, 261.63].forEach((f, i) => {
            this.playTone({ freq: f, dur: 0.24, type: 'triangle', vol: 0.11, delay: i * 0.09 });
        });
        this.playManagerSorry();
    }

    // 後續：新聞播報員＆警方通知到案說明
    playNewsAnchor() {
        this.init();
        this.playVoiceFile('voice-news-anchor', '後續最新消息，這名白衣男子因暴怒丟飲料畫面登上新聞版面，警方已通知他到案說明。', 'news', 0.98);
    }

    playPoliceSummons() {
        this.init();
        this.playVoiceFile('voice-police-summons', '先生，請你到派出所配合做筆錄，到案說明！', 'police', 1.0);
    }
}

const audioEngine = new FastFoodAudioEngine();
const IS_LOCAL_FILE = location.protocol === 'file:';
