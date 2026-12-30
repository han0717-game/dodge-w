/**
 * ============================================================================
 * 寫實 3D 透視速食店與立體軟陰影角色繪製器（2x Retina Canvas Art）
 * ============================================================================
 * - 採真實針孔透視投影（makeCamera）、石材微顆粒紋理、柔光高光與立體漸層軟陰影，
 *   呈現寫實數位插畫畫風，避免使用真實攝影照片引發肖像權與肖像相似爭議，
 *   亦徹底區隔《街友本色》的粗黑墨線與水彩網點風格。
 * - 劇情設定：
 *   1. 父女倆坐在垃圾桶旁吃東西，白衣男嘴巴吃著大麥克堡
 *   2. 男店員過來把垃圾桶垃圾往下壓，白衣男嫌臭怒嗆「很臭！我在吃東西！」
 *   3. 男店員無心回一聲「蛤？」，白衣男覺得被挑釁開始狂砸東西
 *   4. 遊戲畫面男店員全程「背對著」左右閃躲
 *   5. 結算畫面男的怒喊「兩個垃圾桶都不要再那邊用」，女店長鞠躬說「不好意思這杯飲料請你們喝」
 */

class RealisticArt {
    static rand(seed) {
        const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
        return x - Math.floor(x);
    }

    static getGrainPattern(ctx, key = 'terrazzo') {
        if (!RealisticArt._patterns) RealisticArt._patterns = {};
        if (RealisticArt._patterns[key]) return RealisticArt._patterns[key];
        const sz = 96;
        const c = document.createElement('canvas');
        c.width = sz;
        c.height = sz;
        const g = c.getContext('2d');
        const img = g.createImageData(sz, sz);
        for (let i = 0; i < img.data.length; i += 4) {
            const idx = i / 4;
            const r1 = RealisticArt.rand(idx * 1.37 + (key === 'concrete' ? 71 : 19));
            const r2 = RealisticArt.rand(idx * 3.91 + 41);
            if (key === 'concrete') {
                const v = r1 > 0.85 ? 215 : (r1 < 0.22 ? 62 : 128 + r2 * 40);
                img.data[i] = v;
                img.data[i + 1] = v;
                img.data[i + 2] = v + 3;
                img.data[i + 3] = r1 > 0.82 || r1 < 0.2 ? 26 : 12;
            } else {
                const v = r1 > 0.78 ? 248 : (r1 < 0.16 ? 132 : 210);
                img.data[i] = v;
                img.data[i + 1] = v - 5;
                img.data[i + 2] = v - 14;
                img.data[i + 3] = r1 > 0.84 || r1 < 0.14 ? 22 : 8;
            }
        }
        g.putImageData(img, 0, 0);
        const pat = ctx.createPattern(c, 'repeat');
        RealisticArt._patterns[key] = pat;
        return pat;
    }

    // 3D 針孔相機投影：世界座標 (X 左右公尺, Y 高度公尺, Z 景深公尺) -> 540x960
    static makeCamera(vpX = 250, vpY = 355, focal = 420, camY = 1.52) {
        return (X, Y, Z) => {
            const zSafe = Math.max(0.6, Z);
            const s = focal / zSafe;
            return {
                x: vpX + X * s,
                y: vpY - (Y - camY) * s,
                s
            };
        };
    }

    static fillPoly(ctx, pts, fill, stroke = null, lw = 0.8) {
        if (!pts.length) return;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
        ctx.closePath();
        if (fill) {
            ctx.fillStyle = fill;
            ctx.fill();
        }
        if (stroke) {
            ctx.strokeStyle = stroke;
            ctx.lineWidth = lw;
            ctx.stroke();
        }
    }

    static makeTex(scene, key, w, h, res, drawFn) {
        if (scene.textures.exists(key)) return;
        const tex = scene.textures.createCanvas(key, Math.round(w * res), Math.round(h * res));
        const ctx = tex.getContext();
        ctx.save();
        ctx.scale(res, res);
        drawFn(ctx, w, h);
        ctx.restore();
        tex.refresh();
    }

    static generateAllTextures(scene) {
        const W = GAME_W, H = GAME_H;
        const res = RENDER_SCALE;

        RealisticArt.makeTex(scene, 'cover', W, H, res, ctx => RealisticArt.drawCover(ctx, W, H));
        RealisticArt.makeTex(scene, 'story1', W, H, res, ctx => RealisticArt.drawStory1(ctx, W, H));
        RealisticArt.makeTex(scene, 'story2', W, H, res, ctx => RealisticArt.drawStory2(ctx, W, H));
        RealisticArt.makeTex(scene, 'story3', W, H, res, ctx => RealisticArt.drawStory3(ctx, W, H));
        RealisticArt.makeTex(scene, 'story4', W, H, res, ctx => RealisticArt.drawStory4(ctx, W, H));
        RealisticArt.makeTex(scene, 'bg-play', W, H, res, ctx => RealisticArt.drawPlayArena(ctx, W, H));
        RealisticArt.makeTex(scene, 'hit-cutin', 192, 256, res, ctx => RealisticArt.drawHitCutin(ctx, 192, 256));
        RealisticArt.makeTex(scene, 'result-aftermath', W, 535, res, ctx => RealisticArt.drawResultAftermath(ctx, W, 535));

        // 遊戲角色去背圖（男店員背對著 + 側面／正面老爸 + 飛來的大麥克堡）
        RealisticArt.makeTex(scene, 'clerk-back-dodge', 220, 360, res, ctx => RealisticArt.drawMaleClerkBack(ctx, 110, 344, 1.0, false));
        RealisticArt.makeTex(scene, 'clerk-back-soaked', 250, 360, res, ctx => RealisticArt.drawMaleClerkBack(ctx, 125, 344, 1.0, true));
        RealisticArt.makeTex(scene, 'dad-idle', 240, 360, res, ctx => RealisticArt.drawDadFront(ctx, 120, 344, 1.0, 'idle'));
        RealisticArt.makeTex(scene, 'dad-throw', 260, 360, res, ctx => RealisticArt.drawDadFront(ctx, 130, 344, 1.0, 'throw'));
        RealisticArt.makeTex(scene, 'proj-burger', 140, 140, res, ctx => RealisticArt.drawBurgerProp(ctx, 70, 70, 48));
    }

    // ========================================================================
    // 1. 3D 寫實速食店內裝場景（石材牆、走廊不鏽鋼門框、大理石地磚、雙垃圾桶、條紋椅）
    // ========================================================================
    static drawFastFoodRoom(ctx, W, H, cam, opts = {}) {
        // A. 天花板輕鋼架與嵌燈
        const ceilGrad = ctx.createLinearGradient(0, 0, 0, 175);
        ceilGrad.addColorStop(0, '#474c54');
        ceilGrad.addColorStop(1, '#686e77');
        ctx.fillStyle = ceilGrad;
        ctx.fillRect(0, 0, W, 175);

        for (let z = 2.0; z <= 9.0; z += 1.4) {
            const pL = cam(-4.5, 2.85, z);
            const pR = cam(4.5, 2.85, z);
            ctx.strokeStyle = 'rgba(30, 35, 42, 0.32)';
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(pL.x, pL.y); ctx.lineTo(pR.x, pR.y); ctx.stroke();
        }
        // 天花板 LED 暖白嵌燈
        [[-1.1, 3.6], [0.4, 3.8], [1.6, 4.4], [-0.4, 6.2], [1.2, 6.8]].forEach(([lx, lz]) => {
            const lp = cam(lx, 2.84, lz);
            const r = Math.max(4, lp.s * 0.09);
            const glow = ctx.createRadialGradient(lp.x, lp.y, 1, lp.x, lp.y, r * 4.5);
            glow.addColorStop(0, 'rgba(255, 248, 226, 0.95)');
            glow.addColorStop(0.35, 'rgba(255, 232, 185, 0.35)');
            glow.addColorStop(1, 'rgba(255, 232, 185, 0)');
            ctx.fillStyle = glow;
            ctx.beginPath(); ctx.arc(lp.x, lp.y, r * 4.5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fffbeb';
            ctx.beginPath(); ctx.ellipse(lp.x, lp.y, r, r * 0.52, 0, 0, Math.PI * 2); ctx.fill();
        });

        // B. 後方灰色水磨石磚牆與走廊通道
        const backZ = 7.4;
        const wBL = cam(-4.5, 0, backZ);
        const wBR = cam(4.5, 0, backZ);
        const wTR = cam(4.5, 2.85, backZ);
        const wTL = cam(-4.5, 2.85, backZ);
        const wallG = ctx.createLinearGradient(0, wTL.y, 0, wBL.y);
        wallG.addColorStop(0, '#5a5f66');
        wallG.addColorStop(0.55, '#72777e');
        wallG.addColorStop(1, '#5d6168');
        RealisticArt.fillPoly(ctx, [wBL, wBR, wTR, wTL], wallG);

        // 水磨石肌理疊加 + 磚縫
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(wBL.x, wBL.y); ctx.lineTo(wBR.x, wBR.y); ctx.lineTo(wTR.x, wTR.y); ctx.lineTo(wTL.x, wTL.y);
        ctx.closePath(); ctx.clip();
        ctx.fillStyle = RealisticArt.getGrainPattern(ctx, 'concrete');
        ctx.fillRect(0, 0, W, wBL.y);
        for (let gy = 0.4; gy < 2.85; gy += 0.42) {
            const g0 = cam(-4.5, gy, backZ);
            const g1 = cam(4.5, gy, backZ);
            ctx.strokeStyle = 'rgba(20, 24, 30, 0.2)';
            ctx.lineWidth = 0.8;
            ctx.beginPath(); ctx.moveTo(g0.x, g0.y); ctx.lineTo(g1.x, g1.y); ctx.stroke();
        }
        for (let gx = -3.6; gx <= 3.6; gx += 0.72) {
            const g0 = cam(gx, 0, backZ);
            const g1 = cam(gx, 2.85, backZ);
            ctx.strokeStyle = 'rgba(20, 24, 30, 0.16)';
            ctx.beginPath(); ctx.moveTo(g0.x, g0.y); ctx.lineTo(g1.x, g1.y); ctx.stroke();
        }
        ctx.restore();

        // 左後洗手間走廊深邃門框（不鏽鋼門框）
        const dBL = cam(-1.85, 0, backZ);
        const dBR = cam(-0.55, 0, backZ);
        const dTR = cam(-0.55, 2.38, backZ);
        const dTL = cam(-1.85, 2.38, backZ);
        const hallG = ctx.createLinearGradient(dBL.x, dTL.y, dBR.x, dBL.y);
        hallG.addColorStop(0, '#1e2126');
        hallG.addColorStop(0.5, '#373b42');
        hallG.addColorStop(1, '#262930');
        RealisticArt.fillPoly(ctx, [dBL, dBR, dTR, dTL], hallG);
        // 走廊不鏽鋼門框高光
        ctx.strokeStyle = '#9ca3af';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(dBL.x, dBL.y); ctx.lineTo(dTL.x, dTL.y); ctx.lineTo(dTR.x, dTR.y); ctx.lineTo(dBR.x, dBR.y);
        ctx.stroke();

        // 最左側暖米黃色隔間牆與黑框玻璃窗
        const lw0 = cam(-2.05, 0, 2.6);
        const lw1 = cam(-2.05, 0, backZ);
        const lw2 = cam(-2.05, 2.85, backZ);
        const lw3 = cam(-2.05, 2.85, 2.6);
        const warmWall = ctx.createLinearGradient(lw0.x, 0, lw1.x, 0);
        warmWall.addColorStop(0, '#e3be88');
        warmWall.addColorStop(1, '#b89462');
        RealisticArt.fillPoly(ctx, [lw0, lw1, lw2, lw3], warmWall);

        // 左牆黑框霧面窗
        const win0 = cam(-2.03, 1.08, 3.2);
        const win1 = cam(-2.03, 1.08, 5.2);
        const win2 = cam(-2.03, 2.65, 5.2);
        const win3 = cam(-2.03, 2.65, 3.2);
        const winGrad = ctx.createLinearGradient(win0.x, win3.y, win1.x, win0.y);
        winGrad.addColorStop(0, '#2a303a');
        winGrad.addColorStop(0.5, '#191d24');
        winGrad.addColorStop(1, '#3b424d');
        RealisticArt.fillPoly(ctx, [win0, win1, win2, win3], winGrad, '#0f1216', 5);

        // 後牆小掛畫
        const pic0 = cam(0.05, 1.55, backZ - 0.02);
        const pic1 = cam(0.68, 1.55, backZ - 0.02);
        const pic2 = cam(0.68, 2.28, backZ - 0.02);
        const pic3 = cam(0.05, 2.28, backZ - 0.02);
        RealisticArt.fillPoly(ctx, [pic0, pic1, pic2, pic3], '#f1ece1', '#18181b', 3.5);

        // C. 米白大理石地磚（透視磚縫 + 暖光反射 + 細膩紋理）
        const fl0 = cam(-4.5, 0, 0.8);
        const fl1 = cam(4.5, 0, 0.8);
        const fl2 = cam(4.5, 0, backZ);
        const fl3 = cam(-4.5, 0, backZ);
        const flG = ctx.createLinearGradient(0, fl3.y, 0, H);
        flG.addColorStop(0, '#cfc7b8');
        flG.addColorStop(0.35, '#ddd6c7');
        flG.addColorStop(1, '#e6e0d2');
        RealisticArt.fillPoly(ctx, [fl0, fl1, fl2, fl3], flG);

        // 透視地磚格線
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(fl0.x, fl0.y); ctx.lineTo(fl1.x, fl1.y); ctx.lineTo(fl2.x, fl2.y); ctx.lineTo(fl3.x, fl3.y);
        ctx.closePath(); ctx.clip();
        ctx.fillStyle = RealisticArt.getGrainPattern(ctx, 'terrazzo');
        ctx.fillRect(0, fl3.y, W, H - fl3.y);

        // 地板暖色柔和燈光倒影
        const floorPool = ctx.createRadialGradient(W * 0.48, (fl3.y + H) * 0.46, 15, W * 0.48, (fl3.y + H) * 0.46, 260);
        floorPool.addColorStop(0, 'rgba(255, 245, 222, 0.34)');
        floorPool.addColorStop(1, 'rgba(255, 245, 222, 0)');
        ctx.fillStyle = floorPool;
        ctx.fillRect(0, fl3.y, W, H - fl3.y);

        ctx.strokeStyle = 'rgba(120, 110, 96, 0.28)';
        ctx.lineWidth = 1;
        for (let z = 1.0; z <= backZ; z += 0.68) {
            const p0 = cam(-4.5, 0, z);
            const p1 = cam(4.5, 0, z);
            ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
        }
        for (let x = -3.6; x <= 3.6; x += 0.68) {
            const p0 = cam(x, 0, 0.8);
            const p1 = cam(x, 0, backZ);
            ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
        }
        ctx.restore();

        // D. 右側「兩個木紋＋黑框雙垃圾桶與回收分類台」（核心地標）
        RealisticArt.drawTrashStation(ctx, cam, opts.trashOpen || false);

        // E. 左側用餐區（米白長椅＋木餐桌＋黑白條紋椅背餐椅）
        RealisticArt.drawLeftBooth(ctx, cam);
    }

    static drawTrashStation(ctx, cam, trashOpen = false) {
        const zFront = 4.95;
        const zBack = 6.95;
        const xLeft = 0.72;
        const xRight = 2.55;

        // 1. 背面暖木色背板牆
        const b0 = cam(xLeft, 0.9, zBack);
        const b1 = cam(xRight, 0.9, zBack);
        const b2 = cam(xRight, 2.28, zBack);
        const b3 = cam(xLeft, 2.28, zBack);
        const boardG = ctx.createLinearGradient(b0.x, b3.y, b1.x, b0.y);
        boardG.addColorStop(0, '#c69258');
        boardG.addColorStop(1, '#a16e3b');
        RealisticArt.fillPoly(ctx, [b0, b1, b2, b3], boardG, '#1e293b', 1.4);

        // 垃圾分類標示牌（藍／綠／紅／橘四塊）
        const signs = [
            { x0: 0.80, x1: 1.15, col: '#1d4ed8', icon: 'recycle' },
            { x0: 1.22, x1: 1.58, col: '#15803d', icon: 'cup' },
            { x0: 1.65, x1: 2.02, col: '#b91c1c', icon: 'trash' },
            { x0: 2.08, x1: 2.45, col: '#d97706', icon: 'tray' }
        ];
        signs.forEach(sg => {
            const s0 = cam(sg.x0, 1.84, zBack - 0.02);
            const s1 = cam(sg.x1, 1.84, zBack - 0.02);
            const s2 = cam(sg.x1, 2.06, zBack - 0.02);
            const s3 = cam(sg.x0, 2.06, zBack - 0.02);
            RealisticArt.fillPoly(ctx, [s0, s1, s2, s3], sg.col, 'rgba(255,255,255,0.45)', 0.9);
            // 簡易白色圖示線條
            const cx = (s0.x + s1.x) / 2;
            const cy = (s0.y + s3.y) / 2;
            ctx.fillStyle = 'rgba(255,255,255,0.9)';
            ctx.fillRect(cx - 5, cy - 3, 10, 6);
        });

        // 餐盤置物層架與黑色餐盤疊
        const sh0 = cam(xLeft + 0.08, 1.45, zBack - 0.35);
        const sh1 = cam(xRight - 0.12, 1.45, zBack - 0.35);
        const sh2 = cam(xRight - 0.12, 1.48, zBack);
        const sh3 = cam(xLeft + 0.08, 1.48, zBack);
        RealisticArt.fillPoly(ctx, [sh0, sh1, sh2, sh3], '#3f352c', '#18181b', 1);

        // 疊起來的黑色塑膠托盤
        for (let k = 0; k < 5; k++) {
            const yT = 1.49 + k * 0.028;
            const t0 = cam(1.38, yT, zBack - 0.32);
            const t1 = cam(2.15, yT, zBack - 0.32);
            const t2 = cam(2.15, yT + 0.018, zBack - 0.04);
            const t3 = cam(1.38, yT + 0.018, zBack - 0.04);
            RealisticArt.fillPoly(ctx, [t0, t1, t2, t3], k % 2 ? '#18181b' : '#27272a', 'rgba(255,255,255,0.12)', 0.5);
        }
        // 綠色清潔噴瓶
        const spB = cam(1.06, 1.49, zBack - 0.18);
        const spT = cam(1.06, 1.72, zBack - 0.18);
        ctx.fillStyle = '#16a34a';
        ctx.fillRect(spB.x - 6, spT.y + 8, 12, spB.y - spT.y - 8);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(spT.x - 3, spT.y, 8, 8);

        // 2. 地面接觸陰影
        const ao0 = cam(xLeft - 0.14, 0, zFront - 0.12);
        const ao1 = cam(xRight + 0.1, 0, zFront - 0.12);
        const ao2 = cam(xRight + 0.1, 0, zBack + 0.05);
        const ao3 = cam(xLeft - 0.14, 0, zBack + 0.05);
        RealisticArt.fillPoly(ctx, [ao0, ao1, ao2, ao3], 'rgba(15, 23, 42, 0.25)');

        // 3. 兩個並排的黑色框架＋木紋門垃圾桶櫃（桶 1：一般垃圾、桶 2：回收）
        const bins = [
            { z0: zFront, z1: (zFront + zBack) / 2 - 0.04 },
            { z0: (zFront + zBack) / 2 + 0.04, z1: zBack }
        ];
        bins.forEach((bn, idx) => {
            const h = 1.04;
            // 左面（面對走廊通道的木紋門板＋黑框）
            const l0 = cam(xLeft, 0, bn.z0);
            const l1 = cam(xLeft, 0, bn.z1);
            const l2 = cam(xLeft, h, bn.z1);
            const l3 = cam(xLeft, h, bn.z0);
            RealisticArt.fillPoly(ctx, [l0, l1, l2, l3], '#1f2328', '#0f1216', 1.2);

            // 內嵌木紋門板
            const m0 = cam(xLeft - 0.005, 0.05, bn.z0 + 0.08);
            const m1 = cam(xLeft - 0.005, 0.05, bn.z1 - 0.08);
            const m2 = cam(xLeft - 0.005, h - 0.12, bn.z1 - 0.08);
            const m3 = cam(xLeft - 0.005, h - 0.12, bn.z0 + 0.08);
            const doorG = ctx.createLinearGradient(m0.x, m3.y, m1.x, m0.y);
            doorG.addColorStop(0, '#b58456');
            doorG.addColorStop(1, '#8d5f37');
            RealisticArt.fillPoly(ctx, [m0, m1, m2, m3], doorG, '#18181b', 1);

            // 門上分類標籤（藍/紅）
            const tg0 = cam(xLeft - 0.008, h - 0.34, bn.z0 + 0.16);
            const tg1 = cam(xLeft - 0.008, h - 0.34, bn.z1 - 0.16);
            const tg2 = cam(xLeft - 0.008, h - 0.20, bn.z1 - 0.16);
            const tg3 = cam(xLeft - 0.008, h - 0.20, bn.z0 + 0.16);
            RealisticArt.fillPoly(ctx, [tg0, tg1, tg2, tg3], idx === 0 ? '#1d4ed8' : '#b91c1c');

            // 櫃體正面（朝鏡頭）
            const f0 = cam(xLeft, 0, bn.z0);
            const f1 = cam(xRight, 0, bn.z0);
            const f2 = cam(xRight, h, bn.z0);
            const f3 = cam(xLeft, h, bn.z0);
            RealisticArt.fillPoly(ctx, [f0, f1, f2, f3], '#17191d', '#0b0d10', 1.2);

            // 頂面（黑色不鏽鋼＋投入口＋小把手）
            const t0 = cam(xLeft, h, bn.z0);
            const t1 = cam(xRight, h, bn.z0);
            const t2 = cam(xRight, h, bn.z1);
            const t3 = cam(xLeft, h, bn.z1);
            RealisticArt.fillPoly(ctx, [t0, t1, t2, t3], '#2a2e35', '#0f1216', 1);

            // 投入口暗洞（若 trashOpen 顯示滿出的垃圾袋／紙杯）
            const sl0 = cam(xLeft + 0.16, h + 0.005, bn.z0 + 0.14);
            const sl1 = cam(xRight - 0.45, h + 0.005, bn.z0 + 0.14);
            const sl2 = cam(xRight - 0.45, h + 0.005, bn.z1 - 0.14);
            const sl3 = cam(xLeft + 0.16, h + 0.005, bn.z1 - 0.14);
            RealisticArt.fillPoly(ctx, [sl0, sl1, sl2, sl3], '#090b0e', '#64748b', 1);

            if (trashOpen && idx === 0) {
                const pile = cam((xLeft + xRight - 0.3) / 2, h + 0.08, (bn.z0 + bn.z1) / 2);
                ctx.fillStyle = '#e2e8f0';
                ctx.beginPath(); ctx.ellipse(pile.x, pile.y, 18, 11, -0.2, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#dc2626';
                ctx.fillRect(pile.x - 10, pile.y - 6, 12, 9);
                ctx.fillStyle = '#f59e0b';
                ctx.beginPath(); ctx.arc(pile.x + 8, pile.y - 2, 6, 0, Math.PI * 2); ctx.fill();
            }

            // 兩個小金屬提把
            const hb = cam(xLeft + 0.15, h + 0.04, (bn.z0 + bn.z1) / 2);
            ctx.strokeStyle = '#9ca3af';
            ctx.lineWidth = 2.4;
            ctx.strokeRect(hb.x - 8, hb.y - 4, 16, 6);
        });
    }

    static drawLeftBooth(ctx, cam) {
        // 左側靠牆餐桌＋卡座＋黑白條紋椅背餐椅
        const tZ0 = 4.95, tZ1 = 6.25;
        const t0 = cam(-1.95, 0.74, tZ0);
        const t1 = cam(-1.12, 0.74, tZ0);
        const t2 = cam(-1.12, 0.74, tZ1);
        const t3 = cam(-1.95, 0.74, tZ1);
        // 桌腳陰影與黑鐵桌腳
        const foot = cam(-1.55, 0, 5.55);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
        ctx.beginPath(); ctx.ellipse(foot.x, foot.y, 44, 12, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#18181b';
        ctx.fillRect(foot.x - 5, t0.y, 10, foot.y - t0.y);

        // 木質桌面
        const tblG = ctx.createLinearGradient(t0.x, t3.y, t1.x, t0.y);
        tblG.addColorStop(0, '#c89e6d');
        tblG.addColorStop(1, '#a97b49');
        RealisticArt.fillPoly(ctx, [t0, t1, t2, t3], tblG, '#52381c', 1.4);

        // 桌上餐盤與紙袋
        const bag = cam(-1.62, 0.84, 5.45);
        ctx.fillStyle = '#e7d2ad';
        ctx.beginPath();
        ctx.moveTo(bag.x - 16, bag.y + 8);
        ctx.lineTo(bag.x - 12, bag.y - 16);
        ctx.lineTo(bag.x + 12, bag.y - 14);
        ctx.lineTo(bag.x + 16, bag.y + 8);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(90, 60, 30, 0.35)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // 經典黑白直條紋弧形椅背餐椅（前景空椅）
        RealisticArt.drawStripedChair(ctx, cam, -1.55, 4.15, 1.0);
        // 靠裡側椅子（小女孩坐這張）
        RealisticArt.drawStripedChair(ctx, cam, -1.18, 5.18, 0.86);
    }

    static drawStripedChair(ctx, cam, cx, z, scaleFactor = 1.0) {
        const pSeat = cam(cx, 0.45, z);
        const s = (pSeat.s / 90) * scaleFactor;
        const w = 68 * s;
        const legH = 66 * s;

        ctx.save();
        // 地板接觸陰影
        ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
        ctx.beginPath(); ctx.ellipse(pSeat.x, pSeat.y + legH, w * 0.52, 9 * s, 0, 0, Math.PI * 2); ctx.fill();

        // 細黑鐵椅腳
        ctx.strokeStyle = '#18181b';
        ctx.lineWidth = Math.max(2, 3 * s);
        ctx.lineCap = 'round';
        [[-0.38, 0.44], [0.38, 0.44], [-0.26, 0.22], [0.26, 0.22]].forEach(([ox, oz]) => {
            ctx.beginPath();
            ctx.moveTo(pSeat.x + ox * w * 0.85, pSeat.y);
            ctx.lineTo(pSeat.x + ox * w, pSeat.y + legH * (oz * 2.1));
            ctx.stroke();
        });

        // 坐墊
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.ellipse(pSeat.x, pSeat.y, w * 0.48, 12 * s, 0, 0, Math.PI * 2);
        ctx.fill();

        // 黑白條紋弧形椅背
        const bx = pSeat.x - w * 0.46;
        const by = pSeat.y - 44 * s;
        const bw = w * 0.92;
        const bh = 38 * s;
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 12 * s);
        ctx.fillStyle = '#f8fafc';
        ctx.fill();
        ctx.clip();
        ctx.fillStyle = '#18181b';
        for (let sx = bx; sx < bx + bw; sx += 5.5 * s) {
            ctx.fillRect(sx, by, 2.5 * s, bh);
        }
        ctx.restore();

        // 黑框金屬靠背外環
        ctx.strokeStyle = '#18181b';
        ctx.lineWidth = Math.max(2.2, 3.2 * s);
        ctx.beginPath();
        ctx.moveTo(pSeat.x - w * 0.16, pSeat.y - 54 * s);
        ctx.quadraticCurveTo(pSeat.x, pSeat.y - 68 * s, pSeat.x + w * 0.16, pSeat.y - 54 * s);
        ctx.lineTo(pSeat.x + w * 0.36, pSeat.y);
        ctx.moveTo(pSeat.x - w * 0.16, pSeat.y - 54 * s);
        ctx.lineTo(pSeat.x - w * 0.36, pSeat.y);
        ctx.stroke();
        ctx.restore();
    }

    // ========================================================================
    // 2. 寫實立體漸層角色繪製器（無粗黑漫畫線稿，採用自然光影立體感）
    // ========================================================================

    // 大麥克風雙層芝麻漢堡道具（大麥克堡）
    static drawBurgerProp(ctx, cx, cy, r = 18) {
        ctx.save();
        ctx.translate(cx, cy);
        // 下層麵包
        const botG = ctx.createLinearGradient(0, 0, 0, r * 0.7);
        botG.addColorStop(0, '#eab364');
        botG.addColorStop(1, '#b8762d');
        ctx.fillStyle = botG;
        ctx.beginPath();
        ctx.roundRect(-r * 0.85, r * 0.25, r * 1.7, r * 0.42, r * 0.18);
        ctx.fill();

        // 雙層煎牛肉排 + 融化起司 + 中層麵包 + 翠綠生菜
        const drawPatty = (y) => {
            const pG = ctx.createLinearGradient(0, y - r * 0.15, 0, y + r * 0.15);
            pG.addColorStop(0, '#6b3a24');
            pG.addColorStop(1, '#3b1d10');
            ctx.fillStyle = pG;
            ctx.beginPath();
            ctx.roundRect(-r * 0.9, y - r * 0.14, r * 1.8, r * 0.28, r * 0.12);
            ctx.fill();
        };
        drawPatty(r * 0.14);
        // 融化黃起司
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.moveTo(-r * 0.82, r * 0.02);
        ctx.lineTo(r * 0.82, r * 0.02);
        ctx.lineTo(r * 0.25, r * 0.24);
        ctx.lineTo(-r * 0.45, r * 0.18);
        ctx.closePath();
        ctx.fill();
        // 中間麵包層
        ctx.fillStyle = '#dfa353';
        ctx.beginPath();
        ctx.roundRect(-r * 0.86, -r * 0.16, r * 1.72, r * 0.22, r * 0.08);
        ctx.fill();
        // 碎生菜
        ctx.fillStyle = '#4ade80';
        for (let i = -3; i <= 3; i++) {
            ctx.beginPath();
            ctx.arc(i * r * 0.24, -r * 0.19, r * 0.18, 0, Math.PI * 2);
            ctx.fill();
        }
        drawPatty(-r * 0.34);

        // 上層圓頂芝麻麵包
        const topG = ctx.createRadialGradient(-r * 0.22, -r * 0.72, r * 0.1, 0, -r * 0.45, r);
        topG.addColorStop(0, '#f6cb7d');
        topG.addColorStop(0.55, '#d9913b');
        topG.addColorStop(1, '#9c5c19');
        ctx.fillStyle = topG;
        ctx.beginPath();
        ctx.arc(0, -r * 0.42, r * 0.88, Math.PI, 0);
        ctx.closePath();
        ctx.fill();

        // 白芝麻粒
        ctx.fillStyle = '#fef3c7';
        [[-0.45, -0.65], [-0.15, -0.82], [0.22, -0.78], [0.48, -0.62], [0.04, -0.58], [-0.32, -0.52]].forEach(([sx, sy]) => {
            ctx.beginPath();
            ctx.ellipse(sx * r, sy * r, r * 0.07, r * 0.04, 0.4, 0, Math.PI * 2);
            ctx.fill();
        });
        ctx.restore();
    }

    // 女兒（坐在條紋椅旁：粉紅長袖＋咖啡背心＋深色長褲球鞋＋低馬尾）
    static drawDaughter(ctx, cx, footY, scale = 1.0, mood = 'eat') {
        ctx.save();
        ctx.translate(cx, footY);
        ctx.scale(scale, scale);

        // 坐在椅面上的雙腿與白色運動鞋
        ctx.fillStyle = '#334155';
        ctx.beginPath(); ctx.roundRect(-16, -74, 14, 62, 5); ctx.fill();
        ctx.beginPath(); ctx.roundRect(2, -74, 14, 62, 5); ctx.fill();
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath(); ctx.roundRect(-18, -16, 17, 13, 5); ctx.fill();
        ctx.beginPath(); ctx.roundRect(1, -16, 17, 13, 5); ctx.fill();

        // 粉紅袖子手臂
        const armG = ctx.createLinearGradient(-22, -110, 22, -110);
        armG.addColorStop(0, '#f4a2b8');
        armG.addColorStop(1, '#cf758f');
        ctx.fillStyle = armG;
        ctx.beginPath(); ctx.roundRect(-24, -122, 11, 44, 5); ctx.fill();
        ctx.beginPath(); ctx.roundRect(13, -122, 11, 44, 5); ctx.fill();

        // 咖啡色鋪棉背心身體
        const vestG = ctx.createLinearGradient(-16, -128, 18, -72);
        vestG.addColorStop(0, '#9a7b5c');
        vestG.addColorStop(1, '#684e35');
        ctx.fillStyle = vestG;
        ctx.beginPath(); ctx.roundRect(-17, -128, 34, 58, 9); ctx.fill();
        // 背心橫向車線
        ctx.strokeStyle = 'rgba(55, 38, 22, 0.32)';
        ctx.lineWidth = 1;
        [-112, -96, -82].forEach(y => {
            ctx.beginPath(); ctx.moveTo(-16, y); ctx.lineTo(16, y); ctx.stroke();
        });

        // 頭部與微轉側臉
        const skinG = ctx.createRadialGradient(-3, -150, 3, 0, -148, 20);
        skinG.addColorStop(0, '#f7d5bd');
        skinG.addColorStop(1, '#d39f7e');
        ctx.fillStyle = skinG;
        ctx.beginPath(); ctx.arc(0, -148, 17, 0, Math.PI * 2); ctx.fill();

        // 烏黑頭髮與低馬尾
        const hairG = ctx.createLinearGradient(0, -168, 0, -125);
        hairG.addColorStop(0, '#272a30');
        hairG.addColorStop(1, '#111317');
        ctx.fillStyle = hairG;
        ctx.beginPath();
        ctx.arc(0, -151, 18, Math.PI * 0.85, Math.PI * 2.15);
        ctx.fill();
        // 低馬尾髮束
        ctx.beginPath();
        ctx.ellipse(mood === 'watch' ? -10 : 0, -130, 6.5, 16, 0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f43f5e';
        ctx.fillRect((mood === 'watch' ? -13 : -3), -140, 6, 3);

        if (mood === 'watch') {
            ctx.fillStyle = '#1e293b';
            ctx.beginPath(); ctx.arc(6, -148, 2, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
    }

    // --------------------------------------------------------------------
    // 白衣男子（米白長袖衛衣＋淺灰工裝褲＋大麥克堡／飲料投擲）
    // pose: 'idle' | 'throw' | 'eat_angry' | 'point'
    // --------------------------------------------------------------------
    static drawDadFront(ctx, cx, footY, scale = 1.0, pose = 'idle') {
        ctx.save();
        ctx.translate(cx, footY);
        ctx.scale(scale, scale);

        const isThrow = pose === 'throw';
        const isEat = pose === 'eat_angry' || pose === 'eat';
        const isPoint = pose === 'point';

        // 1. 淺灰寬版工裝褲與黑白球鞋
        const pantG = ctx.createLinearGradient(-34, -145, 34, -15);
        pantG.addColorStop(0, '#b5b8be');
        pantG.addColorStop(0.55, '#969aa2');
        pantG.addColorStop(1, '#6f747d');

        // 左腳褲管
        ctx.fillStyle = pantG;
        ctx.beginPath();
        ctx.moveTo(-31, -146);
        ctx.lineTo(-4, -146);
        ctx.lineTo(isThrow ? -10 : -8, -18);
        ctx.lineTo(isThrow ? -38 : -34, -18);
        ctx.closePath();
        ctx.fill();

        // 右腳褲管
        ctx.beginPath();
        ctx.moveTo(4, -146);
        ctx.lineTo(31, -146);
        ctx.lineTo(isThrow ? 38 : 34, -18);
        ctx.lineTo(isThrow ? 10 : 8, -18);
        ctx.closePath();
        ctx.fill();

        // 工裝側口袋與折痕
        ctx.strokeStyle = 'rgba(30, 41, 59, 0.28)';
        ctx.lineWidth = 1.3;
        ctx.strokeRect(-33, -96, 12, 28);
        ctx.strokeRect(21, -96, 12, 28);
        ctx.beginPath(); ctx.moveTo(-2, -146); ctx.lineTo(0, -108); ctx.stroke();

        // 黑白休閒滑板鞋
        [[-36, -20, 28, 18], [8, -20, 28, 18]].forEach(([sx, sy, sw, sh]) => {
            ctx.fillStyle = '#18181b';
            ctx.beginPath(); ctx.roundRect(sx, sy, sw, sh, 6); ctx.fill();
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(sx + 1, sy + sh - 5, sw - 2, 5);
            ctx.strokeStyle = '#e2e8f0';
            ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.moveTo(sx + 8, sy + 4); ctx.lineTo(sx + 18, sy + 4); ctx.stroke();
        });

        // 2. 米白長袖大學T衛衣（立體光影褶皺）
        const shirtG = ctx.createLinearGradient(-46, -264, 48, -138);
        shirtG.addColorStop(0, '#fcf8ee');
        shirtG.addColorStop(0.5, '#ede4d2');
        shirtG.addColorStop(1, '#cfc3ae');
        ctx.fillStyle = shirtG;
        ctx.beginPath();
        ctx.moveTo(-36, -252);
        ctx.quadraticCurveTo(0, -264, 36, -252);
        ctx.lineTo(39, -140);
        ctx.quadraticCurveTo(0, -134, -39, -140);
        ctx.closePath();
        ctx.fill();

        // 衛衣下擺螺紋與腹部微暗陰影
        ctx.fillStyle = '#ded3be';
        ctx.fillRect(-38, -149, 76, 10);
        ctx.strokeStyle = 'rgba(100, 88, 70, 0.25)';
        ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.moveTo(-22, -198); ctx.quadraticCurveTo(0, -190, 18, -204); ctx.stroke();

        // 左臂（依姿勢舉飲料／叉腰／指著垃圾桶）
        ctx.fillStyle = shirtG;
        if (isThrow) {
            // 平衡左臂往外側伸展
            ctx.beginPath();
            ctx.moveTo(32, -248);
            ctx.lineTo(74, -200);
            ctx.lineTo(64, -186);
            ctx.lineTo(28, -222);
            ctx.closePath();
            ctx.fill();
            RealisticArt.drawHand(ctx, 72, -192, 10);
        } else if (isPoint) {
            // 手指指向右側垃圾桶
            ctx.beginPath();
            ctx.moveTo(32, -248);
            ctx.lineTo(94, -222);
            ctx.lineTo(90, -204);
            ctx.lineTo(28, -222);
            ctx.closePath();
            ctx.fill();
            RealisticArt.drawHand(ctx, 96, -212, 10);
        } else {
            // 右手自然握拳或拿漢堡
            ctx.beginPath();
            ctx.moveTo(32, -248);
            ctx.lineTo(50, -172);
            ctx.lineTo(35, -168);
            ctx.lineTo(26, -222);
            ctx.closePath();
            ctx.fill();
            RealisticArt.drawHand(ctx, 42, -168, 9);
        }

        // 右臂（畫面前方左側手臂：舉杯／吃大麥克堡／前伸投擲）
        ctx.fillStyle = shirtG;
        if (isThrow) {
            ctx.beginPath();
            ctx.moveTo(-34, -248);
            ctx.lineTo(-68, -228);
            ctx.lineTo(-58, -206);
            ctx.lineTo(-26, -220);
            ctx.closePath();
            ctx.fill();
            RealisticArt.drawHand(ctx, -66, -218, 12);
        } else if (isEat) {
            // 手舉大麥克堡到嘴邊咬
            ctx.beginPath();
            ctx.moveTo(-34, -248);
            ctx.lineTo(-50, -220);
            ctx.lineTo(-22, -252);
            ctx.lineTo(-14, -236);
            ctx.lineTo(-42, -202);
            ctx.lineTo(-26, -222);
            ctx.closePath();
            ctx.fill();
        } else {
            // 舉著檸檬紅茶杯準備砸
            ctx.beginPath();
            ctx.moveTo(-34, -248);
            ctx.lineTo(-62, -232);
            ctx.lineTo(-66, -276);
            ctx.lineTo(-50, -276);
            ctx.lineTo(-48, -242);
            ctx.lineTo(-26, -222);
            ctx.closePath();
            ctx.fill();
            // 手上拿著檸檬紅茶杯
            RealisticArt.drawMiniTeaCup(ctx, -60, -296, 1.0);
            RealisticArt.drawHand(ctx, -58, -278, 9);
        }

        // 3. 脖子與怒臉五官
        const neckG = ctx.createLinearGradient(0, -268, 0, -246);
        neckG.addColorStop(0, '#c89270');
        neckG.addColorStop(1, '#e0b08e');
        ctx.fillStyle = neckG;
        ctx.beginPath(); ctx.roundRect(-11, -268, 22, 22, 6); ctx.fill();

        // 衛衣圓領口
        ctx.strokeStyle = '#d3c5ad';
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(0, -250, 15, 0.15, Math.PI - 0.15); ctx.stroke();

        // 寫實臉型與立體膚色陰影
        const faceG = ctx.createRadialGradient(-5, -296, 4, 0, -292, 30);
        faceG.addColorStop(0, '#f3cbb0');
        faceG.addColorStop(0.65, '#dfa886');
        faceG.addColorStop(1, '#b87f5d');
        ctx.fillStyle = faceG;
        ctx.beginPath();
        ctx.moveTo(-21, -304);
        ctx.quadraticCurveTo(-22, -272, -10, -262);
        ctx.quadraticCurveTo(0, -257, 10, -262);
        ctx.quadraticCurveTo(22, -272, 21, -304);
        ctx.quadraticCurveTo(0, -326, -21, -304);
        ctx.closePath();
        ctx.fill();

        // 兩耳
        ctx.fillStyle = '#cf9775';
        ctx.beginPath(); ctx.ellipse(-22, -290, 4, 8, -0.1, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(22, -290, 4, 8, 0.1, 0, Math.PI * 2); ctx.fill();

        // 短黑髮與自然光澤
        const hairG = ctx.createLinearGradient(0, -334, 0, -298);
        hairG.addColorStop(0, '#2d323a');
        hairG.addColorStop(1, '#111317');
        ctx.fillStyle = hairG;
        ctx.beginPath();
        ctx.moveTo(-22, -295);
        ctx.quadraticCurveTo(-25, -326, 0, -332);
        ctx.quadraticCurveTo(25, -326, 22, -295);
        ctx.quadraticCurveTo(14, -310, 0, -309);
        ctx.quadraticCurveTo(-14, -310, -22, -295);
        ctx.closePath();
        ctx.fill();

        // 怒眉、銳利眼神、鼻樑陰影、憤怒張嘴／啃漢堡嘴
        ctx.strokeStyle = '#18181b';
        ctx.lineWidth = 2.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-14, -298); ctx.lineTo(-4, -293);
        ctx.moveTo(14, -298); ctx.lineTo(4, -293);
        ctx.stroke();

        // 寫實眼睛
        [[-9, -290], [9, -290]].forEach(([ex, ey]) => {
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.ellipse(ex, ey, 4.2, 2.6, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#1e1b18';
            ctx.beginPath(); ctx.arc(ex, ey, 2.1, 0, Math.PI * 2); ctx.fill();
        });

        // 鼻影
        ctx.strokeStyle = 'rgba(130, 78, 52, 0.55)';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(0, -291); ctx.lineTo(-2, -280); ctx.lineTo(2, -279); ctx.stroke();

        // 嘴巴
        if (isEat) {
            ctx.fillStyle = '#7f1d1d';
            ctx.beginPath(); ctx.ellipse(0, -270, 7, 5, 0, 0, Math.PI * 2); ctx.fill();
            RealisticArt.drawBurgerProp(ctx, -18, -264, 15);
            RealisticArt.drawHand(ctx, -20, -252, 8);
        } else {
            ctx.fillStyle = '#6b1616';
            ctx.beginPath(); ctx.ellipse(0, -270, 8.5, isThrow ? 7 : 5, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(-6, -274, 12, 3);
        }

        ctx.restore();
    }

    static drawHand(ctx, x, y, r = 8) {
        const g = ctx.createRadialGradient(x - 2, y - 2, 1, x, y, r);
        g.addColorStop(0, '#f3cbb0');
        g.addColorStop(1, '#c58b69');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }

    static drawMiniTeaCup(ctx, cx, cy, s = 1.0) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(s, s);
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(2, -16); ctx.lineTo(8, -32); ctx.stroke();
        ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
        ctx.beginPath(); ctx.arc(0, -14, 12, Math.PI, 0); ctx.closePath(); ctx.fill();
        const tg = ctx.createLinearGradient(0, -14, 0, 18);
        tg.addColorStop(0, '#b45309');
        tg.addColorStop(1, '#78350f');
        ctx.fillStyle = tg;
        ctx.beginPath();
        ctx.moveTo(-12, -14); ctx.lineTo(12, -14); ctx.lineTo(9, 18); ctx.lineTo(-9, 18);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.arc(-3, 0, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }

    // --------------------------------------------------------------------
    // 男店員 — 遊戲畫面專用「100% 背對著鏡頭」(背影閃躲與被潑茶反應)
    // --------------------------------------------------------------------
    static drawMaleClerkBack(ctx, cx, footY, scale = 1.0, soaked = false) {
        ctx.save();
        ctx.translate(cx, footY);
        ctx.scale(scale, scale);

        const flinch = soaked ? -0.07 : 0;
        if (soaked) ctx.rotate(flinch);

        // 1. 雙腿黑長褲與防滑黑工作鞋（背影：鞋跟＋褲管後縫線）
        const pantG = ctx.createLinearGradient(-32, -150, 32, -12);
        pantG.addColorStop(0, '#2a2f38');
        pantG.addColorStop(0.55, '#1b1f26');
        pantG.addColorStop(1, '#0f1217');

        const spread = soaked ? 14 : 20;
        // 左腿
        ctx.fillStyle = pantG;
        ctx.beginPath();
        ctx.moveTo(-28, -146); ctx.lineTo(-3, -146);
        ctx.lineTo(-spread + 4, -18); ctx.lineTo(-spread - 24, -18);
        ctx.closePath(); ctx.fill();
        // 右腿
        ctx.beginPath();
        ctx.moveTo(3, -146); ctx.lineTo(28, -146);
        ctx.lineTo(spread + 24, -18); ctx.lineTo(spread - 4, -18);
        ctx.closePath(); ctx.fill();

        // 防滑黑鞋後跟
        [[-spread - 24, -20, 26, 18], [spread - 2, -20, 26, 18]].forEach(([sx, sy, sw, sh]) => {
            ctx.fillStyle = '#090b0e';
            ctx.beginPath(); ctx.roundRect(sx, sy, sw, sh, 6); ctx.fill();
            ctx.fillStyle = '#27272a';
            ctx.fillRect(sx + 3, sy + sh - 5, sw - 6, 4);
        });

        // 2. 鐵灰色短袖 Polo 制服背面
        const poloG = ctx.createLinearGradient(-46, -264, 46, -150);
        poloG.addColorStop(0, '#78808c');
        poloG.addColorStop(0.55, '#59616d');
        poloG.addColorStop(1, '#3d4450');

        // 手臂（背影向兩側微張開準備閃躲，被砸時微舉防禦）
        const armSkinG = ctx.createLinearGradient(0, -220, 0, -150);
        armSkinG.addColorStop(0, '#dfac8a');
        armSkinG.addColorStop(1, '#bc8564');

        if (soaked) {
            // 左臂驚嚇抬起
            ctx.fillStyle = armSkinG;
            ctx.beginPath(); ctx.roundRect(-62, -258, 14, 52, 7); ctx.fill();
            RealisticArt.drawHand(ctx, -55, -262, 8);
            ctx.fillStyle = armSkinG;
            ctx.beginPath(); ctx.roundRect(44, -238, 14, 50, 7); ctx.fill();
            RealisticArt.drawHand(ctx, 51, -242, 8);
        } else {
            ctx.fillStyle = armSkinG;
            ctx.beginPath(); ctx.roundRect(-52, -224, 14, 62, 7); ctx.fill();
            RealisticArt.drawHand(ctx, -45, -158, 8);
            ctx.beginPath(); ctx.roundRect(38, -224, 14, 62, 7); ctx.fill();
            RealisticArt.drawHand(ctx, 45, -158, 8);
        }

        // 上衣主體＋短袖（背面過肩縫線與布料皺摺）
        ctx.fillStyle = poloG;
        ctx.beginPath();
        ctx.moveTo(-40, -252);
        ctx.quadraticCurveTo(0, -264, 40, -252);
        ctx.lineTo(54, -214);
        ctx.lineTo(36, -208);
        ctx.lineTo(32, -142);
        ctx.lineTo(-32, -142);
        ctx.lineTo(-36, -208);
        ctx.lineTo(-54, -214);
        ctx.closePath();
        ctx.fill();

        // Polo 背面摺領與脊椎中央淺陰影褶皺
        ctx.fillStyle = '#474f5b';
        ctx.beginPath();
        ctx.moveTo(-18, -258); ctx.lineTo(18, -258); ctx.lineTo(14, -244); ctx.lineTo(-14, -244);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.24)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-34, -238); ctx.quadraticCurveTo(0, -232, 34, -238);
        ctx.moveTo(-14, -214); ctx.lineTo(-8, -186);
        ctx.moveTo(14, -214); ctx.lineTo(8, -186);
        ctx.stroke();

        // 3. 黑色半身圍裙背面（腰帶環繞＋背面蝴蝶結綁帶！）
        const apronG = ctx.createLinearGradient(-34, -172, 34, -85);
        apronG.addColorStop(0, '#22262d');
        apronG.addColorStop(1, '#0e1014');
        ctx.fillStyle = apronG;
        // 左側與右側繞到背後的圍裙下擺
        ctx.beginPath();
        ctx.moveTo(-34, -174); ctx.lineTo(-22, -174); ctx.lineTo(-24, -82); ctx.lineTo(-38, -86);
        ctx.closePath(); ctx.fill();
        ctx.beginPath();
        ctx.moveTo(22, -174); ctx.lineTo(34, -174); ctx.lineTo(38, -86); ctx.lineTo(24, -82);
        ctx.closePath(); ctx.fill();
        // 腰部繫帶橫跨
        ctx.fillStyle = '#181a1f';
        ctx.fillRect(-35, -176, 70, 9);
        // 背面圍裙綁帶蝴蝶結＋兩條垂下綁帶
        ctx.strokeStyle = '#090b0e';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(-9, -171, 8, 4.5, -0.25, 0, Math.PI * 2);
        ctx.ellipse(9, -171, 8, 4.5, 0.25, 0, Math.PI * 2);
        ctx.moveTo(-2, -170); ctx.lineTo(-10, -138);
        ctx.moveTo(2, -170); ctx.lineTo(10, -138);
        ctx.stroke();
        ctx.fillStyle = '#2a2f38';
        ctx.beginPath(); ctx.arc(0, -171, 4.5, 0, Math.PI * 2); ctx.fill();

        // 4. 被砸中時的背部紅茶漬與飛濺茶水滴
        if (soaked) {
            ctx.fillStyle = 'rgba(120, 53, 15, 0.58)';
            ctx.beginPath(); ctx.ellipse(-10, -222, 22, 16, -0.3, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.ellipse(12, -198, 16, 12, 0.2, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = 'rgba(217, 119, 6, 0.85)';
            [[-48, -238, 4], [46, -228, 3.5], [-56, -195, 3], [52, -184, 4], [0, -252, 3]].forEach(([dx, dy, dr]) => {
                ctx.beginPath(); ctx.arc(dx, dy, dr, 0, Math.PI * 2); ctx.fill();
            });
        }

        // 5. 後腦勺：脖子、耳廓外緣、短黑後髮、黑色工作鴨舌帽（含後方調整扣帶！）
        ctx.fillStyle = '#c89270';
        ctx.fillRect(-10, -274, 20, 18);
        ctx.fillStyle = '#cf9775';
        ctx.beginPath(); ctx.ellipse(-20, -292, 3.5, 7, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(20, -292, 3.5, 7, 0, 0, Math.PI * 2); ctx.fill();

        // 短黑髮後髮際線
        const hairG = ctx.createLinearGradient(0, -304, 0, -272);
        hairG.addColorStop(0, '#1f2329');
        hairG.addColorStop(1, '#0e1014');
        ctx.fillStyle = hairG;
        ctx.beginPath();
        ctx.moveTo(-20, -294);
        ctx.lineTo(20, -294);
        ctx.quadraticCurveTo(18, -274, 10, -272);
        ctx.lineTo(-10, -272);
        ctx.quadraticCurveTo(-18, -274, -20, -294);
        ctx.closePath(); ctx.fill();

        // 黑色帽背面（帽冠立體圓頂 + 半圓開口 + 塑膠調整帶）
        const capG = ctx.createRadialGradient(-4, -314, 4, 0, -302, 26);
        capG.addColorStop(0, '#333842');
        capG.addColorStop(1, '#12151a');
        ctx.fillStyle = capG;
        ctx.beginPath();
        ctx.arc(0, -296, 22, Math.PI, 0);
        ctx.lineTo(22, -291);
        ctx.quadraticCurveTo(0, -287, -22, -291);
        ctx.closePath(); ctx.fill();
        // 帽子後方半圓開口與塑膠扣帶
        ctx.fillStyle = '#181a1f';
        ctx.beginPath(); ctx.arc(0, -292, 9, Math.PI, 0); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#272a30';
        ctx.fillRect(-10, -294, 20, 4);

        ctx.restore();
    }

    // 男店員 3/4 側面／正面繪製（用於劇情章節、壓垃圾與被砸特寫）
    static drawMaleClerkPose(ctx, cx, footY, scale = 1.0, pose = 'press') {
        ctx.save();
        ctx.translate(cx, footY);
        ctx.scale(scale, scale);

        // 腿
        ctx.fillStyle = '#1b1f26';
        ctx.fillRect(-22, -142, 19, 128);
        ctx.fillRect(3, -142, 19, 128);
        ctx.fillStyle = '#090b0e';
        ctx.beginPath(); ctx.roundRect(-24, -18, 24, 16, 5); ctx.fill();
        ctx.beginPath(); ctx.roundRect(2, -18, 24, 16, 5); ctx.fill();

        // 上半身微前傾（壓垃圾姿勢）
        ctx.save();
        if (pose === 'press') ctx.rotate(0.14);

        const poloG = ctx.createLinearGradient(-34, -250, 34, -150);
        poloG.addColorStop(0, '#78808c');
        poloG.addColorStop(1, '#444b57');
        ctx.fillStyle = poloG;
        ctx.beginPath();
        ctx.roundRect(-30, -250, 60, 108, 12);
        ctx.fill();

        // 黑圍裙
        ctx.fillStyle = '#14171c';
        ctx.beginPath();
        ctx.roundRect(-31, -172, 62, 90, 6);
        ctx.fill();

        // 手臂與短袖
        ctx.fillStyle = '#59616d';
        if (pose === 'press') {
            ctx.beginPath(); ctx.roundRect(10, -242, 26, 26, 6); ctx.fill();
            ctx.fillStyle = '#dfa987';
            ctx.beginPath(); ctx.roundRect(18, -230, 52, 13, 6); ctx.fill();
            RealisticArt.drawHand(ctx, 72, -222, 8);
        } else {
            // 「蛤？」疑惑微聳肩姿勢（雙袖＋手臂自然微舉）
            ctx.beginPath(); ctx.roundRect(-42, -246, 18, 34, 6); ctx.fill();
            ctx.beginPath(); ctx.roundRect(24, -246, 18, 34, 6); ctx.fill();
            ctx.fillStyle = '#dfa987';
            ctx.beginPath(); ctx.roundRect(-40, -214, 13, 46, 6); ctx.fill();
            ctx.beginPath(); ctx.roundRect(27, -214, 13, 46, 6); ctx.fill();
            RealisticArt.drawHand(ctx, -34, -166, 8);
            RealisticArt.drawHand(ctx, 34, -166, 8);
        }

        // 頭與五官
        ctx.fillStyle = '#c89270';
        ctx.fillRect(-9, -268, 18, 20);
        const faceG = ctx.createRadialGradient(-4, -290, 4, 0, -288, 26);
        faceG.addColorStop(0, '#f5cfb5');
        faceG.addColorStop(1, '#c99372');
        ctx.fillStyle = faceG;
        ctx.beginPath(); ctx.ellipse(0, -288, 18, 22, 0, 0, Math.PI * 2); ctx.fill();

        // 短黑髮與黑工作帽
        ctx.fillStyle = '#14171c';
        ctx.beginPath(); ctx.arc(0, -294, 20, Math.PI * 0.9, Math.PI * 2.1); ctx.fill();
        ctx.fillStyle = '#1f2329';
        ctx.beginPath(); ctx.arc(0, -297, 21, Math.PI, 0); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#0f1216';
        ctx.beginPath(); ctx.ellipse(-10, -296, 16, 4.5, -0.1, 0, Math.PI * 2); ctx.fill();

        // 眼睛與表情
        ctx.fillStyle = '#18181b';
        ctx.beginPath(); ctx.arc(-7, -288, 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(6, -288, 2.2, 0, Math.PI * 2); ctx.fill();
        if (pose === 'huh') {
            ctx.fillStyle = '#7f1d1d';
            ctx.beginPath(); ctx.ellipse(-1, -274, 4.5, 4, 0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
        ctx.restore();
    }

    // 女店長（結算畫面：深色主管 Polo＋黑工作帽＋眼鏡＋雙手微鞠躬奉上請客飲料）
    static drawFemaleManager(ctx, cx, footY, scale = 1.0) {
        ctx.save();
        ctx.translate(cx, footY);
        ctx.scale(scale, scale);

        // 雙腳黑長褲與皮鞋
        ctx.fillStyle = '#111827';
        ctx.fillRect(-20, -138, 17, 124);
        ctx.fillRect(2, -138, 17, 124);
        ctx.fillStyle = '#030712';
        ctx.beginPath(); ctx.roundRect(-22, -18, 23, 15, 5); ctx.fill();
        ctx.beginPath(); ctx.roundRect(0, -18, 24, 15, 5); ctx.fill();

        // 鞠躬前傾上半身（朝右方顧客鞠躬遞飲料）
        ctx.save();
        ctx.translate(0, -135);
        ctx.rotate(0.28);

        const topG = ctx.createLinearGradient(-24, -108, 28, 0);
        topG.addColorStop(0, '#334155');
        topG.addColorStop(1, '#1e293b');
        ctx.fillStyle = topG;
        ctx.beginPath(); ctx.roundRect(-24, -106, 48, 108, 12); ctx.fill();

        // 名牌徽章與頸部
        ctx.fillStyle = '#ffc72c';
        ctx.fillRect(4, -76, 13, 6);
        ctx.fillStyle = '#d4a180';
        ctx.fillRect(-5, -116, 16, 16);

        // 頭部（微笑/抱歉微低頭＋黑色主管帽＋包頭髮髻＋眼鏡）
        ctx.fillStyle = '#e5b899';
        ctx.beginPath(); ctx.ellipse(4, -128, 17, 20, 0, 0, Math.PI * 2); ctx.fill();

        // 髮髻與黑色帽
        ctx.fillStyle = '#18181b';
        ctx.beginPath(); ctx.arc(-15, -130, 8, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(4, -136, 18, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
        ctx.fillStyle = '#090b0e';
        ctx.beginPath(); ctx.ellipse(16, -136, 14, 3.8, 0.1, 0, Math.PI * 2); ctx.fill();

        // 細框眼鏡
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(11, -128, 5, 0, Math.PI * 2); ctx.stroke();

        // 雙手向前伸出奉上一杯飲料
        ctx.fillStyle = '#1e293b';
        ctx.beginPath(); ctx.roundRect(10, -86, 52, 13, 6); ctx.fill();
        RealisticArt.drawHand(ctx, 64, -78, 8);
        RealisticArt.drawMiniTeaCup(ctx, 74, -92, 1.12);

        ctx.restore();
        ctx.restore();
    }

    // ========================================================================
    // 3. 各場景專屬組合構圖
    // ========================================================================
    static drawCover(ctx, W, H) {
        const cam = RealisticArt.makeCamera(252, 350, 420, 1.52);
        RealisticArt.drawFastFoodRoom(ctx, W, H, cam, { trashOpen: true });

        // 女兒在左邊吃東西
        const dp = cam(-1.12, 0, 4.95);
        RealisticArt.drawDaughter(ctx, dp.x, dp.y + 4, 0.92, 'watch');

        // 男店員在右側垃圾桶旁壓垃圾
        const cp = cam(0.42, 0, 4.85);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.3)';
        ctx.beginPath(); ctx.ellipse(cp.x, cp.y, 38, 10, 0, 0, Math.PI * 2); ctx.fill();
        RealisticArt.drawMaleClerkPose(ctx, cp.x, cp.y, 0.92, 'press');

        // 白衣男在中間咬著大麥克堡瞪人
        const dadP = cam(-0.26, 0, 4.25);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
        ctx.beginPath(); ctx.ellipse(dadP.x, dadP.y, 46, 12, 0, 0, Math.PI * 2); ctx.fill();
        RealisticArt.drawDadFront(ctx, dadP.x, dadP.y, 0.98, 'eat_angry');
    }

    static drawStory1(ctx, W, H) {
        // 第一章：父女倆在垃圾桶旁邊吃東西，白衣男嘴巴吃著大麥克堡
        const cam = RealisticArt.makeCamera(260, 355, 450, 1.5);
        RealisticArt.drawFastFoodRoom(ctx, W, H, cam, { trashOpen: false });

        const dp = cam(-1.05, 0, 4.75);
        RealisticArt.drawDaughter(ctx, dp.x, dp.y + 6, 0.98, 'eat');

        const dadP = cam(-0.45, 0, 4.15);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
        ctx.beginPath(); ctx.ellipse(dadP.x, dadP.y, 48, 12, 0, 0, Math.PI * 2); ctx.fill();
        RealisticArt.drawDadFront(ctx, dadP.x, dadP.y, 1.04, 'eat');
    }

    static drawStory2(ctx, W, H) {
        // 第二章：男店員把垃圾往下壓，白衣男咬著大麥克堡怒喊很臭我在吃東西
        const cam = RealisticArt.makeCamera(255, 352, 460, 1.5);
        RealisticArt.drawFastFoodRoom(ctx, W, H, cam, { trashOpen: true });

        const dp = cam(-1.12, 0, 4.9);
        RealisticArt.drawDaughter(ctx, dp.x, dp.y + 6, 0.92, 'watch');

        const cp = cam(0.46, 0, 4.7);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.32)';
        ctx.beginPath(); ctx.ellipse(cp.x, cp.y, 40, 10, 0, 0, Math.PI * 2); ctx.fill();
        RealisticArt.drawMaleClerkPose(ctx, cp.x, cp.y, 0.96, 'press');

        const dadP = cam(-0.34, 0, 4.0);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.38)';
        ctx.beginPath(); ctx.ellipse(dadP.x, dadP.y, 50, 13, 0, 0, Math.PI * 2); ctx.fill();
        RealisticArt.drawDadFront(ctx, dadP.x, dadP.y, 1.08, 'eat_angry');
    }

    static drawStory3(ctx, W, H) {
        // 第三章：男店員回頭一聲「蛤？」，上方留出乾淨牆面給氣泡（絕不遮臉）
        const cam = RealisticArt.makeCamera(210, 320, 540, 1.48);
        RealisticArt.drawFastFoodRoom(ctx, W, H, cam, { trashOpen: true });

        // 稍微壓暗背景突顯前景男店員
        ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
        ctx.fillRect(0, 0, W, H);

        // 左後方憤怒的白衣男
        RealisticArt.drawDadFront(ctx, 132, 720, 1.38, 'point');
        // 右中景男店員（頭頂位於 y ≈ 265，預留上方 y = 80..220 給氣泡）
        RealisticArt.drawMaleClerkPose(ctx, 355, 780, 1.56, 'huh');
    }

    static drawStory4(ctx, W, H) {
        // 第四章：白衣男開始砸飲料、漢堡，男店員背對著閃躲
        const cam = RealisticArt.makeCamera(255, 352, 430, 1.52);
        RealisticArt.drawFastFoodRoom(ctx, W, H, cam, { trashOpen: true });

        const dp = cam(-1.12, 0, 4.95);
        RealisticArt.drawDaughter(ctx, dp.x, dp.y + 6, 0.9, 'watch');

        // 遠端怒砸中的白衣男
        const dadP = cam(-0.08, 0, 4.15);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
        ctx.beginPath(); ctx.ellipse(dadP.x, dadP.y, 48, 12, 0, 0, Math.PI * 2); ctx.fill();
        RealisticArt.drawDadFront(ctx, dadP.x, dadP.y, 1.0, 'throw');

        // 前景背對鏡頭閃躲的男店員
        ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
        ctx.beginPath(); ctx.ellipse(278, 796, 62, 16, 0, 0, Math.PI * 2); ctx.fill();
        RealisticArt.drawMaleClerkBack(ctx, 278, 798, 0.96, false);

        // 飛過來的檸檬紅茶與大麥克堡動感軌跡
        ctx.save();
        ctx.translate(185, 515);
        ctx.rotate(-0.42);
        RealisticArt.drawMiniTeaCup(ctx, 0, 0, 2.3);
        ctx.restore();
        RealisticArt.drawBurgerProp(ctx, 378, 495, 26);
    }

    static drawPlayArena(ctx, W, H) {
        const cam = RealisticArt.makeCamera(250, 350, 420, 1.52);
        RealisticArt.drawFastFoodRoom(ctx, W, H, cam, { trashOpen: true });

        // 女兒安靜坐在最左側垃圾桶旁的餐桌旁
        const dp = cam(-1.15, 0, 5.05);
        RealisticArt.drawDaughter(ctx, dp.x, dp.y + 6, 0.88, 'watch');
    }

    static drawHitCutin(ctx, W, H) {
        // 被砸中時男店員特寫卡片
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#475569');
        bg.addColorStop(1, '#1e293b');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        RealisticArt.drawMaleClerkPose(ctx, W / 2, H + 155, 1.08, 'huh');
        // 潑濕茶漬與飛濺水花
        ctx.fillStyle = 'rgba(180, 83, 9, 0.72)';
        ctx.beginPath(); ctx.ellipse(W * 0.44, H * 0.56, 48, 28, -0.3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(245, 158, 11, 0.88)';
        [[46, 85, 5], [148, 72, 6], [34, 155, 4], [156, 146, 5], [96, 46, 4]].forEach(([x, y, r]) => {
            ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
        });
    }

    static drawResultAftermath(ctx, W, H) {
        // 結算畫面（540 x 535 上半舞台）：
        // 女兒坐在左桌旁、淋濕男店員在一旁委屈、女店長鞠躬遞飲料、白衣男怒指兩個垃圾桶
        const cam = RealisticArt.makeCamera(258, 225, 360, 1.48);
        RealisticArt.drawFastFoodRoom(ctx, W, H, cam, { trashOpen: true });

        // 女兒坐左側
        const dp = cam(-1.18, 0, 4.95);
        RealisticArt.drawDaughter(ctx, dp.x, dp.y + 4, 0.84, 'watch');

        // 地上打翻的茶漬與檸檬片
        ctx.fillStyle = 'rgba(180, 83, 9, 0.42)';
        ctx.beginPath(); ctx.ellipse(195, 485, 56, 14, 0.1, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.ellipse(220, 486, 9, 5, 0, 0, Math.PI * 2); ctx.fill();

        // 左側：淋濕的男店員
        ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
        ctx.beginPath(); ctx.ellipse(98, 492, 42, 10, 0, 0, Math.PI * 2); ctx.fill();
        RealisticArt.drawMaleClerkBack(ctx, 98, 492, 0.72, true);

        // 中左：女店長出來鞠躬說「不好意思這杯飲料請你們喝」
        ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
        ctx.beginPath(); ctx.ellipse(222, 444, 40, 10, 0, 0, Math.PI * 2); ctx.fill();
        RealisticArt.drawFemaleManager(ctx, 214, 444, 0.82);

        // 右中：白衣男怒指兩個垃圾桶說「兩個垃圾桶都不要再那邊用」
        ctx.fillStyle = 'rgba(15, 23, 42, 0.38)';
        ctx.beginPath(); ctx.ellipse(386, 466, 48, 12, 0, 0, Math.PI * 2); ctx.fill();
        RealisticArt.drawDadFront(ctx, 386, 466, 0.86, 'point');
    }
}
