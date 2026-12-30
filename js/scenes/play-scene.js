// ----------------------------------------------------------------------------
// SCENE E: MAIN GAMEPLAY SCENE（男店員背對著左右閃躲！開場先「很臭！」→「蛤？」→ 狂丟東西）
// ----------------------------------------------------------------------------
class PlayScene extends Phaser.Scene {
    constructor() {
        super({ key: 'PlayScene' });
    }

    create() {
        setupView(this);
        const W = GAME_W;
        const shift = this.shift = GAME_STATE.selectedShift || SHIFTS[1];

        this.cameras.main.fadeIn(280, 15, 23, 42);

        this.hp = 100;
        this.maxHp = 100;
        this.score = 0;
        this.elapsed = 0;
        this.combatStarted = false;
        this.isGameOver = false;
        this.dodgedCount = 0;
        this.nearMissCount = 0;
        this.hitCount = 0;
        this.combo = 0;
        this.maxCombo = 0;
        this.invulnTimer = 0;
        this.stageIdx = 0;
        this.lastNearMissAt = -1;

        this.dadX = W / 2;
        this.dadTargetX = W / 2;
        this.dadThrowPoseTimer = 0;
        this.spawnTimer = 0.25;
        this.towelTimer = shift.towelInterval;
        this.shiftEvents = buildShiftEvents(shift);
        this.projectiles = [];

        // 男店員站前景背對著畫面（背影朝上對準白衣男）
        this.clerkX = W / 2;
        this.clerkPrevX = W / 2;
        this.clerkY = 900;
        this.dragPointerId = null;
        this.dragLastX = 0;
        this.keys = this.input.keyboard ? this.input.keyboard.addKeys('LEFT,RIGHT,A,D') : {};

        this.createStage();
        this.createActors();
        this.createHUD();
        this.createControls();
        this.playOpeningProvocation();
    }

    createStage() {
        const W = GAME_W;
        const H = GAME_H;

        addArtImage(this, 'bg-play', 0);

        this.add.image(W / 2, 0, shadeKey(this, '15,23,42', 0.7, 0)).setOrigin(0.5, 0).setDisplaySize(W, 175).setDepth(3);

        this.teaSplashEmitter = this.add.particles(0, 0, 'fx-tea-drop', {
            speed: { min: 110, max: 320 },
            angle: { min: 190, max: 350 },
            gravityY: 620,
            scale: { start: 0.75, end: 0.15 },
            alpha: { start: 0.95, end: 0 },
            lifespan: 580,
            emitting: false
        }).setDepth(28);

        this.iceSplashEmitter = this.add.particles(0, 0, 'fx-ice', {
            speed: { min: 90, max: 250 },
            angle: { min: 200, max: 340 },
            gravityY: 540,
            rotate: { min: 0, max: 360 },
            scale: { start: 0.8, end: 0.25 },
            alpha: { start: 0.95, end: 0 },
            lifespan: 620,
            emitting: false
        }).setDepth(28);

        this.sparkEmitter = this.add.particles(0, 0, 'fx-spark', {
            speed: { min: 70, max: 210 },
            scale: { start: 0.9, end: 0 },
            alpha: { start: 1, end: 0 },
            lifespan: 420,
            blendMode: ADD,
            emitting: false
        }).setDepth(28);

        // 被砸中時側邊滑入男店員寫實特寫卡片
        const cutKey = makeRoundedPhotoTexture(this, 'hit-cutin', 'hit-cutin-card', 192, 256, 18, '#f59e0b');
        this.cutinCard = this.add.image(W - 114, 305, cutKey).setScale(1 / RENDER_SCALE).setDepth(32).setAlpha(0);

        this.teaVignette = this.add.image(W / 2, H / 2, 'fx-vignette-tea').setDisplaySize(W, H).setAlpha(0).setDepth(35);
        this.flashRect = this.add.rectangle(W / 2, H / 2, W, H, 0xf59e0b, 1).setAlpha(0).setDepth(36);
    }

    createActors() {
        // 1. 白衣男（上中走廊位置，面向前方男店員準備開砸）
        this.dadShadow = this.add.ellipse(this.dadX, 526, 128, 24, 0x0f172a, 0.36).setDepth(6);
        this.dadSpr = this.add.image(this.dadX, 528, 'dad-idle').setOrigin(0.5, 1).setDepth(8);
        this.dadIdleScale = 292 / this.dadSpr.height;
        this.dadSpr.setScale(this.dadIdleScale);

        const throwTex = this.textures.get('dad-throw').getSourceImage();
        this.dadThrowScale = 292 / throwTex.height;

        // 2. 男店員（前景地板，100% 背對著畫面！）
        this.clerkShadow = this.add.ellipse(this.clerkX, this.clerkY - 2, 128, 24, 0x0f172a, 0.4).setDepth(14);
        this.clerkSpr = this.add.image(this.clerkX, this.clerkY, 'clerk-back-dodge').setOrigin(0.5, 1).setDepth(16);
        this.clerkDodgeScale = 282 / this.clerkSpr.height;
        const soakedTex = this.textures.get('clerk-back-soaked').getSourceImage();
        this.clerkSoakedScale = 282 / soakedTex.height;
        this.clerkSpr.setScale(this.clerkDodgeScale);

        this.clerkBubble = this.createBubble(17);
        this.dadBubble = this.createBubble(18);
    }

    createBubble(depth) {
        const container = this.add.container(0, 0).setDepth(depth).setAlpha(0);
        const gfx = this.add.graphics();
        const txt = this.add.text(0, 0, '', {
            fontFamily: FONT_UI, fontSize: '15px', fontStyle: 'bold', color: '#0f172a', align: 'center'
        }).setOrigin(0.5);
        container.add([gfx, txt]);
        container.gfx = gfx;
        container.txt = txt;
        return container;
    }

    showActorBubble(bubble, x, y, text, opts = {}) {
        this.tweens.killTweensOf(bubble);
        bubble.txt.setText(text).setColor(opts.color ?? '#0f172a').setFontSize(opts.fontSize ?? '15px');
        const bw = Math.max(100, bubble.txt.width + 28);
        const bh = Math.max(42, bubble.txt.height + 18);
        drawSpeechBubble(bubble.gfx, bw, bh, {
            fill: opts.fill ?? 0xffffff,
            stroke: opts.stroke ?? 0x0f172a,
            strokeW: 2.5,
            tailDir: 'down',
            tailX: 0
        });
        const cx = Phaser.Math.Clamp(x, bw / 2 + 12, GAME_W - bw / 2 - 12);
        bubble.setPosition(cx, y).setScale(0.6).setAlpha(0);
        this.tweens.add({ targets: bubble, scale: 1, alpha: 1, duration: 180, ease: 'Back.easeOut' });
        if (opts.holdMs) {
            this.time.delayedCall(opts.holdMs, () => {
                if (!bubble.active) return;
                this.tweens.add({ targets: bubble, alpha: 0, y: bubble.y - 10, duration: 220 });
            });
        }
    }

    createHUD() {
        const W = GAME_W;
        const shift = this.shift;

        drawGlassPanel(this, 14, 14, W - 28, 108, {
            fill: 0x0f172a, alpha: 0.88, radius: 18, borderColor: 0xffffff, borderAlpha: 0.16, depth: 40
        });

        this.add.text(30, 36, '耐濕度', {
            fontFamily: FONT_UI, fontSize: '12.5px', fontStyle: 'bold', color: '#ffc72c'
        }).setOrigin(0, 0.5).setDepth(41);

        const hpW = W - 156;
        this.hpBarX = 82;
        this.hpBarY = 36;
        this.hpBarW = hpW;
        this.add.rectangle(this.hpBarX, this.hpBarY, hpW, 18, 0x1e293b, 1).setOrigin(0, 0.5).setStrokeStyle(1.5, 0xffffff, 0.25).setDepth(41);
        this.hpFill = this.add.rectangle(this.hpBarX + 2, this.hpBarY, hpW - 4, 14, 0x22c55e, 1).setOrigin(0, 0.5).setDepth(42);
        this.hpTxt = this.add.text(this.hpBarX + hpW / 2, this.hpBarY, '100 / 100', {
            fontFamily: FONT_NUM, fontSize: '11px', fontStyle: 'bold', color: '#ffffff'
        }).setOrigin(0.5).setShadow(0, 1, '#000', 2).setDepth(43);

        const muteBg = this.add.circle(0, 0, 17, 0x1e293b, 0.9).setStrokeStyle(1.5, 0xffffff, 0.3);
        const muteIcon = this.add.text(0, 0, audioEngine.isMuted() ? '🔇' : '🔊', {
            fontFamily: FONT_UI, fontSize: '15px'
        }).setOrigin(0.5);
        const muteBtn = this.add.container(W - 40, 36, [muteBg, muteIcon]).setDepth(44).setSize(44, 44).setInteractive({ useHandCursor: true });
        muteBtn.on('pointerup', (p, lx, ly, ev) => {
            if (ev) ev.stopPropagation();
            const muted = audioEngine.toggleMute();
            muteIcon.setText(muted ? '🔇' : '🔊');
            if (!muted) audioEngine.playUiClick();
        });

        this.timeTxt = this.add.text(30, 74, `⏱️ ${SHIFT_DURATION.toFixed(1)}s`, {
            fontFamily: FONT_NUM, fontSize: '16px', fontStyle: 'bold', color: '#f8fafc'
        }).setOrigin(0, 0.5).setDepth(41);

        this.stageBadge = addPillBadge(this, W / 2 - 6, 74, ANGER_STAGES[0].label, {
            fill: hexColor(ANGER_STAGES[0].color), color: '#ffffff', fontSize: '11.5px', padX: 11, padY: 4, depth: 42
        });

        this.scoreTxt = this.add.text(W - 30, 68, '0', {
            fontFamily: FONT_NUM, fontSize: '23px', fontStyle: 'bold', color: '#ffc72c'
        }).setOrigin(1, 0.5).setDepth(41);

        this.comboTxt = this.add.text(W - 30, 96, `${shift.difficultyLabel} x${shift.scoreMultiplier.toFixed(1)}`, {
            fontFamily: FONT_UI, fontSize: '11.5px', fontStyle: 'bold', color: '#94a3b8'
        }).setOrigin(1, 0.5).setDepth(41);

        const pW = W - 260;
        this.shiftProgBg = this.add.rectangle(30, 102, pW, 6, 0x1e293b, 1).setOrigin(0, 0.5).setDepth(41);
        this.shiftProgFill = this.add.rectangle(30, 102, 0, 6, 0x38bdf8, 1).setOrigin(0, 0.5).setDepth(42);

        this.warnBanner = null;

        this.moveHint = addPillBadge(this, W / 2, GAME_H - 36, '◀ 按住畫面任意處左右滑動 ／ ← → 鍵閃躲 ▶', {
            fill: 0x0f172a, alpha: 0.82, color: '#fde68a', fontSize: '12px', padX: 14, padY: 6, borderColor: 0xffc72c, borderAlpha: 0.4, depth: 40
        });
    }

    createControls() {
        this.input.on('pointerdown', (pointer) => {
            if (this.isGameOver) return;
            const wp = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
            if (wp.x > GAME_W - 72 && wp.y < 72) return;
            audioEngine.init();
            this.dragPointerId = pointer.id;
            this.dragLastX = wp.x;
        });

        this.input.on('pointermove', (pointer) => {
            if (this.isGameOver || !pointer.isDown || pointer.id !== this.dragPointerId) return;
            const wp = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
            const dx = wp.x - this.dragLastX;
            this.dragLastX = wp.x;
            this.clerkX = Phaser.Math.Clamp(this.clerkX + dx * 1.18, 56, GAME_W - 56);
        });

        const release = (pointer) => {
            if (pointer.id === this.dragPointerId) this.dragPointerId = null;
        };
        this.input.on('pointerup', release);
        this.input.on('pointerupoutside', release);

        const cancelInput = () => { this.dragPointerId = null; };
        window.addEventListener('blur', cancelInput);
        this.events.once('shutdown', () => {
            window.removeEventListener('blur', cancelInput);
            if ('speechSynthesis' in window) window.speechSynthesis.cancel();
        });
    }

    // ------------------------------------------------------------------
    // 開場衝突演出：白衣男含糊喊我們在吃東西 → 男店員「蛤？」→ 暴怒丟飲料
    // ------------------------------------------------------------------
    playOpeningProvocation() {
        // 0.15s: 白衣男含糊吼叫「唔⋯⋯我們在吃東西！」
        this.time.delayedCall(150, () => {
            if (this.isGameOver) return;
            audioEngine.playEatMuffled();
            this.showActorBubble(this.dadBubble, this.dadX, 206, '唔⋯⋯我們在吃東西！', {
                fill: 0xfef08a, color: '#991b1b', stroke: 0xc8102e, fontSize: '15px', holdMs: 1200
            });
        });

        // 1.50s: 聽不清的男店員回一聲「蛤？」
        this.time.delayedCall(1500, () => {
            if (this.isGameOver) return;
            audioEngine.playHuhVoice();
            this.showActorBubble(this.clerkBubble, this.clerkX, this.clerkY - 295, '「蛤？」', {
                fill: 0xffffff, color: '#0f172a', stroke: 0x0f172a, fontSize: '26px', holdMs: 850
            });
        });

        // 2.20s: 對方暴怒丟飲料！
        this.time.delayedCall(2200, () => {
            if (this.isGameOver) return;
            audioEngine.playDadWaveShout('你蛤什麼蛤！給我吃飲料！', 'voice-dad-provoked-throw');
            this.setDadThrowPose(0.45);
            this.cameras.main.shake(180, 0.006);
            this.showActorBubble(this.dadBubble, this.dadX, 206, '你蛤什麼蛤？！\n給我吃飲料！', {
                fill: 0xfef08a, color: '#991b1b', stroke: 0xc8102e, fontSize: '14px', holdMs: 1350
            });

            this.combatStarted = true;
            this.spawnProjectile('tea', Phaser.Math.Clamp(this.clerkX, 120, GAME_W - 120));
            this.time.delayedCall(3500, () => {
                if (this.moveHint && this.moveHint.active) {
                    this.tweens.add({ targets: this.moveHint, alpha: 0, duration: 500 });
                }
            });
        });
    }

    setDadThrowPose(sec = 0.24) {
        this.dadThrowPoseTimer = Math.max(this.dadThrowPoseTimer, sec);
        this.dadSpr.setTexture('dad-throw').setScale(this.dadThrowScale);
    }

    showWarnBanner(text, colorStr = '#ef4444') {
        if (this.warnBanner && this.warnBanner.active) this.warnBanner.destroy();
        const tag = addPillBadge(this, GAME_W / 2, 152, text, {
            fill: hexColor(colorStr), color: '#ffffff', fontSize: '13.5px', padX: 16, padY: 6, borderColor: 0xfde047, borderAlpha: 0.9, depth: 38
        });
        tag.setScale(0.6).setAlpha(0);
        this.tweens.add({ targets: tag, scale: 1, alpha: 1, duration: 200, ease: 'Back.easeOut' });
        this.warnBanner = tag;
        this.time.delayedCall(2100, () => {
            if (!tag.active) return;
            this.tweens.add({ targets: tag, alpha: 0, y: tag.y - 12, duration: 260, onComplete: () => tag.destroy() });
        });
    }

    // ------------------------------------------------------------------
    // 投擲物與救援道具生成（檸檬紅茶、大麥克堡、薯條、塑膠托盤、救援乾毛巾）
    // ------------------------------------------------------------------
    spawnProjectile(type, targetX = null, speedMul = 1, angleSpread = 0) {
        if (this.isGameOver) return;
        const progress = Phaser.Math.Clamp(this.elapsed / SHIFT_DURATION, 0, 1);
        const [minS, maxS] = this.shift.projSpeed;
        const baseSpeed = Phaser.Math.Linear(minS, maxS, progress) * speedMul;

        const startX = Phaser.Math.Clamp(this.dadX + Phaser.Math.Between(-26, 26), 70, GAME_W - 70);
        const startY = 345;

        let destX;
        if (targetX !== null) {
            destX = targetX;
        } else if (Math.random() < this.shift.aimChance) {
            destX = this.clerkX + Phaser.Math.Between(-55, 55);
        } else {
            destX = Phaser.Math.Between(52, GAME_W - 52);
        }
        destX = Phaser.Math.Clamp(destX, 46, GAME_W - 46);

        const texMap = {
            tea: 'proj-tea',
            burger: 'proj-burger',
            tray: 'proj-tray',
            fries: 'proj-fries',
            towel: 'proj-towel'
        };

        const isTowel = type === 'towel';
        const shadow = this.add.ellipse(startX, startY + 26, type === 'tray' ? 68 : 42, 14, 0x0f172a, 0.28).setDepth(9);
        const spr = this.add.image(startX, startY, texMap[type] || 'proj-tea').setDepth(isTowel ? 13 : 12);

        const baseScale = type === 'tray' ? 0.38
            : (type === 'burger' ? 0.26
            : (type === 'fries' ? 0.27
            : (isTowel ? 0.27 : 0.28)));
        const endScale = baseScale * 1.38;
        spr.setScale(baseScale);

        let glow = null;
        if (isTowel) {
            glow = this.add.image(startX, startY, glowKey(this, 0x38bdf8)).setBlendMode(ADD).setScale(0.7).setAlpha(0.7).setDepth(11);
        }

        const dx = destX - startX;
        const dy = (this.clerkY - 40) - startY;
        const baseAngle = Math.atan2(dy, dx) + angleSpread;
        const vx = Math.cos(baseAngle) * baseSpeed;
        const vy = Math.sin(baseAngle) * baseSpeed;

        if (!isTowel) {
            this.setDadThrowPose(0.22);
            audioEngine.playThrowWhoosh();
        }

        const hitbox = type === 'tray'
            ? { rx: 44, ry: 22, dmg: this.shift.hitDamage + 4 }
            : (type === 'fries'
                ? { rx: 24, ry: 24, dmg: Math.max(12, this.shift.hitDamage - 4) }
                : (type === 'burger'
                    ? { rx: 28, ry: 26, dmg: this.shift.hitDamage }
                    : { rx: 26, ry: 28, dmg: this.shift.hitDamage }));

        this.projectiles.push({
            type,
            spr,
            shadow,
            glow,
            x: startX,
            y: startY,
            vx,
            vy,
            baseScale,
            endScale,
            rotSpeed: isTowel ? 0.9 : Phaser.Math.FloatBetween(-3.8, 3.8),
            rx: hitbox.rx,
            ry: hitbox.ry,
            dmg: hitbox.dmg,
            grazed: false,
            isTowel
        });
    }

    triggerRageWave(ev) {
        if (this.isGameOver) return;
        const def = RAGE_WAVES[ev.kind];
        audioEngine.playDadWaveShout(def.shout, def.voiceKey || 'voice-dad-ban-bins');
        this.showActorBubble(this.dadBubble, this.dadX, 206, def.shout, {
            fill: 0xfef08a, color: '#991b1b', stroke: 0xc8102e, fontSize: '14.5px', holdMs: 1350
        });

        if (ev.kind === 'trash_ban') {
            const count = this.shift.waveMulti;
            const spread = 0.55;
            for (let i = 0; i < count; i++) {
                const a = -spread / 2 + (spread * i) / Math.max(1, count - 1);
                this.spawnProjectile('tea', this.clerkX, 0.96, a);
            }
        } else if (ev.kind === 'tray_toss') {
            this.spawnProjectile('tray', this.clerkX, 0.92, 0);
            this.time.delayedCall(260, () => {
                if (!this.isGameOver) this.spawnProjectile('tea', Phaser.Math.Between(90, GAME_W - 90), 1.05, 0);
            });
        } else if (ev.kind === 'burger_toss') {
            for (let i = 0; i < 4; i++) {
                this.time.delayedCall(i * 150, () => {
                    if (!this.isGameOver) {
                        const kind = i % 2 === 0 ? 'burger' : 'fries';
                        this.spawnProjectile(kind, Phaser.Math.Between(65, GAME_W - 65), 1.06, 0);
                    }
                });
            }
        } else if (ev.kind === 'frenzy') {
            const burst = this.shift.waveMulti + 2;
            for (let i = 0; i < burst; i++) {
                this.time.delayedCall(i * 120, () => {
                    if (!this.isGameOver) {
                        const kind = i === 3 ? 'tray' : (i % 3 === 1 ? 'burger' : (i % 3 === 2 ? 'fries' : 'tea'));
                        this.spawnProjectile(kind, null, 1.12, 0);
                    }
                });
            }
        }
    }

    handleHit(proj) {
        if (this.isGameOver) return;
        this.hitCount++;
        this.combo = 0;
        this.hp = Math.max(0, this.hp - proj.dmg);
        this.invulnTimer = 0.95;

        this.clerkSpr.setTexture('clerk-back-soaked').setScale(this.clerkSoakedScale);

        let line = '好冰！等一下！';
        try { line = audioEngine.playClerkHitShout() || line; } catch (_) {}
        this.showActorBubble(this.clerkBubble, this.clerkX, this.clerkY - 295, line, {
            fill: 0xffffff, color: '#991b1b', stroke: 0xef4444, fontSize: '14px', holdMs: 1150
        });

        this.cameras.main.shake(320, 0.016);
        this.teaSplashEmitter.explode(22, this.clerkX, this.clerkY - 150);
        this.iceSplashEmitter.explode(10, this.clerkX, this.clerkY - 150);

        this.teaVignette.setAlpha(0.95);
        this.tweens.add({ targets: this.teaVignette, alpha: 0, duration: 760, ease: 'Quad.easeOut' });
        this.flashRect.setAlpha(0.28);
        this.tweens.add({ targets: this.flashRect, alpha: 0, duration: 240 });

        this.tweens.killTweensOf(this.cutinCard);
        this.cutinCard.setAlpha(1).setX(GAME_W + 100);
        this.tweens.add({
            targets: this.cutinCard,
            x: GAME_W - 118,
            duration: 180,
            ease: 'Back.easeOut',
            onComplete: () => {
                if (!this.isGameOver && this.cutinCard && this.cutinCard.active) {
                    this.tweens.add({ targets: this.cutinCard, alpha: 0, delay: 560, duration: 220 });
                }
            }
        });

        this.spawnFloatingPill(this.clerkX, this.clerkY - 255, `-${proj.dmg} HP`, '#fca5a5', 0x7f1d1d);
        this.updateHPBar();

        if (this.hp <= 0) {
            this.endShift(false);
        }
    }

    handleNearMiss(proj) {
        if (this.isGameOver) return;
        proj.grazed = true;
        this.nearMissCount++;
        this.combo++;
        if (this.combo > this.maxCombo) this.maxCombo = this.combo;

        const pts = Math.round(80 * this.shift.scoreMultiplier * (1 + Math.min(2, this.combo * 0.1)));
        this.score += pts;
        audioEngine.playNearMiss();
        this.sparkEmitter.explode(10, (this.clerkX + proj.x) / 2, this.clerkY - 110);

        // 節流並偏移到人物外側顯示，絕不遮住背對著的男店員本體
        if (this.elapsed - this.lastNearMissAt >= 0.28) {
            this.lastNearMissAt = this.elapsed;
            const side = proj.x >= this.clerkX ? 1 : -1;
            const laneOffset = (this.nearMissCount % 3) * 32;
            const fx = Phaser.Math.Clamp(this.clerkX + side * 88, 78, GAME_W - 78);
            const fy = this.clerkY - 210 - laneOffset;
            this.spawnFloatingPill(fx, fy, `⚡ 擦身 +${pts}`, '#7dd3fc', 0x0f172a);
        }
    }

    handleTowelPickup() {
        if (this.isGameOver) return;
        const heal = 14;
        this.hp = Math.min(this.maxHp, this.hp + heal);
        const pts = Math.round(250 * this.shift.scoreMultiplier);
        this.score += pts;
        audioEngine.playPickupTowel();
        this.sparkEmitter.explode(16, this.clerkX, this.clerkY - 120);
        this.spawnFloatingPill(this.clerkX, this.clerkY - 255, `🧼 擦乾 +${heal} HP`, '#86efac', 0x14532d);
        this.updateHPBar();
    }

    spawnFloatingPill(x, y, msg, color = '#ffc72c', bgHex = 0x0f172a) {
        const cx = Phaser.Math.Clamp(x, 76, GAME_W - 76);
        const txt = this.add.text(0, 0, msg, {
            fontFamily: FONT_UI, fontSize: '13.5px', fontStyle: 'bold', color
        }).setOrigin(0.5);
        const pw = txt.width + 18;
        const ph = txt.height + 8;
        const bg = this.add.graphics();
        bg.fillStyle(bgHex, 0.82).fillRoundedRect(-pw / 2, -ph / 2, pw, ph, ph / 2);
        bg.lineStyle(1, 0xffffff, 0.25).strokeRoundedRect(-pw / 2, -ph / 2, pw, ph, ph / 2);

        const pill = this.add.container(cx, y, [bg, txt]).setDepth(34).setScale(0.75);
        this.tweens.add({ targets: pill, scale: 1, duration: 110, ease: 'Back.easeOut' });
        this.tweens.add({ targets: pill, y: y - 42, alpha: 0, duration: 680, onComplete: () => pill.destroy() });
    }

    updateHPBar() {
        const ratio = Phaser.Math.Clamp(this.hp / this.maxHp, 0, 1);
        this.tweens.add({
            targets: this.hpFill,
            width: Math.max(0, (this.hpBarW - 4) * ratio),
            duration: 140
        });
        const col = ratio > 0.55 ? 0x22c55e : (ratio > 0.28 ? 0xf59e0b : 0xef4444);
        this.hpFill.setFillStyle(col, 1);
        this.hpTxt.setText(`${Math.ceil(this.hp)} / ${this.maxHp}`);
    }

    update(time, delta) {
        if (this.isGameOver) return;
        const dt = Math.min(delta, 50) / 1000;

        const moveSpd = 500;
        if (this.keys.LEFT?.isDown || this.keys.A?.isDown) {
            this.clerkX = Phaser.Math.Clamp(this.clerkX - moveSpd * dt, 56, GAME_W - 56);
        }
        if (this.keys.RIGHT?.isDown || this.keys.D?.isDown) {
            this.clerkX = Phaser.Math.Clamp(this.clerkX + moveSpd * dt, 56, GAME_W - 56);
        }

        const vx = (this.clerkX - this.clerkPrevX) / Math.max(0.001, dt);
        this.clerkPrevX = this.clerkX;
        this.clerkSpr.x = this.clerkX;
        this.clerkShadow.x = this.clerkX;
        const targetAngle = Phaser.Math.Clamp(vx * 0.015, -7, 7);
        this.clerkSpr.angle = Phaser.Math.Linear(this.clerkSpr.angle, targetAngle, 0.25);

        if (this.invulnTimer > 0) {
            this.invulnTimer -= dt;
            this.clerkSpr.setAlpha(Math.sin(time * 0.03) > 0 ? 1 : 0.48);
            if (this.invulnTimer <= 0) {
                this.clerkSpr.setAlpha(1).setTexture('clerk-back-dodge').setScale(this.clerkDodgeScale);
            }
        }

        if (this.dadThrowPoseTimer > 0) {
            this.dadThrowPoseTimer -= dt;
            if (this.dadThrowPoseTimer <= 0) {
                this.dadSpr.setTexture('dad-idle').setScale(this.dadIdleScale);
            }
        }

        if (!this.combatStarted) return;

        this.elapsed += dt;
        const remaining = Math.max(0, SHIFT_DURATION - this.elapsed);
        this.timeTxt.setText(`⏱️ ${remaining.toFixed(1)}s`);
        if (remaining <= 10) this.timeTxt.setColor('#fb7185');
        this.shiftProgFill.width = (GAME_W - 260) * Phaser.Math.Clamp(this.elapsed / SHIFT_DURATION, 0, 1);

        const progress = Phaser.Math.Clamp(this.elapsed / SHIFT_DURATION, 0, 1);
        audioEngine.setIntensity(0.25 + progress * 0.75);

        for (let i = ANGER_STAGES.length - 1; i >= 0; i--) {
            if (this.elapsed >= ANGER_STAGES[i].minTime) {
                if (i !== this.stageIdx) {
                    this.stageIdx = i;
                    const st = ANGER_STAGES[i];
                    this.stageBadge.destroy();
                    this.stageBadge = addPillBadge(this, GAME_W / 2 - 6, 74, st.label, {
                        fill: hexColor(st.color), color: '#ffffff', fontSize: '11.5px', padX: 11, padY: 4, depth: 42
                    });
                    this.showWarnBanner(`⚠️ 怒氣升高：${st.label}！`, st.color);
                }
                break;
            }
        }

        if (this.elapsed >= SHIFT_DURATION) {
            this.endShift(true);
            return;
        }

        this.score += (42 * this.shift.scoreMultiplier) * dt;

        if (Math.abs(this.dadTargetX - this.dadX) < 12) {
            this.dadTargetX = Phaser.Math.Between(105, GAME_W - 105);
        }
        const dadMoveSpeed = 135 + progress * 125;
        this.dadX = Phaser.Math.Linear(this.dadX, this.dadTargetX, Math.min(1, (dadMoveSpeed * dt) / Math.max(1, Math.abs(this.dadTargetX - this.dadX))));
        this.dadSpr.x = this.dadX;
        this.dadShadow.x = this.dadX;

        for (const ev of this.shiftEvents) {
            if (ev.state === 'pending' && this.elapsed >= ev.at - EVENT_WARN) {
                ev.state = 'warn';
                audioEngine.playWarnAlert();
                this.showWarnBanner(RAGE_WAVES[ev.kind].banner, RAGE_WAVES[ev.kind].color);
            }
            if (ev.state === 'warn' && this.elapsed >= ev.at) {
                ev.state = 'done';
                this.triggerRageWave(ev);
            }
        }

        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) {
            const [s0, s1] = this.shift.spawnInterval;
            this.spawnTimer = Phaser.Math.Linear(s0, s1, progress) * Phaser.Math.FloatBetween(0.78, 1.15);

            const r = Math.random();
            let kind = 'tea';
            if (this.stageIdx >= 1 && r < 0.20) kind = 'burger';
            else if (this.stageIdx >= 1 && r < 0.34) kind = 'fries';
            else if (this.stageIdx >= 2 && r < 0.44) kind = 'tray';
            this.spawnProjectile(kind);
        }

        this.towelTimer -= dt;
        if (this.towelTimer <= 0) {
            this.towelTimer = this.shift.towelInterval;
            this.spawnProjectile('towel', Phaser.Math.Between(90, GAME_W - 90), 0.62, 0);
        }

        const clerkHitY = this.clerkY - 128;
        for (let i = this.projectiles.length - 1; i >= 0; i--) {
            const p = this.projectiles[i];
            if (!p || !p.spr || !p.spr.active) continue;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.spr.setPosition(p.x, p.y);
            p.spr.rotation += p.rotSpeed * dt;

            const tDepth = Phaser.Math.Clamp((p.y - 345) / 520, 0, 1);
            const curScale = Phaser.Math.Linear(p.baseScale, p.endScale, tDepth);
            p.spr.setScale(curScale);
            p.shadow.setPosition(p.x, p.y + 36).setScale(0.7 + tDepth * 0.45);
            if (p.glow) p.glow.setPosition(p.x, p.y);

            const dx = Math.abs(p.x - this.clerkX);
            const dy = Math.abs(p.y - clerkHitY);

            if (p.isTowel) {
                if (dx < 52 && dy < 84) {
                    this.destroyProjectile(i);
                    this.handleTowelPickup();
                    continue;
                }
            } else {
                const hitW = p.rx + 32;
                const hitH = p.ry + 58;
                if (this.invulnTimer <= 0 && dx < hitW && dy < hitH) {
                    this.destroyProjectile(i);
                    this.handleHit(p);
                    if (this.isGameOver) return;
                    continue;
                }
                if (!p.grazed && dx < hitW + 34 && dy < hitH + 26) {
                    this.handleNearMiss(p);
                }
            }

            if (p.y > GAME_H + 70 || p.x < -80 || p.x > GAME_W + 80) {
                if (!p.isTowel) {
                    this.dodgedCount++;
                    this.combo++;
                    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
                    const mult = 1 + Math.min(2, this.combo * 0.05);
                    this.score += 32 * this.shift.scoreMultiplier * mult;
                }
                this.destroyProjectile(i);
            }
        }

        this.scoreTxt.setText(Math.floor(this.score).toLocaleString());
        this.comboTxt.setText(this.combo >= 3
            ? `🔥 閃避連擊 x${this.combo}（${this.shift.difficultyLabel}）`
            : `${this.shift.difficultyLabel} x${this.shift.scoreMultiplier.toFixed(1)}`);
    }

    destroyProjectile(idx) {
        const p = this.projectiles[idx];
        if (!p) return;
        p.spr.destroy();
        p.shadow.destroy();
        if (p.glow) p.glow.destroy();
        this.projectiles.splice(idx, 1);
    }

    endShift(survived) {
        if (this.isGameOver) return;
        this.isGameOver = true;
        this.combatStarted = false;
        this.dragPointerId = null;
        try { audioEngine.setIntensity(0.2); } catch (_) {}

        for (let i = this.projectiles.length - 1; i >= 0; i--) {
            this.destroyProjectile(i);
        }

        const hpBonus = survived ? Math.round(this.hp * 25 * this.shift.scoreMultiplier) : 0;
        if (survived) this.score += hpBonus;

        const finalScore = Math.floor(this.score);
        const isNewRecord = saveHighScore(finalScore);
        const rank = rankFor(finalScore);

        GAME_STATE.lastResult = {
            score: finalScore,
            survived,
            isNewRecord,
            shift: this.shift,
            rank,
            elapsedText: Math.min(SHIFT_DURATION, this.elapsed).toFixed(1),
            dodged: this.dodgedCount,
            nearMisses: this.nearMissCount,
            hits: this.hitCount,
            maxCombo: this.maxCombo
        };

        try {
            if (survived) {
                audioEngine.playClearFanfare();
                this.cameras.main.flash(420, 254, 243, 199);
                this.showWarnBanner(`🎉 撐過 60 秒！剩餘耐濕度獎勵 +${hpBonus.toLocaleString()}`, '#22c55e');
            } else {
                audioEngine.playGameOverSting();
                this.cameras.main.shake(380, 0.02);
                this.showWarnBanner('💦 耐濕度歸零！女店長急忙出來救場！', '#ef4444');
            }
        } catch (_) {}

        let transitioned = false;
        const goResult = () => {
            if (transitioned) return;
            transitioned = true;
            if (this.scene && this.sys && this.sys.isActive()) {
                this.scene.start('ResultScene');
            }
        };

        this.time.delayedCall(1180, () => {
            if (this.cameras && this.cameras.main) {
                this.cameras.main.once('camerafadeoutcomplete', goResult);
                this.cameras.main.fadeOut(380, 15, 23, 42);
            }
            this.time.delayedCall(450, goResult);
        });
    }
}
