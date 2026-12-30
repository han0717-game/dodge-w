/** 把成績畫成 1080x1350 的戰績圖：手機開分享選單，電腦直接下載 */
const Share = {
    render(scene, r) {
        const { C } = Art;
        const cv = document.createElement('canvas');
        cv.width = 1080; cv.height = 1350;
        const g = cv.getContext('2d');
        const pic = key => scene.textures.get(key).getSourceImage();
        const text = (s, x, y, size, fill, stroke = 0) => {
            g.font = `900 ${size}px ${FONT}`;
            g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
            if (stroke) { g.lineWidth = stroke; g.strokeStyle = C.ink; g.strokeText(s, x, y); }
            g.fillStyle = fill; g.fillText(s, x, y);
        };
        g.drawImage(pic('cover-bg'), 0, -140, 1080, 1920);
        g.drawImage(pic('dad-throw'), 520, 190, 520, 682);
        g.drawImage(pic('clerk-hit'), 70, 270, 420, 614);
        text('閃躲吧！W', 540, 120, 130, '#ffffff', 30);
        g.fillStyle = C.ink; g.beginPath(); g.roundRect(72, 842, 960, 440, 30); g.fill();
        g.fillStyle = C.cream; g.strokeStyle = C.ink; g.lineWidth = 12;
        g.beginPath(); g.roundRect(60, 830, 960, 440, 30); g.fill(); g.stroke();
        text(r.rank.title, 540, 905, 66, C.ink);
        text(r.score.toLocaleString(), 540, 1050, 170, C.red);
        text(`撐了 ${r.time.toFixed(1)} 秒　閃過 ${r.dodged} 杯　驚險 ${r.near} 次`, 540, 1195, 42, C.ink);
        return cv;
    },

    async save(scene, r) {
        const cv = this.render(scene, r);
        const blob = await new Promise((ok, bad) => cv.toBlob(b => (b ? ok(b) : bad(new Error('toBlob failed'))), 'image/png'));
        const file = new File([blob], `dodge-w-${r.score}.png`, { type: 'image/png' });
        if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
            try { return await navigator.share({ files: [file] }); }
            catch (e) { if (e.name === 'AbortError') return; }
        }
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = file.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    }
};
