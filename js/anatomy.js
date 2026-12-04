// ============================================================================
// СЦЕНА 3: АНАТОМИЯ ВКВБ2Т — 12 ДЕТАЛЕЙ В 4 СМЫСЛОВЫХ ЗОНАХ
// 1. CAD-сборка 0–100% на реальных спрайтах из Схема 1.jpg + автотур 1→12
// 2. Живое фото комплекта (kit_real.jpg) + ResizeObserver радар хотспотов
// 3. Чертёж размеров (scheme_dims.jpg)
// Скрытый калибратор хотспотов: Ctrl + Shift + K
// ============================================================================

const AnatomyModule = {
    labMode: 'cad',       // 'cad' | 'photo' | 'dims'
    explodePct: 100,      // 0..100
    selectedId: 1,
    activeZoneId: 'z1',
    tourTimer: null,
    calibMode: false,

    init() {
        this.renderZones();
        this.renderCadSprites();
        this.renderStrip();
        this.bindControls();
        this.initPhotoRadar();
        this.selectPart(1, false);
        this.applyExplode(100);
    },

    renderZones() {
        const container = document.getElementById('zones-list');
        if (!container) return;
        const { zones, parts } = window.VKVB2T_DATA;
        container.innerHTML = `
            <div class="detail-lbl" style="padding:0 0.25rem;">4 ФУНКЦИОНАЛЬНЫЕ ЗОНЫ</div>
            ${zones.map(z => {
                const zParts = parts.filter(p => p.zone === z.id);
                return `
                    <div class="zone-box" data-zone="${z.id}" style="--z-color:${z.color}">
                        <button class="zone-btn" data-toggle-zone="${z.id}">
                            <div>
                                <div class="zone-title">
                                    <span class="zone-dot" style="background:${z.color}"></span>
                                    <span>${z.num}. ${z.title}</span>
                                </div>
                                <div class="zone-sub">${z.subtitle}</div>
                            </div>
                            <span class="zone-chevron">▼</span>
                        </button>
                        <div class="zone-parts">
                            ${zParts.map(p => `
                                <button class="part-row-btn" data-part="${p.id}">
                                    <span class="part-idx">${p.id}</span>
                                    <span>${p.name}</span>
                                </button>
                            `).join('')}
                        </div>
                    </div>
                `;
            }).join('')}
        `;

        container.querySelectorAll('[data-toggle-zone]').forEach(btn => {
            btn.addEventListener('click', () => {
                this.stopTour();
                const zid = btn.dataset.toggleZone;
                this.openZone(zid);
                const firstPart = window.VKVB2T_DATA.parts.find(p => p.zone === zid);
                if (firstPart) this.selectPart(firstPart.id);
            });
        });

        container.querySelectorAll('.part-row-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.stopTour();
                this.selectPart(Number(btn.dataset.part));
            });
        });
    },

    openZone(zid) {
        this.activeZoneId = zid;
        document.querySelectorAll('.zone-box').forEach(box => {
            box.classList.toggle('open', box.dataset.zone === zid);
        });
    },

    renderCadSprites() {
        const vp = document.getElementById('cad-viewport');
        if (!vp) return;
        const { canvasW, canvasH } = window.VKVB2T_DATA.meta;
        vp.innerHTML = '';

        window.VKVB2T_DATA.parts.forEach(p => {
            const img = document.createElement('img');
            img.src = p.file;
            img.alt = p.name;
            img.className = 'cad-sprite';
            img.dataset.part = p.id;
            img.style.top = `${(p.ey / canvasH) * 100}%`;
            img.style.width = `${(p.w / canvasW) * 100}%`;
            img.style.height = `${(p.h / canvasH) * 100}%`;
            img.style.zIndex = p.z;
            img.title = `Поз. ${p.id}: ${p.name}`;
            img.addEventListener('click', () => {
                this.stopTour();
                this.selectPart(p.id);
            });
            vp.appendChild(img);

            const pill = document.createElement('button');
            pill.className = 'cad-part-pill';
            pill.dataset.pill = p.id;
            pill.textContent = p.id;
            pill.title = p.name;
            pill.addEventListener('click', () => {
                this.stopTour();
                this.selectPart(p.id);
            });
            vp.appendChild(pill);
        });
    },

    applyExplode(pct) {
        this.explodePct = Math.max(0, Math.min(100, Number(pct)));
        const slider = document.getElementById('explode-slider');
        if (slider && Number(slider.value) !== this.explodePct) slider.value = this.explodePct;

        const t = this.explodePct / 100;
        const { canvasW } = window.VKVB2T_DATA.meta;

        window.VKVB2T_DATA.parts.forEach(p => {
            const curX = p.ax + (p.ex - p.ax) * t;
            const img = document.querySelector(`.cad-sprite[data-part="${p.id}"]`);
            const pill = document.querySelector(`.cad-part-pill[data-pill="${p.id}"]`);
            if (img) img.style.left = `${(curX / canvasW) * 100}%`;
            if (pill) {
                pill.style.left = `${((curX + p.w / 2) / canvasW) * 100}%`;
                pill.style.opacity = t < 0.2 ? '0' : '1';
                pill.style.pointerEvents = t < 0.2 ? 'none' : 'auto';
            }
        });
    },

    renderStrip() {
        const strip = document.getElementById('parts-strip');
        if (!strip) return;
        strip.innerHTML = window.VKVB2T_DATA.parts.map(p =>
            `<button class="strip-num" data-strip="${p.id}" title="${p.name}">${p.id}</button>`
        ).join('');
        strip.querySelectorAll('.strip-num').forEach(btn => {
            btn.addEventListener('click', () => {
                this.stopTour();
                this.selectPart(Number(btn.dataset.strip));
            });
        });
    },

    selectPart(id, playSound = true) {
        const part = window.VKVB2T_DATA.parts.find(p => p.id === id);
        if (!part) return;
        this.selectedId = id;
        this.openZone(part.zone);

        // Если сборка 0% и пользователь выбирает внутреннюю деталь (3,4,5,7,8,9), мягко приоткрываем схему
        if (this.labMode === 'cad' && this.explodePct < 35 && [3, 4, 5, 7, 8, 9].includes(id)) {
            this.applyExplode(85);
        }

        document.querySelectorAll('.part-row-btn').forEach(b => b.classList.toggle('active', Number(b.dataset.part) === id));
        document.querySelectorAll('.strip-num').forEach(b => b.classList.toggle('active', Number(b.dataset.strip) === id));
        document.querySelectorAll('.cad-part-pill').forEach(b => b.classList.toggle('selected', Number(b.dataset.pill) === id));

        document.querySelectorAll('.cad-sprite').forEach(img => {
            const pid = Number(img.dataset.part);
            img.classList.toggle('selected', pid === id);
            img.classList.toggle('muted', this.explodePct >= 30 && pid !== id);
        });

        document.querySelectorAll('.hotspot-pin').forEach(pin => {
            const pid = Number(pin.dataset.part);
            pin.classList.toggle('active', pid === id);
            pin.classList.toggle('dimmed', pid !== id);
        });

        this.renderInspector(part);
        if (playSound && window.AudioEngine) window.AudioEngine.play(`part_${id}`, false);
    },

    renderInspector(part) {
        const zone = window.VKVB2T_DATA.zones.find(z => z.id === part.zone);
        const panel = document.getElementById('part-inspector');
        if (!panel) return;

        panel.innerHTML = `
            <div class="insp-top">
                <span class="insp-badge">ПОЗИЦИЯ ${part.id} ИЗ 12</span>
                <div class="insp-nav">
                    <button class="mini-btn" id="insp-prev" title="Предыдущая деталь">←</button>
                    <button class="mini-btn" id="insp-next" title="Следующая деталь">→</button>
                </div>
            </div>
            <div>
                <div style="font-size:0.72rem; font-weight:700; color:${zone.color}; margin-bottom:0.2rem;">${zone.num}. ${zone.title}</div>
                <div class="insp-title">${part.name}</div>
                <div class="insp-tag" style="margin-top:0.25rem;">${part.tag}</div>
            </div>
            <div class="insp-card">
                <div class="insp-card-lbl">ИНЖЕНЕРНАЯ ФУНКЦИЯ</div>
                <div class="insp-card-txt">${part.what}</div>
            </div>
            <div class="insp-card why-card">
                <div class="insp-card-lbl">ПОЧЕМУ СДЕЛАНО ИМЕННО ТАК</div>
                <div class="insp-card-txt">${part.why}</div>
            </div>
            <div class="insp-card sales-card training-only">
                <div class="insp-card-lbl">АРГУМЕНТ ДЛЯ КЛИЕНТА / МОНТАЖНИКА</div>
                <div class="insp-card-txt">${part.sales}</div>
            </div>
        `;

        document.getElementById('insp-prev').addEventListener('click', () => {
            this.stopTour();
            this.selectPart(part.id > 1 ? part.id - 1 : 12);
        });
        document.getElementById('insp-next').addEventListener('click', () => {
            this.stopTour();
            this.selectPart(part.id < 12 ? part.id + 1 : 1);
        });
    },

    setLabMode(mode) {
        this.labMode = mode;
        document.querySelectorAll('[data-lab]').forEach(b => b.classList.toggle('active', b.dataset.lab === mode));
        document.getElementById('cad-viewport').style.display = mode === 'cad' ? 'block' : 'none';
        document.getElementById('kit-photo-wrap').style.display = mode === 'photo' ? 'flex' : 'none';
        document.getElementById('dims-wrap').style.display = mode === 'dims' ? 'flex' : 'none';
        document.getElementById('cad-controls').style.visibility = mode === 'cad' ? 'visible' : 'hidden';

        if (mode !== 'cad') this.stopTour();
        if (mode === 'photo') requestAnimationFrame(() => this.renderPhotoHotspots());
    },

    // ResizeObserver-радар для идеального позиционирования хотспотов на kit_real.jpg при любом разрешении
    initPhotoRadar() {
        const wrap = document.getElementById('kit-photo-wrap');
        const img = document.getElementById('kit-real-img');
        if (!wrap || !img) return;

        const ro = new ResizeObserver(() => {
            if (this.labMode === 'photo') requestAnimationFrame(() => this.renderPhotoHotspots());
        });
        ro.observe(wrap);
        img.addEventListener('load', () => this.renderPhotoHotspots());

        // Калибровка по клику в режиме Ctrl+Shift+K
        wrap.addEventListener('click', (e) => {
            if (!this.calibMode) return;
            const rect = this.getRenderedImageRect();
            if (!rect) return;
            const leftPct = (((e.clientX - rect.x) / rect.w) * 100).toFixed(1);
            const topPct = (((e.clientY - rect.y) / rect.h) * 100).toFixed(1);
            const snippet = `kit: { left: ${leftPct}, top: ${topPct} }`;
            navigator.clipboard && navigator.clipboard.writeText(snippet).catch(() => {});
            // Сразу переставляем активную точку для мгновенного предпросмотра
            const p = window.VKVB2T_DATA.parts.find(x => x.id === this.selectedId);
            if (p) {
                p.kit.left = Number(leftPct);
                p.kit.top = Number(topPct);
                this.renderPhotoHotspots();
            }
            window.showToast && window.showToast(`Поз. ${this.selectedId}: ${snippet} (скопировано)`);
        });
    },

    getRenderedImageRect() {
        const wrap = document.getElementById('kit-photo-wrap');
        const img = document.getElementById('kit-real-img');
        if (!wrap || !img || !img.naturalWidth || !wrap.clientWidth) return null;
        const cw = wrap.clientWidth, ch = wrap.clientHeight;
        const nw = img.naturalWidth, nh = img.naturalHeight;
        const scale = Math.min(cw / nw, ch / nh);
        const rw = nw * scale, rh = nh * scale;
        const box = wrap.getBoundingClientRect();
        return {
            x: box.left + (cw - rw) / 2,
            y: box.top + (ch - rh) / 2,
            ox: (cw - rw) / 2,
            oy: (ch - rh) / 2,
            w: rw,
            h: rh
        };
    },

    renderPhotoHotspots() {
        const container = document.getElementById('kit-hotspots');
        const rect = this.getRenderedImageRect();
        if (!container || !rect) return;

        container.innerHTML = '';
        window.VKVB2T_DATA.parts.forEach(p => {
            const pin = document.createElement('div');
            pin.className = 'hotspot-pin' + (p.id === this.selectedId ? ' active' : ' dimmed');
            pin.dataset.part = p.id;
            pin.style.left = `${rect.ox + (p.kit.left / 100) * rect.w}px`;
            pin.style.top = `${rect.oy + (p.kit.top / 100) * rect.h}px`;
            pin.title = `Поз. ${p.id}: ${p.name}`;
            pin.innerHTML = `<div class="hotspot-ring"></div><div class="hotspot-core">${p.id}</div>`;
            pin.addEventListener('click', (e) => {
                if (this.calibMode) return;
                e.stopPropagation();
                this.selectPart(p.id);
            });
            container.appendChild(pin);
        });
    },

    toggleTour() {
        const btn = document.getElementById('btn-tour');
        if (this.tourTimer) {
            this.stopTour();
            return;
        }
        this.setLabMode('cad');
        this.applyExplode(100);
        let current = 1;
        this.selectPart(current);
        btn.textContent = '⏹ Стоп тур';
        this.tourTimer = setInterval(() => {
            current++;
            if (current > 12) {
                this.stopTour();
                this.applyExplode(0);
                setTimeout(() => this.applyExplode(100), 1400);
                return;
            }
            this.selectPart(current);
        }, 2600);
    },

    stopTour() {
        if (this.tourTimer) {
            clearInterval(this.tourTimer);
            this.tourTimer = null;
            const btn = document.getElementById('btn-tour');
            if (btn) btn.textContent = '▶ Тур 1→12';
        }
    },

    bindControls() {
        document.querySelectorAll('[data-lab]').forEach(btn => {
            btn.addEventListener('click', () => this.setLabMode(btn.dataset.lab));
        });
        document.getElementById('explode-slider').addEventListener('input', (e) => {
            this.stopTour();
            this.applyExplode(e.target.value);
        });
        document.getElementById('btn-assemble').addEventListener('click', () => {
            this.stopTour();
            this.applyExplode(0);
        });
        document.getElementById('btn-explode').addEventListener('click', () => {
            this.stopTour();
            this.applyExplode(100);
        });
        document.getElementById('btn-tour').addEventListener('click', () => this.toggleTour());

        // Скрытый калибратор Ctrl + Shift + K
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey && e.shiftKey && (e.key === 'K' || e.key === 'k' || e.key === 'Л' || e.key === 'л')) {
                e.preventDefault();
                this.calibMode = !this.calibMode;
                const badge = document.getElementById('calib-badge');
                if (badge) badge.classList.toggle('on', this.calibMode);
                if (this.calibMode) this.setLabMode('photo');
                window.showToast && window.showToast(this.calibMode ? 'Режим калибровки хотспотов ВКЛ' : 'Режим калибровки ВЫКЛ');
            }
        });
    }
};

window.AnatomyModule = AnatomyModule;
