/**
 * ============================================================================
 * 音效與語音引擎（Web Audio API 合成配樂/音效 + 台灣國語/台語語音）
 * ============================================================================
 * - 店員一開始先喊一聲「蛤？」，讓對方覺得被挑釁後開始狂丟東西
 * - 支援靜音切換（記憶在 localStorage 'dodgeW.muted'）
 * - 使用洗牌袋抽取吐槽台詞，避免連續重複同一句
 */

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
        this.intensity = 0; // 0 ~ 1 隨遊戲怒氣提升節奏能量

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
            { text: '我只是說了一聲「蛤？」而已啊！', tts: '阿偶只是問一句蛤而已捏！幹嘛這樣！' },
            { text: '冷的捏！整件衣服都是紅茶味！', tts: '冷的捏！整件制服都濕掉了啦！' },
            { text: '我只是想收垃圾而已啊…', tts: '救命喔！偶只是想收個垃圾而已啊…' },
            { text: '冰塊砸到臉了啦！痛死！', tts: '哇靠！冰塊砸到臉上了啦！有夠痛！' },
            { text: '這杯本來是給誰喝的啦！', tts: '這杯檸檬紅茶素不素還沒喝完啊！太浪費了吧！' }
        ];

        this.dadShoutLines = [
            { text: '兩個垃圾桶都別給我在那邊用！', tts: '兩個垃圾桶都別給我在那邊用！' },
            { text: '你剛才是在「蛤？」三小？！', tts: '你剛才是在蛤三小啦！態度那麼差！' },
            { text: '還敢給我閃？！站住！', tts: '還敢躲喔！站住別跑！' },
            { text: '收什麼垃圾！是在趕我走喔？！', tts: '收什麼垃圾！你素在趕偶走素不素！' }
        ];

        this.lineBags = {};
    }

    isMuted() {
        return this.muted;
    }

    toggleMute() {
        this.muted = !this.muted;
        try {
            localStorage.setItem('dodgeW.muted', this.muted ? '1' : '0');
        } catch (e) { }
        if (this.muted && 'speechSynthesis' in window) {
            window.speechSynthesis.cancel();
        }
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

    pickVoice(preferMale = false) {
        if (!('speechSynthesis' in window)) return { voice: null, pitch: 1, rate: 1 };
        const voices = this.cachedVoices.length ? this.cachedVoices : (window.speechSynthesis.getVoices() || []);
        const isTw = v => /^zh[-_](TW|Hant)/i.test(v.lang) || /Taiwan|臺灣|台灣|Meijia|Hsiao|Yating|Hanhan|Zhiwei|YunJhe/i.test(v.lang + ' ' + v.name);
        const twVoices = voices.filter(isTw);

        if (preferMale) {
            for (const name of ['Rocko', 'Grandpa', 'Zhiwei', 'Reed', 'YunJhe', 'Eddy']) {
                const m = twVoices.find(v => v.name.includes(name)) || voices.find(v => v.name.includes(name));
                if (m) return { voice: m, pitch: 0.74, rate: 1.04 };
            }
            const localTw = twVoices.find(v => v.localService);
            return { voice: localTw || twVoices[0] || null, pitch: 0.58, rate: 1.02 };
        }

        for (const name of ['HsiaoChen', 'HsiaoYu', 'Meijia', 'Yating', 'Hanhan', 'Shelley', 'Sandy']) {
            const f = twVoices.find(v => v.name.includes(name));
            if (f) return { voice: f, pitch: 1.12, rate: 1.05 };
        }
        return { voice: twVoices[0] || null, pitch: 1.12, rate: 1.05 };
    }

    speak(text, preferMale = false, customPitch = null, customRate = null) {
        if (this.muted || !('speechSynthesis' in window)) return;
        try {
            window.speechSynthesis.cancel();
            const profile = this.pickVoice(preferMale);
            const utter = new SpeechSynthesisUtterance(text);
            utter.lang = 'zh-TW';
            utter.pitch = customPitch ?? profile.pitch;
            utter.rate = customRate ?? profile.rate;
            utter.volume = 0.95;
            if (profile.voice) utter.voice = profile.voice;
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

    // 輕快帶緊張感的速食店街機電音節奏（不跟街友本色暗黑搖滾重疊）
    startContinuousBGM() {
        this.init();
        if (this.isPlayingBGM) return;
        this.isPlayingBGM = true;

        // C 大調 / F 大調明快速食店節奏貝斯與和弦音階
        const bassPattern = [
            130.81, 0, 130.81, 164.81,  // C3
            174.61, 0, 174.61, 196.00,  // F3
            196.00, 0, 196.00, 164.81,  // G3
            146.83, 0, 164.81, 196.00   // D3 -> E3 -> G3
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
            const drive = 0.75 + this.intensity * 0.45;

            if (bass > 0) {
                this.playTone({ freq: bass, dur: 0.14, type: 'triangle', vol: 0.085 * drive });
            }
            if (lead > 0 && (this.intensity > 0.15 || i % 2 === 0)) {
                this.playTone({ freq: lead, dur: 0.11, type: 'sine', vol: 0.036 * drive });
            }
            // 鼓點
            if (i % 4 === 0) {
                this.playTone({ freq: 115, freqEnd: 42, dur: 0.1, type: 'sine', vol: 0.11 });
            } else if (i % 4 === 2) {
                this.playNoise({ dur: 0.075, type: 'highpass', freq: 1400, vol: 0.055, shape: t => Math.exp(-t * 8) });
            } else {
                this.playNoise({ dur: 0.03, type: 'highpass', freq: 5200, vol: 0.022, shape: t => Math.exp(-t * 10) });
            }
            this.bgmStep++;
        }, 165);
    }

    setIntensity(level01) {
        this.intensity = Math.max(0, Math.min(1, level01));
    }

    // ------------------------------------------------------------------
    // 關鍵演出音效 & 語音
    // ------------------------------------------------------------------
    playUiClick() {
        this.init();
        this.playTone({ freq: 720, freqEnd: 940, dur: 0.06, type: 'sine', vol: 0.1 });
    }

    playStartBell() {
        this.init();
        this.playTone({ freq: 783.99, dur: 0.14, type: 'triangle', vol: 0.12 });
        this.playTone({ freq: 1046.5, dur: 0.24, type: 'triangle', vol: 0.14, delay: 0.11 });
    }

    // 店員核心台詞：「蛤？」（清脆上揚疑問音＋語音）
    playHuhVoice() {
        this.init();
        this.playTone({ freq: 390, freqEnd: 680, dur: 0.19, type: 'triangle', vol: 0.16 });
        this.playTone({ freq: 580, freqEnd: 820, dur: 0.14, type: 'sine', vol: 0.1, delay: 0.04 });
        this.speak('蛤？', false, 1.18, 1.05);
    }

    // 對方瞬間覺得被挑釁的怒吼震音
    playProvokedSting(customText = null) {
        this.init();
        this.playTone({ freq: 185, freqEnd: 92, dur: 0.28, type: 'sawtooth', vol: 0.16 });
        this.playNoise({ dur: 0.2, type: 'lowpass', freq: 900, vol: 0.2, shape: t => Math.exp(-t * 6) });
        const line = customText || '你蛤什麼蛤！兩個垃圾桶都別給我在那邊用！';
        this.speak(line, true);
    }

    playWarnAlert() {
        this.init();
        this.playTone({ freq: 880, dur: 0.1, type: 'square', vol: 0.06 });
        this.playTone({ freq: 1046, dur: 0.14, type: 'square', vol: 0.07, delay: 0.12 });
    }

    playThrowWhoosh() {
        this.playNoise({ dur: 0.16, type: 'bandpass', freq: 550, freqEnd: 1550, q: 1.6, vol: 0.1, shape: t => Math.sin(t * Math.PI) });
    }

    playNearMiss() {
        this.playTone({ freq: 920, freqEnd: 1580, dur: 0.1, type: 'sine', vol: 0.09 });
    }

    playTeaSplash() {
        this.init();
        this.playTone({ freq: 170, freqEnd: 48, dur: 0.24, type: 'sine', vol: 0.25 });
        this.playNoise({ dur: 0.34, type: 'bandpass', freq: 1450, freqEnd: 420, q: 0.9, vol: 0.26, shape: t => Math.exp(-t * 5.5) });
        // 冰塊清脆落地聲
        [0.05, 0.12, 0.19].forEach((d, idx) => {
            this.playTone({ freq: 2100 + idx * 340, freqEnd: 1600, dur: 0.06, type: 'triangle', vol: 0.06, delay: d });
        });
    }

    playClerkHitShout() {
        this.playTeaSplash();
        const item = this.drawLine('clerkHit', this.clerkHitLines);
        this.speak(item.tts, false, 1.15, 1.1);
        return item.text;
    }

    playDadWaveShout(text) {
        this.playWarnAlert();
        this.speak(text, true, 0.72, 1.08);
    }

    playPickupTowel() {
        this.init();
        [880, 1174.66, 1567.98].forEach((f, i) => {
            this.playTone({ freq: f, dur: 0.18, type: 'sine', vol: 0.11, delay: i * 0.06 });
        });
    }

    playClearFanfare() {
        this.init();
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
            this.playTone({ freq: f, dur: 0.28, type: 'triangle', vol: 0.13, delay: i * 0.09 });
        });
        this.speak('真的很抱歉！再補給您一杯！', true, 0.95, 1.05);
    }

    playGameOverSting() {
        this.init();
        [440, 392, 349.23, 261.63].forEach((f, i) => {
            this.playTone({ freq: f, dur: 0.26, type: 'triangle', vol: 0.13, delay: i * 0.11 });
        });
        this.speak('真的很抱歉！再補給您一杯！', true, 0.95, 1.02);
    }
}

const audioEngine = new FastFoodAudioEngine();
const IS_LOCAL_FILE = location.protocol === 'file:';
