/**
 * 全部美術：同一套粗墨線漫畫風 SVG，執行時轉成 Phaser 貼圖。
 * 角色都是虛構的卡通人物，由可換姿勢的零件組成，劇情、遊戲、結局共用同一組造型。
 */
const Art = (() => {
    const INK = '#1d1a26';
    const C = {
        ink: INK, red: '#d9362b', redD: '#a8231f', yellow: '#f7bd2b', cream: '#fff1d6',
        teal: '#1f7f7c', tealD: '#155a5c', skin: '#f3bd92', skinD: '#dc9469', angry: '#ee8f6d',
        white: '#fbf8f0', grey: '#8d92a0', tea: '#c4681c', teaL: '#ec9d3c', navy: '#37435f', navyD: '#263049'
    };
    let uid = 0;

    // 有陰影的色塊：填色 → 裁切在形狀內的陰影 → 墨線
    const shape = (d, fill, shade = '', w = 5) => {
        const id = `c${uid++}`;
        return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${fill}"/>`
            + `<g clip-path="url(#${id})">${shade}</g>`
            + `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"/>`;
    };
    const dark = (d, o = 0.16) => `<path d="${d}" fill="${INK}" opacity="${o}"/>`;
    const line = (d, w = 4, c = INK) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
    const limb = (d, w, c) => line(d, w + 10, INK) + line(d, w, c);
    const dot = (x, y, r, f = INK, s = 0) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"${s ? ` stroke="${INK}" stroke-width="${s}"` : ''}/>`;
    const oval = (x, y, rx, ry, f, s = 0) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}"${s ? ` stroke="${INK}" stroke-width="${s}"` : ''}/>`;
    const at = (x, y, body, s = 1, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${body}</g>`;
    const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w * 2}" height="${h * 2}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
    const rect = (x, y, w, h, f, s = 0, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"${s ? ` stroke="${INK}" stroke-width="${s}"` : ''}/>`;

    // ---------- 道具（原點在中心） ----------
    function cup(big = false) {
        const body = big ? C.yellow : C.white;
        const mark = big ? C.white : C.red;
        return line('M6 -40 L16 -72 L30 -76', 13) + line('M6 -40 L16 -72 L30 -76', 6, big ? C.teal : C.red)
            + shape('M-29 -32 L29 -32 L21 44 Q0 50 -21 44Z', body,
                `<path d="M-28 -8 L28 -8 L24 24 L-24 24Z" fill="${big ? C.red : C.yellow}"/>` + dark('M10 -40 L40 -40 L40 60 L6 60Z', 0.14))
            + line('M-14 0 L-8 16 L0 4 L8 16 L14 0', 6, mark)
            + shape('M-35 -44 Q0 -51 35 -44 L33 -30 Q0 -24 -33 -30Z', big ? C.teal : C.red, dark('M12 -60 L40 -60 L40 -20 L8 -20Z', 0.18));
    }
    function burger() {
        return shape('M-34 8 L34 8 Q36 24 24 24 L-24 24 Q-36 24 -34 8Z', '#e59a3c')
            + shape('M-38 -2 Q0 -10 38 -2 L36 10 L-36 10Z', '#6f3a22')
            + shape('M-40 -6 Q-30 4 -20 -4 Q-10 5 0 -4 Q10 5 20 -4 Q30 4 40 -6 L36 -12 L-36 -12Z', '#7bb441', '', 4)
            + shape('M-36 -10 Q-34 -40 0 -40 Q34 -40 36 -10Z', '#f0ab4a', dark('M10 -50 L50 -50 L50 0 L18 0Z', 0.12))
            + line('M-14 -28 l5 2 M2 -32 l5 1 M14 -24 l5 2', 4, C.cream);
    }
    function bins() { // 寬 240 高 190，左上角原點
        const door = (x, c, icon) => rect(x, 52, 104, 128, '#b9703f', 5, 4)
            + rect(x + 14, 66, 76, 30, INK, 0, 6) + rect(x + 20, 70, 64, 9, '#4a4358', 0, 4)
            + rect(x + 26, 110, 52, 46, c, 4, 6) + icon;
        return rect(0, 14, 240, 174, '#96552f', 5, 6) + rect(-8, 0, 256, 24, '#d08a52', 5, 5)
            + door(10, C.teal, line('M52 122 h20 M55 122 l2 24 h12 l2 -24 M59 117 h7', 4, C.white))
            + door(126, C.yellow, line('M170 122 l4 22 h10 l4 -22 M167 122 h24 M181 121 l4 -9', 4, INK));
    }

    // ---------- 白衣男：viewBox 320 x 420 ----------
    function dadHead({ mouth = 'yell', heat = true, look = 0 } = {}) {
        const face = 'M99 96 Q97 40 160 38 Q223 40 221 96 Q227 150 198 170 Q160 188 122 170 Q93 150 99 96Z';
        const mouths = {
            yell: shape('M124 146 Q160 126 196 146 Q200 180 160 181 Q120 180 124 146Z', '#7a1a20',
                `<path d="M118 128 H202 V150 Q160 138 118 150Z" fill="${C.white}"/>` + oval(160, 178, 22, 12, '#e8655a'), 5),
            grit: shape('M128 146 Q160 138 192 146 Q194 164 160 165 Q126 164 128 146Z', C.white, line('M144 138 V168 M160 138 V168 M176 138 V168 M126 153 H194', 3), 5),
            chew: line('M140 156 Q152 146 162 155 Q172 162 182 153', 5)
        };
        return dot(97, 112, 15, C.skin, 5) + dot(223, 112, 15, C.skin, 5)
            + shape(face, C.skin,
                (heat ? `<path d="M80 20 H240 V112 Q160 134 80 112Z" fill="${C.angry}" opacity=".75"/>` : '')
                + dark('M188 30 H240 V200 H172 Q206 150 188 30Z', 0.1)
                + `<path d="M92 134 Q112 142 124 138 Q160 118 196 138 Q208 142 228 134 V200 H92Z" fill="#6d5a63" opacity=".26"/>`)
            + shape('M95 100 Q84 32 128 24 Q140 12 160 20 Q184 10 200 26 Q236 36 225 100 Q214 92 213 72 Q200 58 182 66 Q166 54 148 66 Q124 56 107 74 Q106 92 95 100Z', '#2b2533',
                `<path d="M112 50 Q130 30 156 34" stroke="#5a5068" stroke-width="7" fill="none" stroke-linecap="round"/>`)
            + (heat
                ? dot(135, 113, 15, C.white, 4) + dot(185, 113, 15, C.white, 4) + dot(138 + look, 116, 5) + dot(182 + look, 116, 5)
                    + line('M112 88 L152 106', 12) + line('M208 88 L168 106', 12) + line('M154 88 l3 9 M166 88 l-3 9', 3)
                    + line('M196 48 l10 7 l-3 -12 M208 62 l-2 -9 l11 2', 4, C.red)
                : dot(136 + look, 114, 6) + dot(184 + look, 114, 6) + line('M120 98 H150', 9) + line('M170 98 H200', 9))
            + line('M160 116 Q172 132 156 134', 4)
            + mouths[mouth];
    }
    function dad({ pose = 'idle', mouth = 'grit', heat = true, held = 'cup', legs = true, look = 0 } = {}) {
        const pants = '#8a8f9c';
        const lower = legs ? limb('M136 300 L126 388', 40, pants) + limb('M184 300 L196 388', 40, pants)
            + shape('M88 412 Q88 388 118 388 L148 390 L148 412Z', '#2f2b3b') + shape('M232 412 Q232 388 202 388 L174 390 L174 412Z', '#2f2b3b')
            + line('M92 411 H146 M176 411 H230', 5, C.white) : '';
        const torso = shape('M98 200 Q160 172 222 200 Q248 256 234 314 Q160 336 86 314 Q72 256 98 200Z', C.white,
            dark('M196 170 H260 V350 H168 Q222 280 196 170Z', 0.12) + dark('M80 296 Q160 320 240 296 V340 H80Z', 0.1))
            + line('M130 192 Q160 214 190 192', 5) + line('M106 252 q14 8 22 4 M212 256 q-12 8 -22 4', 3);
        const fist = (x, y, r = 19) => dot(x, y, r, C.skin, 5) + line(`M${x - 8} ${y - 4} v9 M${x} ${y - 5} v10 M${x + 8} ${y - 4} v9`, 3);
        const prop = held === 'cup' ? cup() : held === 'burger' ? burger() : '';
        const sleeve = d => limb(d, 34, C.white);
        const arms = {
            idle: sleeve('M106 216 L64 258 L88 296') + fist(94, 300) + sleeve('M214 216 L262 262 L262 236') + at(264, 178, prop, 0.8) + fist(264, 206),
            wind: sleeve('M106 216 L58 238 L44 200') + fist(42, 188) + sleeve('M212 212 L272 186 L268 120') + at(272, 64, prop, 0.9, 22) + fist(268, 104),
            throw: sleeve('M106 214 L52 196 L22 226') + fist(20, 232)
                + sleeve('M214 218 Q252 250 226 292')
                + shape('M194 300 Q190 272 220 272 Q250 272 252 300 Q254 330 224 332 Q196 332 194 300Z', C.skin, '', 6)
                + limb('M204 322 L194 344', 9, C.skin) + limb('M220 328 L217 354', 9, C.skin) + limb('M236 326 L241 350', 9, C.skin) + limb('M248 306 L266 318', 9, C.skin),
            point: sleeve('M106 216 L64 258 L88 296') + fist(94, 300) + sleeve('M214 216 L272 226') + fist(290, 228) + limb('M298 224 L326 220', 10, C.skin),
            eat: sleeve('M106 222 L78 278 L124 262') + sleeve('M214 222 L242 278 L196 262') + at(160, 232, prop, 0.95) + fist(124, 246, 17) + fist(196, 246, 17)
        };
        return lower + torso + arms[pose] + dadHead({ mouth, heat, look });
    }

    // ---------- 男店員背影：viewBox 260 x 380 ----------
    function clerkBack({ step = 0, hit = false, bag = false } = {}) {
        const pants = '#2f2b3b';
        const legs = step
            ? limb('M112 258 L96 300 L104 340', 32, pants) + limb('M150 258 L170 292 L158 322', 32, pants)
                + shape('M80 364 Q80 342 104 342 L124 344 V364Z', C.red) + shape('M184 346 Q184 324 160 324 L142 326 V346Z', C.red)
            : limb('M112 258 L98 338', 32, pants) + limb('M148 258 L164 338', 32, pants)
                + shape('M74 366 Q74 342 98 342 L118 344 V366Z', C.red) + shape('M188 366 Q188 342 164 342 L144 344 V366Z', C.red);
        const hand = (x, y) => dot(x, y, 15, C.skin, 5);
        const arm = d => limb(d, 27, C.teal);
        const arms = hit
            ? arm('M88 166 L42 134 L36 84') + hand(35, 70) + arm('M172 166 L218 134 L224 84') + hand(225, 70)
            : bag
                ? arm('M88 170 L58 214 L62 246') + hand(63, 256) + arm('M172 170 L204 212 L202 244') + hand(202, 254)
                : arm('M88 168 L42 188 L30 146') + hand(28, 134) + arm('M172 168 L218 188 L230 146') + hand(232, 134);
        const stain = hit ? `<path d="M96 130 Q130 150 168 130 L176 196 Q166 214 160 192 Q150 236 140 200 Q128 226 118 194 Q106 210 92 188Z" fill="${C.tea}" opacity=".9"/>` : '';
        const torso = shape('M84 150 Q130 130 176 150 Q188 212 178 268 Q130 282 82 268 Q72 212 84 150Z', C.teal,
            dark('M158 130 H200 V290 H140 Q168 220 158 130Z', 0.18) + stain)
            + line('M100 146 L122 214 M160 146 L138 214', 8, INK)
            + shape('M79 214 Q130 228 181 214 L183 272 Q130 288 77 272Z', '#2b2737', dark('M150 200 H200 V290 H140Z', 0.3))
            + shape('M130 220 Q100 202 98 218 Q98 236 130 224 Q162 236 162 218 Q160 202 130 220Z', C.yellow, '', 4)
            + line('M126 226 L114 254 M134 226 L146 254', 8) + line('M126 226 L114 254 M134 226 L146 254', 3, C.yellow);
        const head = dot(76, 92, 13, C.skin, 5) + dot(184, 92, 13, C.skin, 5)
            + shape('M108 108 H152 V148 Q130 158 108 148Z', C.skinD)
            + shape('M80 84 Q80 122 104 124 L112 132 L121 125 L130 134 L139 125 L148 132 L156 124 Q180 122 180 84Z', '#33283a', line('M104 104 v10 M156 104 v10', 4, '#574861'))
            + shape('M74 88 Q68 22 130 20 Q192 22 186 88 Q130 104 74 88Z', C.red,
                dark('M150 10 H200 V110 H136 Q168 70 150 10Z', 0.18) + `<path d="M92 56 Q102 36 122 32" stroke="#ff8a75" stroke-width="8" fill="none" stroke-linecap="round"/>`)
            + shape('M108 92 Q110 68 130 68 Q150 68 152 92 Q130 98 108 92Z', '#33283a', '', 4) + line('M107 90 Q130 98 153 90', 7, C.yellow)
            + dot(130, 20, 6, C.yellow, 4);
        const drip = hit
            ? shape('M88 34 Q84 4 112 10 Q128 -10 148 8 Q176 2 174 36 Q178 62 166 58 Q160 42 152 46 Q148 74 138 66 Q134 44 122 50 Q116 72 106 62 Q104 44 96 54 Q84 58 88 34Z', C.tea, line('M104 22 Q116 14 128 18', 6, C.teaL), 4)
            : line('M54 50 l-14 -10 M50 68 l-18 -2 M206 50 l14 -10 M210 68 l18 -2', 5);
        const sack = bag ? at(62, 282, shape('M-10 -26 L10 -26 L6 -16 Q38 2 30 40 Q0 54 -30 40 Q-38 2 -6 -16Z', '#4a4358', line('M-12 6 Q-18 20 -10 32', 5, '#857b99'))) : '';
        return legs + (hit ? torso + arms : arms + torso) + sack + head + drip;
    }

    // ---------- 男店員正面半身（「蛤？」特寫）：viewBox 360 x 330 ----------
    function clerkFront() {
        const face = 'M112 130 Q110 78 180 76 Q250 78 248 130 Q250 196 216 218 Q180 238 144 218 Q110 196 112 130Z';
        return shape('M58 340 Q60 254 130 236 L230 236 Q300 254 302 340Z', C.teal, dark('M220 220 H320 V350 H200Z', 0.18))
            + shape('M116 340 L122 262 H238 L244 340Z', '#2b2737') + line('M124 264 L134 238 M236 264 L226 238', 10)
            + rect(200, 284, 46, 18, C.yellow, 4, 4)
            + shape('M150 206 H210 V240 Q180 262 150 240Z', C.skinD)
            + dot(108, 146, 17, C.skin, 5) + dot(252, 146, 17, C.skin, 5)
            + shape(face, C.skin, dark('M218 60 H270 V240 H196 Q236 180 218 60Z', 0.1) + oval(136, 176, 13, 8, C.angry) + oval(224, 176, 13, 8, C.angry))
            + shape('M108 142 Q104 108 122 100 L134 128 L146 102 L160 124 L178 102 L196 124 L212 102 L228 126 L240 100 Q256 110 252 142 Q242 136 240 122 L120 122 Q118 136 108 142Z', '#33283a')
            + shape('M100 106 Q94 28 180 24 Q266 28 260 106 Q180 84 100 106Z', C.red,
                dark('M214 10 H280 V120 H196 Q232 70 214 10Z', 0.18) + `<path d="M124 66 Q136 44 160 40" stroke="#ff8a75" stroke-width="9" fill="none" stroke-linecap="round"/>`)
            + dot(180, 62, 20, C.yellow, 4) + line('M169 55 L174 71 L180 60 L186 71 L191 55', 5, C.red)
            + shape('M90 108 Q180 74 270 108 Q276 122 262 124 Q180 98 98 124 Q84 122 90 108Z', C.redD)
            + dot(154, 158, 7) + dot(206, 158, 7) + line('M140 138 Q152 130 164 138 M196 132 Q208 124 220 134', 5)
            + line('M180 164 Q188 176 177 178', 4)
            + shape('M166 196 Q180 186 194 196 Q198 214 180 216 Q162 214 166 196Z', '#7a1a20', oval(180, 214, 10, 6, '#e8655a'), 4)
            // 手掌靠在耳邊
            + limb('M318 330 L322 236 L294 190', 36, C.teal)
            + shape('M262 176 Q254 138 272 122 Q284 116 288 130 Q296 118 304 130 Q314 128 314 142 Q326 148 318 170 Q312 198 286 198 Q268 196 262 176Z', C.skin, '', 5)
            + line('M288 132 V152 M303 134 L300 154', 4);
    }

    // ---------- 小孩（坐著、面無表情吃薯條） ----------
    function kid() { // viewBox 180 x 220
        return shape('M42 220 Q38 140 90 132 Q142 140 138 220Z', '#e98fa0', dark('M108 120 H150 V230 H98Z', 0.12))
            + shape('M34 74 Q24 150 44 158 L136 158 Q156 150 146 74Z', '#33283a')
            + shape('M42 84 Q40 40 90 40 Q140 40 138 84 Q140 136 90 140 Q40 136 42 84Z', C.skin, oval(56, 106, 10, 6, C.angry) + oval(124, 106, 10, 6, C.angry))
            + shape('M34 92 Q22 18 90 14 Q158 18 146 92 Q136 84 134 66 Q92 76 46 66 Q44 84 34 92Z', '#33283a', line('M58 38 Q72 26 90 26', 6, '#574861'))
            + dot(72, 92, 5) + dot(108, 92, 5) + line('M82 112 H98', 5)
            + shape('M62 176 L118 176 L110 216 L70 216Z', C.red) + line('M72 172 L68 152 M84 172 L82 146 M96 172 L98 148 M108 172 L112 154', 13)
            + line('M72 172 L68 152 M84 172 L82 146 M96 172 L98 148 M108 172 L112 154', 6, C.yellow)
            + dot(60, 196, 12, C.skin, 5) + dot(120, 196, 12, C.skin, 5);
    }

    // ---------- 店經理鞠躬（側面朝左）：viewBox 300 x 330 ----------
    function manager() {
        const pants = '#2f2b3b';
        return limb('M214 190 L206 302', 34, pants) + limb('M232 190 L238 302', 34, pants)
            + shape('M166 322 Q166 300 196 300 L222 302 V322Z', INK) + shape('M206 324 Q206 302 230 302 L256 304 V324Z', INK)
            + shape('M196 210 Q184 166 204 130 Q236 108 256 142 Q268 184 258 224 Q226 236 196 210Z', '#2b2737')
            + shape('M252 158 Q232 188 200 178 Q142 162 118 120 Q116 92 148 84 Q214 88 246 122 Q260 140 252 158Z', C.navy, dark('M110 130 Q180 190 260 160 V210 H110Z', 0.22))
            + limb('M148 126 L120 176 L76 180', 24, C.navy) + at(48, 158, cup(), 0.82, -6) + dot(68, 176, 14, C.skin, 5) + dot(46, 186, 13, C.skin, 5)
            // 頭：帽子＋口罩
            + `<g transform="rotate(-24 104 88)">`
            + shape('M128 60 Q160 66 154 100 Q146 116 128 106Z', '#33283a')
            + shape('M62 78 Q62 50 104 48 Q142 50 140 88 Q138 126 100 128 Q64 124 62 78Z', C.skin)
            + shape('M58 92 Q84 84 112 92 L114 118 Q92 136 64 122Z', '#f3a5b5', line('M70 102 H104 M70 111 H106', 3, '#c96f84'), 4) + line('M112 94 L134 84', 3)
            + line('M72 80 q7 -7 14 0', 5) + line('M96 80 q7 -7 14 0', 5) + dot(134, 86, 10, C.skin, 4)
            + shape('M54 68 Q56 18 104 18 Q150 20 148 68 Q104 54 54 68Z', '#37334a', `<path d="M72 44 Q84 30 100 30" stroke="#6f6889" stroke-width="7" fill="none" stroke-linecap="round"/>`)
            + shape('M28 72 Q60 48 104 58 L100 70 Q60 66 34 82Z', INK) + '</g>'
            + line('M40 62 q-14 6 -10 20 M22 44 q-12 6 -10 16', 5, '#5bb7d8');
    }

    // ---------- 場景 ----------
    const halftone = (w, h, color, o = 0.2) => {
        let s = '';
        for (let r = 0; r * 11 < h; r++) for (let c = 0; c * 11 < w + 11; c++) {
            const rad = 4.4 * (r * 11 / h);
            if (rad > 0.6) s += `<circle cx="${c * 11 + (r % 2) * 5.5}" cy="${r * 11}" r="${rad.toFixed(1)}"/>`;
        }
        return `<g fill="${color}" opacity="${o}">${s}</g>`;
    };
    const rays = (w, h, cx, cy, a, b, n = 18) => {
        let s = rect(0, 0, w, h, a);
        const R = w + h;
        for (let i = 0; i < n; i++) {
            const t = (i / n) * Math.PI * 2, u = t + Math.PI / n;
            s += `<path d="M${cx} ${cy} L${cx + Math.cos(t) * R} ${cy + Math.sin(t) * R} L${cx + Math.cos(u) * R} ${cy + Math.sin(u) * R}Z" fill="${b}"/>`;
        }
        return s;
    };
    const speed = (w, h, cx, cy, inner, c = INK) => { // 漫畫集中線
        let s = '';
        const R = w + h;
        for (let i = 0; i < 56; i++) {
            const t = (i / 56) * Math.PI * 2 + (i % 3) * 0.03;
            const r0 = inner * (1 + ((i * 7) % 5) * 0.09), d = 0.012 + ((i * 5) % 4) * 0.006;
            s += `<path d="M${cx + Math.cos(t) * r0 * 1.3} ${cy + Math.sin(t) * r0} L${cx + Math.cos(t - d) * R} ${cy + Math.sin(t - d) * R} L${cx + Math.cos(t + d) * R} ${cy + Math.sin(t + d) * R}Z" fill="${c}"/>`;
        }
        return s;
    };
    const lamp = (x, len) => line(`M${x} 0 V${len}`, 5) + shape(`M${x - 34} ${len + 30} Q${x - 30} ${len} ${x} ${len} Q${x + 30} ${len} ${x + 34} ${len + 30}Z`, C.red)
        + oval(x, len + 32, 20, 7, '#fff3b0', 4);
    const wall = (w, h) => {
        let s = rect(0, 0, w, h, '#f1c67f') + rect(0, h * 0.62, w, h * 0.38, C.tealD);
        for (let x = 0; x < w; x += 27) s += rect(x, h * 0.62, 2.5, h * 0.38, INK) ;
        return s + rect(0, h * 0.6, w, 12, '#d08a52', 4);
    };
    const table = (w) => rect(0, 0, w, 22, '#d08a52', 5, 6) + rect(10, 22, w - 20, 200, '#96552f', 5);

    function playBg() {
        const H = 960, W = 540, top = 372, vy = 190;
        let s = wall(W, top);
        // 窗戶與夜景
        s += rect(24, 118, 170, 116, '#26304f', 6, 4) + dot(158, 146, 13, '#fff3b0')
            + `<g fill="#3d4a73"><rect x="36" y="176" width="30" height="56"/><rect x="72" y="156" width="34" height="76"/><rect x="114" y="186" width="66" height="46"/></g>`
            + `<g fill="${C.yellow}"><rect x="42" y="184" width="6" height="7"/><rect x="54" y="198" width="6" height="7"/><rect x="80" y="166" width="6" height="7"/><rect x="92" y="182" width="6" height="7"/><rect x="128" y="196" width="7" height="7"/><rect x="152" y="206" width="7" height="7"/></g>`
            + line('M109 120 V232 M26 176 H192', 6);
        // 牆上海報
        s += rect(214, 126, 98, 96, C.red, 5, 4) + at(263, 180, burger(), 0.95);
        // 垃圾桶
        s += at(334, 214, bins(), 0.86);
        // 地磚
        const cx = W / 2, rows = [];
        for (let z = 6.2; z > 0.9; z *= 0.84) rows.push(vy + (top - vy) * 6.2 / z);
        s += rect(0, top, W, H - top, '#f6e3bf');
        for (let r = 0; r < rows.length - 1; r++) {
            const y0 = rows[r], y1 = rows[r + 1], k0 = (y0 - vy) / (top - vy), k1 = (y1 - vy) / (top - vy);
            for (let c = -9; c < 9; c++) if ((c + r) & 1) {
                const g = 62;
                s += `<path d="M${cx + c * g * k0} ${y0} L${cx + (c + 1) * g * k0} ${y0} L${cx + (c + 1) * g * k1} ${y1} L${cx + c * g * k1} ${y1}Z" fill="#e6bf87"/>`;
            }
        }
        s += line(`M0 ${top} H${W}`, 6) + `<g transform="translate(0 700)">${halftone(W, 260, '#8d5a34', 0.22)}</g>`;
        // 左後方的桌子與小孩
        s += oval(80, 470, 100, 16, 'rgba(29,26,38,.25)') + at(18, 262, kid(), 0.66) + at(-20, 396, rect(0, 0, 172, 18, '#d08a52', 5, 6) + rect(66, 18, 20, 52, '#96552f', 5) + rect(42, 66, 68, 10, '#96552f', 5, 4));
        s += at(122, 378, burger(), 0.5);
        return svg(W, H, s);
    }

    function splat(n, r, seed) {
        let d = '';
        for (let i = 0; i < n; i++) {
            const a = (i / n) * Math.PI * 2, b = ((i + 0.5) / n) * Math.PI * 2;
            const o = r * (0.78 + ((i * seed) % 5) * 0.09), m = r * 0.52;
            const p = (t, l) => `${(Math.cos(t) * l).toFixed(1)} ${(Math.sin(t) * l).toFixed(1)}`;
            d += i ? '' : `M${p(-Math.PI / n, m)}`;
            d += ` Q${p(a - 0.12, o * 1.12)} ${p(a, o)} Q${p(a + 0.12, o * 1.12)} ${p(b, m)}`;
        }
        return d + 'Z';
    }

    const table2 = {
        'bg-play': playBg,
        'dad-idle': () => svg(320, 420, dad({ pose: 'idle' })),
        'dad-wind': () => svg(320, 420, dad({ pose: 'wind' })),
        'dad-throw': () => svg(320, 420, dad({ pose: 'throw', mouth: 'yell' })),
        'clerk-0': () => svg(260, 380, clerkBack()),
        'clerk-1': () => svg(260, 380, clerkBack({ step: 1 })),
        'clerk-hit': () => svg(260, 380, `<g transform="translate(0 6)">${clerkBack({ hit: true })}</g>`),
        'manager': () => svg(300, 330, manager()),
        'cup': () => svg(90, 140, at(42, 84, cup())),
        'cup-big': () => svg(90, 140, at(42, 84, cup(true))),
        'splat': () => svg(200, 200, at(100, 100, shape(splat(11, 82, 3), C.teaL, `<path d="${splat(9, 46, 2)}" fill="#ffd27a"/>`, 6)
            + rect(24, -34, 20, 20, '#d9f2f7', 4, 4) + rect(-46, 4, 18, 18, '#d9f2f7', 4, 4))),
        'puddle': () => svg(160, 60, [4, 0].map(w => [[78, 30, 50, 16], [40, 34, 24, 9], [116, 26, 28, 10], [96, 42, 26, 9], [146, 40, 7, 4], [12, 24, 6, 3.5]]
            .map(([x, y, rx, ry]) => oval(x, y, rx + w, ry + w, w ? INK : C.tea)).join('')).join('') + oval(70, 25, 26, 5, C.teaL) + oval(112, 23, 9, 3, C.teaL)),
        'drop': () => svg(20, 20, dot(10, 10, 7, C.teaL, 3)),
        'cover-bg': () => svg(540, 960, rays(540, 960, 270, 400, '#e2402f', '#f7bd2b', 14) + `<g transform="translate(0 520)">${halftone(540, 440, INK, 0.5)}</g>`),
        'speed': () => svg(540, 960, speed(540, 960, 270, 480, 330)),

        // 開場四格
        'story-1': () => svg(508, 220, wall(508, 220) + rect(300, 24, 130, 86, '#26304f', 5, 4) + dot(396, 52, 11, '#fff3b0') + line('M365 26 V108', 5)
            + at(84, -8, dad({ pose: 'eat', mouth: 'chew', heat: false, held: 'burger', legs: false, look: 4 }), 0.72)
            + at(306, 60, kid(), 0.72) + at(30, 170, table(448)) + at(74, 142, cup(), 0.68) + at(276, 156, burger(), 0.55) + lamp(44, 6) + lamp(464, 6)),
        'story-2': () => svg(249, 230, wall(249, 230) + rect(0, 196, 249, 40, '#e6bf87', 5) + at(78, 48, bins(), 0.8) + at(6, 36, clerkBack({ bag: true }), 0.52)
            + line('M150 52 q-8 -10 0 -18 q8 -8 0 -18 M180 50 q-8 -10 0 -18 q8 -8 0 -18', 5, '#6f8f3a')),
        'story-3': () => svg(249, 230, rays(249, 230, 120, 140, '#e2402f', '#c62a24', 16) + speed(249, 230, 124, 150, 120)
            + at(-12, 50, dad({ pose: 'point', mouth: 'yell', legs: false }), 0.82)),
        'story-4': () => svg(508, 300, rays(508, 300, 330, 170, C.yellow, '#ffd866', 14) + `<g transform="translate(0 120)">${halftone(508, 180, C.red, 0.35)}</g>`
            + at(168, -8, clerkFront(), 0.96, 3)),

        // 結局三格
        'end-1': () => svg(508, 320, wall(508, 320) + rect(0, 270, 508, 60, '#e6bf87', 5) + rect(196, 40, 110, 84, C.red, 5, 4) + at(251, 86, burger(), 0.9)
            + at(4, 72, dad({ pose: 'eat', mouth: 'grit', held: '', legs: false, look: 5 }), 0.62) + at(-10, 252, table(240))
            + at(196, 60, manager(), 0.77) + at(40, 236, cup(), 0.5)),
        'end-2': () => svg(508, 200, rays(508, 200, 150, 120, '#e2402f', '#c62a24', 18) + at(262, 28, bins(), 0.98)
            + at(8, 14, dad({ pose: 'point', mouth: 'yell', legs: false }), 0.74)
            + line('M282 60 L484 200 M484 60 L282 200', 24) + line('M282 60 L484 200 M484 60 L282 200', 13, C.yellow)),
        'end-3': () => {
            const mic = (x, y, c, r) => at(x, y, limb('M0 40 L0 100', 14, '#4a4358') + rect(-19, 18, 38, 26, c, 5, 4) + oval(0, 0, 17, 21, '#5d566e', 5) + line('M-10 -6 H10 M-12 3 H12', 3), 1, r);
            const flash = (x, y, s) => at(x, y, `<path d="M0 -40 L8 -9 L40 0 L8 9 L0 40 L-8 9 L-40 0 L-8 -9Z" fill="#fffbe0"/>`, s);
            return svg(508, 260, rect(0, 0, 508, 260, '#26304f') + `<g fill="#313d63"><rect x="20" y="30" width="80" height="240"/><rect x="120" y="70" width="60" height="200"/><rect x="340" y="50" width="70" height="220"/><rect x="430" y="20" width="80" height="250"/></g>`
                + flash(70, 80, 1.1) + flash(440, 66, 1.3) + flash(392, 130, 0.6)
                + at(112, 12, shape('M46 330 Q40 214 110 200 H210 Q280 214 274 330Z', '#3c4157', dark('M200 190 H300 V340 H190Z', 0.2)) + line('M136 206 V250 M184 206 V250', 5, C.white)
                    + dadHead({ mouth: 'chew', heat: false })
                    + shape('M97 124 Q160 108 223 124 L219 156 Q196 186 160 186 Q124 186 101 156Z', '#2b2737', line('M112 142 H208 M118 158 H202', 3, '#575069'))
                    + shape('M88 92 Q76 8 160 6 Q244 8 232 92 Q160 70 88 92Z', '#2f3550', line('M112 48 Q124 28 146 24', 7, '#626b91'))
                    + shape('M72 94 Q160 58 248 94 Q256 110 240 110 Q160 84 80 110 Q64 110 72 94Z', '#1f243a'), 0.92)
                + mic(132, 176, C.red, 24) + mic(262, 196, C.yellow, 0) + mic(392, 178, C.teal, -24));
        }
    };

    return {
        C, table: table2,
        // 全部轉成貼圖；data URI 在 file:// 雙擊開檔時也能用
        load(scene) {
            return Promise.all(Object.entries(table2).map(([key, make]) => new Promise((ok, bad) => {
                if (scene.textures.exists(key)) return ok();
                const img = new Image();
                img.onload = () => { scene.textures.addImage(key, img); ok(); };
                img.onerror = () => bad(new Error(`美術 ${key} 載入失敗`));
                img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(make());
            })));
        }
    };
})();
