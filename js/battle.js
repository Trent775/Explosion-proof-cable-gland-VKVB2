// ============================================================================
// СЦЕНА 4: ОТРАБОТКА ВОЗРАЖЕНИЙ И КАРТА КОНКУРЕНТОВ РФ
// (Скрывается автоматически при переключении в «Режим клиента»)
// ============================================================================

const BattleModule = {
    selectedCompId: 'zeta',

    init() {
        this.renderObjections();
        this.renderCompetitors();
        this.selectCompetitor('zeta');
    },

    renderObjections() {
        const grid = document.getElementById('objections-grid');
        if (!grid) return;
        grid.innerHTML = window.VKVB2T_DATA.objections.map(obj => `
            <div class="flip-card" data-obj="${obj.id}">
                <div class="flip-inner">
                    <div class="flip-face flip-front">
                        <div class="detail-lbl" style="color:var(--crimson);">${obj.badge}</div>
                        <div class="flip-quote">${obj.front}</div>
                        <div class="flip-hint">↻ Нажмите, чтобы открыть ответ инженера</div>
                    </div>
                    <div class="flip-face flip-back">
                        <div>
                            <div class="flip-back-title">✓ ${obj.backTitle}</div>
                            <div class="flip-back-txt">${obj.backText}</div>
                        </div>
                        <div class="flip-back-tip">⚡ ${obj.tip}</div>
                    </div>
                </div>
            </div>
        `).join('');

        grid.querySelectorAll('.flip-card').forEach(card => {
            card.addEventListener('click', () => card.classList.toggle('flipped'));
        });
    },

    renderCompetitors() {
        const tbody = document.getElementById('comp-tbody');
        if (!tbody) return;
        tbody.innerHTML = window.VKVB2T_DATA.competitors.map(c => `
            <tr data-comp="${c.id}" class="${c.isOurs ? 'ours-row' : ''}">
                <td>
                    <div style="font-weight:700;">${c.name}</div>
                    <div style="font-size:0.7rem; color:var(--text-muted);">${c.role}</div>
                </td>
                <td class="mono" style="font-size:0.75rem;">${c.ex}</td>
                <td style="font-size:0.78rem;">${c.tubeArmored}</td>
                <td><span class="mono" style="font-size:0.72rem; color:${c.isOurs ? 'var(--ex-gold)' : 'var(--text-soft)'};">${c.tier}</span></td>
            </tr>
        `).join('');

        tbody.querySelectorAll('tr').forEach(tr => {
            tr.addEventListener('click', () => this.selectCompetitor(tr.dataset.comp));
        });
    },

    selectCompetitor(id) {
        this.selectedCompId = id;
        const c = window.VKVB2T_DATA.competitors.find(x => x.id === id);
        if (!c) return;

        document.querySelectorAll('#comp-tbody tr').forEach(tr => {
            tr.classList.toggle('selected', tr.dataset.comp === id);
        });

        const box = document.getElementById('comp-battlecard');
        box.innerHTML = `
            <div>
                <div class="detail-lbl" style="color:var(--emerald);">${c.isOurs ? 'КЛЮЧЕВЫЕ ПРЕИМУЩЕСТВА ВКВБ2Т (АО «ЗЭТА»)' : `СИЛЬНАЯ ПОЗИЦИЯ ЗЭТА ПРОТИВ «${c.name}»`}</div>
                <div class="detail-txt">${c.win}</div>
            </div>
            <div style="border-left:1px solid var(--border); padding-left:0.85rem;">
                <div class="detail-lbl" style="color:var(--ex-gold);">ЧТО УЧИТЫВАТЬ НА ПЕРЕГОВОРАХ</div>
                <div class="detail-txt">${c.watchout}</div>
                <div class="mono" style="font-size:0.7rem; color:var(--cyan); margin-top:0.45rem;">Материалы: ${c.materials} · ${c.temp}</div>
            </div>
        `;
    }
};

window.BattleModule = BattleModule;
