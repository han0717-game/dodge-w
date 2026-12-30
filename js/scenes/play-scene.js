/**
 * 主遊戲：飲料以拋物線飛向地上的紅圈，落地瞬間站在圈內才算被砸中。
 * 不選難度，越丟越快，血條歸零就結束。
 */
class PlayScene extends Phaser.Scene {
    constructor() { super('PlayScene'); }

    init() {
        Object.assign(this, {
            hp: BALANCE.maxHp, score: 0, elapsed: 0, dodged: 0, near: 0, combo: 0,
            x: GAME_W / 2, prevX: GAME_W / 2, velX: 0, invuln: 0, stepTime: 0, dragId: null, dragX: 0,
            shots: [], puddles: [], throwTimer: 0.2, waveAt: 8, waveIdx: 0, waveBusy: 0,
            poseTimer: 0, dadX: GAME_W / 2, anger: 0, running: false, over: false
        });
    }

    create() {
        setupView(this);
        this.groundY = 872;
        art(this, GAME_W / 2, GAME_H / 2, 'bg-play');

        this.dadShadow = this.add.ellipse(0, 486, 150, 22, INK, 0.28);
        this.dad = art(this, this.dadX, 490, 'dad-idle', 0.74).setOrigin(0.5, 0.985);
        this.shadow = this.add.ellipse(0, this.groundY, 128, 26, INK, 0.3).setDepth(9);
        this.clerk = art(this, this.x, this.groundY + 6, 'clerk-0', 0.56).setOrigin(0.5, 0.97).setDepth(20);
        this.drops = this.add.particles(0, 0, 'drop', {
            speed: { min: 140, max: 420 }, angle: { min: 200, max: 340 }, gravityY: 900,
            scale: { start: 0.9, end: 0.2 }, lifespan: 620, emitting: false
        }).setDepth(30);
        this.focus = art(this, GAME_W / 2, GAME_H / 2, 'speed').setAlpha(0).setDepth(40);

        this.createHud();
        this.createControls();
        this.time.delayedCall(250, () => this.shout('你蛤什麼蛤？！\n給我吃飲料！', 'voice-dad-provoked-throw'));
        this.time.delayedCall(1100, () => { this.running = true; });
    }

    // ---------------- 介面 ----------------
    createHud() {
        const d = 50;
        inkBox(this, 14, 14, 454, 40, Art.C.cream, { r: 10, shadow: 4 }).setDepth(d);
        label(this, 26, 34, '血條', 17, Art.C.ink, { ox: 0 }).setDepth(d + 1);
        this.add.rectangle(76, 23, 382, 22, INK).setOrigin(0).setDepth(d + 1);
        this.hpLag = this.add.rectangle(79, 26, 376, 16, 0xffffff).setOrigin(0).setDepth(d + 1);
        this.hpBar = this.add.rectangle(79, 26, 376, 16, hex('#58b947')).setOrigin(0).setDepth(d + 2);
        muteButton(this, GAME_W - 34, 34);

        const o = { stroke: Art.C.ink, strokeW: 8 };
        this.scoreText = label(this, 18, 78, '0', 32, '#ffffff', { ...o, ox: 0 }).setDepth(d);
        this.countText = label(this, GAME_W - 16, 78, '閃過 0 杯', 20, Art.C.yellow, { ...o, ox: 1 }).setDepth(d);

        this.hint = this.add.container(GAME_W / 2, 926, [
            inkBox(this, -170, -20, 340, 40, Art.C.cream, { r: 20, shadow: 4 }),
            label(this, 0, 0, '◀ 左右滑動，離開紅圈 ▶', 19)
        ]).setDepth(d);
        this.time.delayedCall(5000, () => this.tweens.add({ targets: this.hint, alpha: 0, duration: 300 }));
    }

    createControls() {
        this.keys = this.input.keyboard?.addKeys('LEFT,RIGHT,A,D') || {};
        const wx = p => this.cameras.main.getWorldPoint(p.x, p.y).x;
        this.input.on('pointerdown', p => { audioEngine.init(); this.dragId = p.id; this.dragX = wx(p); });
        this.input.on('pointermove', p => {
            if (this.over || !p.isDown || p.id !== this.dragId) return;
            const x = wx(p);
            this.moveTo(this.x + (x - this.dragX) * 1.25);
            this.dragX = x;
        });
    }

    moveTo(x) { this.x = Phaser.Math.Clamp(x, BALANCE.minX, BALANCE.maxX); }

    toast(x, y, text, color, size = 24) {
        const t = label(this, Phaser.Math.Clamp(x, 80, GAME_W - 80), y, text, size, color, { stroke: Art.C.ink, strokeW: 8 })
            .setDepth(45).setAngle(Phaser.Math.Between(-8, 8));
        pop(this, t, 0.4, 130);
        this.tweens.add({ targets: t, y: y - 46, alpha: 0, delay: 320, duration: 300, onComplete: () => t.destroy() });
    }

    shout(text, voice) {
        this.speech?.destroy();
        const x = Phaser.Math.Clamp(this.dadX + (this.dadX > GAME_W / 2 ? -130 : 130), 120, GAME_W - 120);
        this.speech = pop(this, bubble(this, { x, y: 158, text, size: 22, spiky: true, tail: [this.dadX, 222] }).setDepth(44), 0.4);
        const s = this.speech;
        this.time.delayedCall(1700, () => s.destroy());
        audioEngine.playDadWaveShout(text.replace('\n', ''), voice);
    }

    // ---------------- 丟飲料 ----------------
    pose(key, sec) { this.dad.setTexture(key); this.poseTimer = sec; }

    // delay：先舉手再出手；同一組的 flight 相同，所以落地節奏等於出手節奏
    toss(targetX, type = 'cup', delay = 0) {
        if (delay) return void this.time.delayedCall(delay * 1000, () => this.toss(targetX, type));
        if (this.over) return;
        const d = DRINKS[type];
        const tx = Phaser.Math.Clamp(targetX, BALANCE.minX, BALANCE.maxX);
        const ring = this.add.graphics({ x: tx, y: this.groundY }).setDepth(8);
        const r = d.radius + BALANCE.playerHalf;
        ring.fillStyle(hex(Art.C.red), 0.32).fillEllipse(0, 0, r * 2, r * 0.62);
        ring.lineStyle(5, hex(Art.C.red), 1).strokeEllipse(0, 0, r * 2, r * 0.62);
        const shot = {
            d, tx, ring, t: 0, dur: BALANCE.flight(this.elapsed) * d.slow, x0: this.dadX + 48,
            spr: art(this, this.dadX + 48, 320, d.key, 0.3), spin: Math.random() < 0.5 ? -1 : 1,
            shade: this.add.ellipse(this.dadX, 490, 60, 14, INK, 0.25).setDepth(8)
        };
        this.shots.push(shot);
        this.pose('dad-throw', 0.2);
        audioEngine.playThrowWhoosh();
        this.moveShot(shot, 0);
    }

    moveShot(s, dt) {
        s.t = Math.min(1, s.t + dt / s.dur);
        const t = s.t, y1 = this.groundY - 100;
        const x = Phaser.Math.Linear(s.x0, s.tx, t);
        s.spr.setPosition(x, Phaser.Math.Linear(320, y1, t ** 1.25) - Math.sin(t * Math.PI) * 130)
            .setScale(s.d.scale * (0.32 + 0.68 * t ** 1.3) / RENDER_SCALE).setDepth(10 + t * 14);
        // 左右翻晃、不整圈轉，杯子上的 W 才不會倒過來
        s.spr.rotation = s.spin * Math.sin(t * 9) * 0.85;
        s.shade.setPosition(x, Phaser.Math.Linear(490, this.groundY, t)).setScale(0.4 + t);
        s.ring.setScale(1.5 - 0.5 * t).setAlpha(0.25 + 0.75 * t);
    }

    land(s) {
        const gap = Math.abs(this.x - s.tx) - s.d.radius - BALANCE.playerHalf;
        const hit = gap < 0 && this.invuln <= 0;
        const py = hit ? this.groundY - 120 : this.groundY;
        const splat = art(this, s.tx, py, 'splat', s.d.scale * 0.75).setDepth(hit ? 26 : 12).setAngle(Phaser.Math.Between(0, 360));
        if (!hit) splat.scaleY *= 0.45;
        this.tweens.add({ targets: splat, scaleX: splat.scaleX * 1.35, scaleY: splat.scaleY * 1.35, alpha: 0, delay: 70, duration: 240, onComplete: () => splat.destroy() });
        this.drops.explode(hit ? 22 : 9, s.tx, py);
        this.addPuddle(s);
        [s.spr, s.ring, s.shade].forEach(o => o.destroy());

        if (hit) return this.hurt(s.d);
        if (gap < 0) return; // 無敵時間內：不扣血也不算閃過
        audioEngine.playNoise({ dur: 0.12, freq: 900, freqEnd: 300, vol: 0.07 });
        this.dodged++;
        this.combo++;
        const close = gap < BALANCE.nearMiss;
        const pts = (close ? 60 : 25) + Math.min(this.combo, 20) * 2;
        this.score += pts;
        if (close) {
            this.near++;
            audioEngine.playNearMiss();
            this.toast(this.x + (this.x < s.tx ? -70 : 70), this.groundY - 190, `驚險 +${pts}`, Art.C.yellow);
        }
        this.countText.setText(`閃過 ${this.dodged} 杯`);
    }

    addPuddle(s) {
        const p = art(this, s.tx, this.groundY + Phaser.Math.Between(4, 40), 'puddle', s.d.scale * 0.85).setDepth(5);
        this.puddles.push(p);
        if (this.puddles.length > 9) this.puddles.shift().destroy();
    }

    hurt(d) {
        this.hp = Math.max(0, this.hp - d.dmg);
        this.combo = 0;
        this.invuln = BALANCE.invuln;
        this.clerk.setTexture('clerk-hit');
        const line = audioEngine.playClerkHitShout();
        this.toast(this.x, this.groundY - 236, line, '#ffffff', 25);
        this.cameras.main.shake(260, 0.014);
        this.focus.setAlpha(1);
        this.tweens.add({ targets: this.focus, alpha: 0, duration: 420 });

        const k = this.hp / BALANCE.maxHp;
        this.hpBar.width = 376 * k;
        this.hpBar.setFillStyle(hex(k > 0.5 ? '#58b947' : k > 0.25 ? Art.C.yellow : Art.C.red));
        this.tweens.add({ targets: this.hpLag, width: 376 * k, delay: 200, duration: 300 });
        if (this.hp <= 0) this.finish();
    }

    // ---------------- 出招節奏 ----------------
    startWave() {
        const w = WAVES[this.waveIdx++ % WAVES.length];
        const level = Math.min(3, Math.floor(this.elapsed / 25));
        this.shout(w.shout, w.voice);
        this.pose('dad-wind', 0.6);
        this.toast(GAME_W / 2, 560, w.tip, '#ffffff', 34);
        const lead = 0.6;
        let span;
        if (w.kind === 'wall') {
            // 整排同時落下，缺口一定在跑得到的距離內
            const lanes = [56, 142, 228, 312, 398, 484];
            const near = lanes.map((x, i) => i).filter(i => Math.abs(lanes[i] - this.x) < 230);
            const rows = level >= 2 ? 2 : 1;
            let gap = Phaser.Utils.Array.GetRandom(near);
            for (let r = 0; r < rows; r++) {
                const safe = gap;
                lanes.forEach((x, i) => { if (i !== safe) this.toss(x, 'cup', lead + r * 0.75); });
                gap = Phaser.Math.Clamp(gap + (gap < 3 ? 1 : -1), 0, 5);
            }
            span = rows * 0.75;
        } else if (w.kind === 'sweep') {
            const lanes = [56, 142, 228, 312, 398, 484];
            if (this.x > GAME_W / 2) lanes.reverse();
            const step = 0.24 - level * 0.02;
            lanes.forEach((x, i) => this.toss(x, 'cup', lead + i * step));
            span = lanes.length * step;
        } else {
            const n = 6 + level * 2;
            for (let i = 0; i < n; i++) this.time.delayedCall((lead + i * 0.2) * 1000, () => this.toss(this.x));
            span = n * 0.2;
        }
        this.waveBusy = lead + span + 0.7;
        this.waveAt = this.elapsed + this.waveBusy + BALANCE.waveGap(this.elapsed);
    }

    throwOne() {
        const r = Math.random();
        const lead = this.velX * 0.35;
        if (this.elapsed > 12 && r < 0.18) this.toss(this.x, 'big');
        else if (r < 0.72) this.toss(this.x + lead + Phaser.Math.Between(-24, 24));
        else this.toss(Phaser.Math.Between(BALANCE.minX, BALANCE.maxX));
        if (this.elapsed > 20 && Math.random() < 0.3) this.toss(this.x + (Math.random() < 0.5 ? -120 : 120), 'cup', 0.12);
    }

    update(time, delta) {
        const dt = Math.min(delta, 50) / 1000;
        if (this.over) return;

        const dir = (this.keys.RIGHT?.isDown || this.keys.D?.isDown ? 1 : 0) - (this.keys.LEFT?.isDown || this.keys.A?.isDown ? 1 : 0);
        if (dir) this.moveTo(this.x + dir * BALANCE.playerSpeed * dt);
        this.velX = Phaser.Math.Linear(this.velX, (this.x - this.prevX) / Math.max(dt, 0.001), 0.25);
        this.prevX = this.x;
        this.drawClerk(dt, time);

        if (this.poseTimer > 0 && (this.poseTimer -= dt) <= 0) this.dad.setTexture('dad-idle');
        this.dadX = GAME_W / 2 + Math.sin(this.elapsed * (0.7 + this.anger * 0.12)) * 96;
        this.dad.setPosition(this.dadX, 490 + Math.sin(time * 0.012) * 2);
        this.dadShadow.x = this.dadX;

        if (!this.running) return;
        this.elapsed += dt;
        this.score += dt * 10;
        audioEngine.setIntensity(Math.min(1, 0.3 + this.elapsed / 70));
        const next = ANGER[this.anger + 1];
        if (next && this.elapsed >= next.at) {
            this.anger++;
            this.toast(GAME_W / 2, 620, `怒氣上升：${next.label}`, Art.C.yellow, 28);
        }

        if (this.waveBusy > 0) this.waveBusy -= dt;
        else if (this.elapsed >= this.waveAt) this.startWave();
        else if ((this.throwTimer -= dt) <= 0) {
            this.throwTimer = BALANCE.interval(this.elapsed) * Phaser.Math.FloatBetween(0.8, 1.2);
            this.throwOne();
        }

        // 同一格內可能多杯同時落地，先更新再逐一結算
        this.shots.forEach(s => this.moveShot(s, dt));
        const landed = this.shots.filter(s => s.t >= 1);
        this.shots = this.shots.filter(s => s.t < 1);
        for (const s of landed) { this.land(s); if (this.over) return; }
        this.scoreText.setText(Math.floor(this.score).toLocaleString());
    }

    drawClerk(dt, time) {
        const moving = Math.abs(this.velX) > 40;
        this.stepTime += dt * (moving ? 11 : 0);
        if (this.invuln > 0) {
            this.invuln -= dt;
            this.clerk.setAlpha(Math.sin(time * 0.04) > -0.2 ? 1 : 0.45);
        } else {
            const step = Math.floor(this.stepTime) % 4;
            this.clerk.setAlpha(1).setTexture(moving && step % 2 ? 'clerk-1' : 'clerk-0').setFlipX(step === 3);
        }
        this.clerk.setPosition(this.x, this.groundY + 6 - (moving ? Math.abs(Math.sin(this.stepTime * 1.57)) * 7 : 0));
        this.clerk.angle = Phaser.Math.Clamp(this.velX * 0.016, -11, 11);
        this.shadow.x = this.x;
    }

    finish() {
        this.over = true;
        this.shots.forEach(s => [s.spr, s.ring, s.shade].forEach(o => o.destroy()));
        this.shots = [];
        this.speech?.destroy();
        const score = Math.floor(this.score);
        this.scoreText.setText(score.toLocaleString());
        const isBest = score > GAME_STATE.best;
        if (isBest) { GAME_STATE.best = score; Store.set('best', score); }
        GAME_STATE.last = { score, isBest, dodged: this.dodged, near: this.near, time: this.elapsed, rank: rankFor(score) };

        this.clerk.setAlpha(1);
        audioEngine.setIntensity(0.15);
        audioEngine.playGameOverSting();
        this.tweens.add({ targets: this.clerk, angle: this.x > GAME_W / 2 ? -88 : 88, y: this.groundY - 10, duration: 480, ease: 'Bounce.easeOut' });
        const t = label(this, GAME_W / 2, 590, '全身濕透！', 72, '#ffffff', { stroke: Art.C.ink, strokeW: 18 }).setDepth(60).setAngle(-6);
        pop(this, t, 2, 260);
        this.time.delayedCall(1700, () => this.scene.start('EndingScene'));
    }
}
