// ============================================================================
// СЦЕНА 2: ФИЗИКА ЗАДАЧИ И КЛИМАТИЧЕСКИЙ КОНФИГУРАТОР (v2.3)
// Подсветка активных деталей на разрезе + динамические номера в кружках
// с разведением тонких деталей (поз. 2, поз. 8) по вертикали и тултипами.
// ============================================================================

const PhysicsModule = {
    activeLayerId: 'ex',
    activeClimateId: 'arctic',

    init() {
        this.renderCutawaySprites();
        this.renderLayers();
        this.renderClimateTabs();
        this.selectLayer(this.activeLayerId);
        this.selectClimate(this.activeClimateId);
    },

    renderCutawaySprites() {
        const box = document.getElementById('phys-cutaway');
        if (!box) return;
        const { canvasW, canvasH } = window.VKVB2T_DATA.meta;
        box.innerHTML = '';

        // Тонких соседей (поз. 2 O-ring и поз. 8 Заглушка) ставим сверху, остальные — снизу,
        // чтобы кружки номеров никогда не перекрывали друг друга даже на 13" экране.
        const topPlacedIds = new Set([2, 8]);

        window.VKVB2T_DATA.parts.forEach(p => {
            const img = document.createElement('img');
            img.src = p.file;
            img.alt = p.name;
            img.className = 'cutaway-part-layer';
            img.dataset.partId = p.id;
            img.style.left = `${(p.ex / canvasW) * 100}%`;
            img.style.top = `${(p.ey / canvasH) * 100}%`;
            img.style.width = `${(p.w / canvasW) * 100}%`;
            img.style.height = `${(p.h / canvasH) * 100}%`;
            img.style.zIndex = p.z;
            img.title = `Поз. ${p.id}: ${p.name}`;
            box.appendChild(img);

            const badge = document.createElement('span');
            const isTop = topPlacedIds.has(p.id);
            const cxPct = ((p.ex + p.w / 2) / canvasW) * 100;
            const alignCls = cxPct > 84 ? 'tip-right' : (cxPct < 16 ? 'tip-left' : '');

            badge.className = `cutaway-part-badge ${isTop ? 'pos-top' : 'pos-bottom'} ${alignCls}`.trim();
            badge.dataset.partId = p.id;
            badge.dataset.tip = `Поз. ${p.id}: ${p.name}`;
            badge.textContent = p.id;
            badge.title = `Поз. ${p.id}: ${p.name}`;
            badge.style.left = `${cxPct}%`;
            badge.style.top = isTop ? '13%' : '87%';
            box.appendChild(badge);
        });
    },

    renderLayers() {
        const list = document.getElementById('physics-layers-list');
        if (!list) return;
        list.innerHTML = window.VKVB2T_DATA.physicsLayers.map(layer => `
            <button class="layer-card" data-layer="${layer.id}" style="--layer-color:${layer.color}">
                <div class="layer-head">
                    <span>${layer.icon}</span>
                    <span>${layer.num}. ${layer.title}</span>
                </div>
                <div class="layer-short">${layer.short}</div>
            </button>
        `).join('');

        list.querySelectorAll('.layer-card').forEach(btn => {
            btn.addEventListener('click', () => this.selectLayer(btn.dataset.layer));
        });
    },

    selectLayer(id) {
        this.activeLayerId = id;
        const layer = window.VKVB2T_DATA.physicsLayers.find(l => l.id === id);
        if (!layer) return;

        document.querySelectorAll('.layer-card').forEach(b => {
            b.classList.toggle('active', b.dataset.layer === id);
        });

        document.getElementById('phys-active-title').textContent = `${layer.icon} ${layer.title}`;
        const badge = document.getElementById('phys-active-badge');
        badge.textContent = layer.badge;
        badge.style.borderColor = layer.color;
        badge.style.color = layer.color;

        document.getElementById('phys-detail').textContent = layer.detail;
        document.getElementById('phys-risk').textContent = layer.riskWithout;

        document.querySelectorAll('#phys-cutaway .cutaway-part-layer').forEach(el => {
            const pid = Number(el.dataset.partId);
            const isLit = layer.highlightParts.includes(pid);
            el.classList.toggle('lit', isLit);
            el.classList.toggle('dimmed', !isLit);
            el.style.setProperty('--lit-color', layer.color);
        });

        document.querySelectorAll('#phys-cutaway .cutaway-part-badge').forEach(el => {
            const pid = Number(el.dataset.partId);
            const isLit = layer.highlightParts.includes(pid);
            el.classList.toggle('lit', isLit);
            el.style.setProperty('--lit-color', layer.color);
        });

        window.AudioEngine && window.AudioEngine.play(`phys_${id}`, true);
    },

    renderClimateTabs() {
        const wrap = document.getElementById('climate-tabs');
        if (!wrap) return;
        wrap.innerHTML = window.VKVB2T_DATA.climatePresets.map(c => `
            <button class="climate-btn" data-cid="${c.id}">${c.icon} ${c.label}</button>
        `).join('');

        wrap.querySelectorAll('.climate-btn').forEach(b => {
            b.addEventListener('click', () => this.selectClimate(b.dataset.cid));
        });
    },

    selectClimate(cid) {
        this.activeClimateId = cid;
        const c = window.VKVB2T_DATA.climatePresets.find(x => x.id === cid);
        if (!c) return;

        document.querySelectorAll('.climate-btn').forEach(b => {
            b.classList.toggle('active', b.dataset.cid === cid);
        });

        const out = document.getElementById('climate-output');
        out.innerHTML = `
            <div class="climate-stat">
                <div class="detail-lbl">КОД ИСПОЛНЕНИЯ</div>
                <div class="climate-stat-v gold">${c.code}</div>
                <div style="font-size:0.72rem; color:var(--text-muted); margin-top:0.2rem;">${c.climate}</div>
            </div>
            <div class="climate-stat">
                <div class="detail-lbl">ТЕМПЕРАТУРА / МОНТАЖ</div>
                <div class="climate-stat-v cyan">${c.temp}</div>
                <div style="font-size:0.72rem; color:var(--text-muted); margin-top:0.2rem;">${c.sealRec}</div>
            </div>
            <div class="climate-stat">
                <div class="detail-lbl">МАТЕРИАЛ КОРПУСА</div>
                <div class="climate-stat-v" style="font-size:0.8rem; line-height:1.3;">${c.matRec}</div>
            </div>
            <div class="climate-stat" style="border-left:3px solid var(--emerald);">
                <div class="detail-lbl">ПОЧЕМУ ИМЕННО ТАК</div>
                <div style="font-size:0.8rem; color:var(--text-soft); line-height:1.4;">${c.why}</div>
            </div>
        `;
    }
};

window.PhysicsModule = PhysicsModule;
