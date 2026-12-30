/**
 * ============================================================================
 * 音效與語音引擎（Web Audio API 合成配樂/音效 + 台灣國語角色語音）
 * ============================================================================
 * - 男店員：回「蛤？」與被砸後的吐槽採用男聲線
 * - 白衣男：嫌臭「很臭！我在吃東西！」與狂怒吼叫採用低沉男聲
 * - 女店長：結算時出來鞠躬說「不好意思，這杯飲料請你們喝。」採用女聲線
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
        this.intensity = 0;

        this.cachedVoices = [];
        if ('speechSynthesis' in window) {
            this.cachedVoices = window.speechSynthesis.getVoices() || [];
            if (typeof window.speechSynthesis.addEventListener === 'function') {
                window.speechSynthesis.addEventListener('voiceschanged', () => {
                    this.cachedVoices = window.speechSynthesis.getVoices() || [];
                });
            }
        }

        // 男店員被砸中時的台詞
        this.clerkHitLines = [
            { text: '我只是把垃圾往下壓而已啊！', tts: '阿偶只是把垃圾往下壓而已啊！幹嘛這樣！' },
            { text: '就說一聲「蛤？」而已，幹嘛丟我！', tts: '偶只是沒聽清楚問一句蛤而已，幹嘛一直丟偶啦！' },
            { text: '背後全部都是檸檬紅茶啦！', tts: '冷的捏！偶制服後面全部都素檸檬紅茶啦！' },
            { text: '連大麥克堡都拿來丟喔？！', tts: '哇靠！你連咬一半的大麥克堡都拿來丟喔！' },
            { text: '女店長快出來救我啊！', tts: '店長！女店長快出來救偶啊！' }
        ];

        this.dadShoutLines = [
            { text: '兩個垃圾桶都不要再那邊用！', tts: '兩個垃圾桶都不要再那邊用！' },
            { text: '很臭！我在吃東西！', tts: '很臭耶！我在這邊吃大麥克堡沒看到喔！' },
            { text: '你剛才是在「蛤？」什麼？！', tts: '你剛才是在蛤什麼東西啦！挑釁喔！' },
            { text: '壓什麼垃圾！站住別躲！', tts: '壓什麼垃圾！還敢給我閃！' }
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

    pickVoice(role = 'clerk') {
        if (!('speechSynthesis' in window)) return { voice: null, pitch: 1, rate: 1 };
        const voices = this.cachedVoices.length ? this.cachedVoices : (window.speechSynthesis.getVoices() || []);
        const isTw = v => /^zh[-_](TW|Hant)/i.test(v.lang) || /Taiwan|臺灣|台灣|Meijia|Hsiao|Yating|Hanhan|Zhiwei|YunJhe/i.test(v.lang + ' ' + v.name);
        const twVoices = voices.filter(isTw);

        if (role === 'dad') {
            for (const name of ['Rocko', 'Grandpa', 'Zhiwei', 'Reed', 'YunJhe', 'Eddy']) {
                const m = twVoices.find(v => v.name.includes(name)) || voices.find(v => v.name.includes(name));
                if (m) return { voice: m, pitch: 0.72, rate: 1.05 };
            }
            const localTw = twVoices.find(v => v.localService);
            return { voice: localTw || twVoices[0] || null, pitch: 0.58, rate: 1.02 };
        }

        if (role === 'clerk') {
            // 男店員（年輕男聲）
            for (const name of ['Zhiwei', 'YunJhe', 'Reed', 'Eddy']) {
                const m = twVoices.find(v => v.name.includes(name)) || voices.find(v => v.name.includes(name));
                if (m) return { voice: m, pitch: 0.96, rate: 1.08 };
            }
            const localTw = twVoices.find(v => v.localService);
            return { voice: localTw || twVoices[0] || null, pitch: 0.82, rate: 1.06 };
        }

        // 女店長
        for (const name of ['HsiaoChen', 'HsiaoYu', 'Meijia', 'Yating', 'Hanhan']) {
            const f = twVoices.find(v => v.name.includes(name));
            if (f) return { voice: f, pitch: 1.12, rate: 1.02 };
        }
        return { voice: twVoices[0] || null, pitch: 1.12, rate: 1.02 };
    }

    speak(text, role = 'clerk', customPitch = null, customRate = null) {
        if (this.muted || !('speechSynthesis' in window)) return;
        try {
            window.speechSynthesis.cancel();
            const profile = this.pickVoice(role);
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
            const drive = 0.75 + this.intensity * 0.45;

            if (bass > 0) this.playTone({ freq: bass, dur: 0.14, type: 'triangle', vol: 0.085 * drive });
            if (lead > 0 && (this.intensity > 0.15 || i % 2 === 0)) {
                this.playTone({ freq: lead, dur: 0.11, type: 'sine', vol: 0.036 * drive });
            }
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

    playUiClick() {
        this.init();
        this.playTone({ freq: 720, freqEnd: 940, dur: 0.06, type: 'sine', vol: 0.1 });
    }

    playStartBell() {
        this.init();
        this.playTone({ freq: 783.99, dur: 0.14, type: 'triangle', vol: 0.12 });
        this.playTone({ freq: 1046.5, dur: 0.24, type: 'triangle', vol: 0.14, delay: 0.11 });
    }

    // 男店員壓垃圾時回頭一聲：「蛤？」
    playHuhVoice() {
        this.init();
        this.playTone({ freq: 310, freqEnd: 560, dur: 0.19, type: 'triangle', vol: 0.16 });
        this.playTone({ freq: 460, freqEnd: 680, dur: 0.14, type: 'sine', vol: 0.1, delay: 0.04 });
        this.speak('蛤？', 'clerk');
    }

    // 白衣男嫌臭／被挑釁的怒吼
    playProvokedSting(customText = null) {
        this.init();
        this.playTone({ freq: 185, freqEnd: 92, dur: 0.28, type: 'sawtooth', vol: 0.16 });
        this.playNoise({ dur: 0.2, type: 'lowpass', freq: 900, vol: 0.2, shape: t => Math.exp(-t * 6) });
        this.speak(customText || '很臭！我在吃東西！', 'dad');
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
        this.playTone({ freq: 920, freqEnd: 1580, dur: 0.1, type: 'sine', vol: 0.08 });
    }

    playTeaSplash() {
        this.init();
        this.playTone({ freq: 170, freqEnd: 48, dur: 0.24, type: 'sine', vol: 0.25 });
        this.playNoise({ dur: 0.34, type: 'bandpass', freq: 1450, freqEnd: 420, q: 0.9, vol: 0.26, shape: t => Math.exp(-t * 5.5) });
        [0.05, 0.12, 0.19].forEach((d, idx) => {
            this.playTone({ freq: 2100 + idx * 340, freqEnd: 1600, dur: 0.06, type: 'triangle', vol: 0.06, delay: d });
        });
    }

    playClerkHitShout() {
        this.playTeaSplash();
        const item = this.drawLine('clerkHit', this.clerkHitLines);
        this.speak(item.tts, 'clerk');
        return item.text;
    }

    playDadWaveShout(text) {
        this.playWarnAlert();
        this.speak(text, 'dad');
    }

    playPickupTowel() {
        this.init();
        [880, 1174.66, 1567.98].forEach((f, i) => {
            this.playTone({ freq: f, dur: 0.18, type: 'sine', vol: 0.11, delay: i * 0.06 });
        });
    }

    // 結算女店長出來說：「不好意思，這杯飲料請你們喝。」
    playClearFanfare() {
        this.init();
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
            this.playTone({ freq: f, dur: 0.28, type: 'triangle', vol: 0.13, delay: i * 0.09 });
        });
        this.speak('不好意思，這杯飲料請你們喝。', 'manager');
    }

    playGameOverSting() {
        this.init();
        [440, 392, 349.23, 261.63].forEach((f, i) => {
            this.playTone({ freq: f, dur: 0.26, type: 'triangle', vol: 0.13, delay: i * 0.11 });
        });
        this.speak('不好意思，這杯飲料請你們喝。', 'manager');
    }
}

const audioEngine = new FastFoodAudioEngine();
const IS_LOCAL_FILE = location.protocol === 'file:';
