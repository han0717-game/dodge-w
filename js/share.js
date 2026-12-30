/** 把成績畫成 1080x1350 的戰績圖：手機開分享選單，電腦直接下載 */
const Share = {
    render(scene, r) {
        const cv = document.createElement('canvas');
        cv.width = 1080; cv.height = 1350;
        const g = cv.getContext('2d');
        const text = (s, x, y, size, fill) => {
            g.font = `900 ${size}px ${FONT}`;
            g.textAlign = 'center'; g.textBaseline = 'middle';
            g.shadowColor = 'rgba(2,6,23,0.8)'; g.shadowBlur = 18; g.shadowOffsetY = 5;
            g.fillStyle = fill; g.fillText(s, x, y);
            g.shadowColor = 'transparent';
        };
        g.drawImage(scene.textures.get('throw').getSourceImage(), 0, -300, 1080, 1920);
        const shade = g.createLinearGradient(0, 0, 0, 1350);
        [[0, 0.75], [0.2, 0], [0.5, 0], [0.75, 0.9], [1, 0.95]].forEach(([p, o]) => shade.addColorStop(p, `rgba(15,23,42,${o})`));
        g.fillStyle = shade; g.fillRect(0, 0, 1080, 1350);
        text('閃躲吧！W', 540, 95, 104, '#ffc72c');
        g.fillStyle = 'rgba(15,23,42,0.9)'; g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 3;
        g.beginPath(); g.roundRect(50, 860, 980, 440, 44); g.fill(); g.stroke();
        text(r.rank.title, 540, 935, 62, '#f8fafc');
        text(r.score.toLocaleString(), 540, 1075, 170, '#ffc72c');
        text(`撐了 ${r.time.toFixed(1)} 秒　閃過 ${r.dodged} 杯　驚險 ${r.near} 次`, 540, 1220, 42, '#e2e8f0');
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
