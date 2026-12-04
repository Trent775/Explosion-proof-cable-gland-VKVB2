// ============================================================================
// СЦЕНА 6: БОЕВОЙ СИМУЛЯТОР (РЕЖИМ ОБУЧЕНИЯ) + ОТРАСЛИ (РЕЖИМ КЛИЕНТА)
// ============================================================================

const SimulatorModule = {
    currentIdx: 0,
    solved: new Set(),

    init() {
        this.renderCase();
        this.renderClientScenarios();
    },

    renderCase() {
        const container = document.getElementById('sim-container');
        if (!container) return;
        const cases = window.VKVB2T_DATA.salesCases;
        const c = cases[this.currentIdx];

        document.getElementById('sim-progress').textContent = `Пройдено: ${this.solved.size} / ${cases.length}`;

        container.innerHTML = `
            <div class="glass sim-card">
                <div>
                    <div class="kicker">${c.badge}</div>
                    <h3 style="font-size:1.35rem; font-weight:800; margin-bottom:0.65rem;">${c.title}</h3>
                    <p style="font-size:0.95rem; line-height:1.6; color:var(--text-soft); margin-bottom:1.1rem;">${c.scenario}</p>
                    <div class="sim-options" id="sim-opts">
                        ${c.options.map((opt, idx) => `
                            <button class="sim-opt" data-opt="${idx}">${String.fromCharCode(65 + idx)}. ${opt.text}</button>
                        `).join('')}
                    </div>
                </div>
                <div>
                    <div class="sim-feedback" id="sim-fb"></div>
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-top:0.9rem;">
                        <button class="mini-btn" id="sim-open-cfg">🧩 Проверить в Конфигураторе</button>
                        <button class="btn-primary" id="sim-next" style="padding:0.65rem 1.25rem;">
                            ${this.currentIdx < cases.length - 1 ? 'Следующий кейс →' : 'Начать заново ↻'}
                        </button>
                    </div>
                </div>
            </div>

            <div class="glass sim-card" style="justify-content:flex-start;">
                <div class="kicker">ШПАРГАЛКА МЕНЕДЖЕРА НА 30 СЕКУНД</div>
                <div class="insp-card">
                    <div class="insp-card-lbl">1. ТЕМПЕРАТУРА И СРЕДА</div>
                    <div class="insp-card-txt">Ниже −40 °C или выше +100 °C → строго <b>Силикон (С)</b> до −60…+130 °C. Масла и ГСМ до −40 °C → <b>МБС (Р)</b>. Агрессивная химия / море → <b>Нержавейка 08Х18Н10 (Н)</b>.</div>
                </div>
                <div class="insp-card why-card">
                    <div class="insp-card-lbl">2. ПРОВЕРКА РЕЗЬБЫ ТРУБЫ</div>
                    <div class="insp-card-txt">Не путать метрическую <b>M</b> и трубную цилиндрическую <b>G</b> на выходе D4. В аналогах ГОРЭЛТЕХ КОВТВ с индексом <b>G</b> всегда используется трубная резьба G.</div>
                </div>
                <div class="insp-card sales-card">
                    <div class="insp-card-lbl">3. ГЛАВНЫЕ КОЗЫРИ НА ВСТРЕЧЕ</div>
                    <div class="insp-card-txt">Разъёмный трубный узел (поз. 11–12), антифрикционное кольцо (поз. 9), двойной IP68, 216 готовых SKU и единый бренд СПК ГОФРОМАТИК.</div>
                </div>
            </div>
        `;

        container.querySelectorAll('.sim-opt').forEach(btn => {
            btn.addEventListener('click', () => {
                const idx = Number(btn.dataset.opt);
                const opt = c.options[idx];
                const fb = document.getElementById('sim-fb');

                container.querySelectorAll('.sim-opt').forEach(b => b.disabled = true);
                btn.classList.add(opt.correct ? 'is-correct' : 'is-wrong');
                if (!opt.correct) {
                    const rightIdx = c.options.findIndex(o => o.correct);
                    container.querySelector(`[data-opt="${rightIdx}"]`).classList.add('is-correct');
                } else {
                    this.solved.add(c.id);
                    document.getElementById('sim-progress').textContent = `Пройдено: ${this.solved.size} / ${cases.length}`;
                }

                fb.className = `sim-feedback show ${opt.correct ? 'ok' : 'err'}`;
                fb.textContent = (opt.correct ? '✓ ' : '✕ ') + opt.feedback;
            });
        });

        document.getElementById('sim-open-cfg').addEventListener('click', () => {
            window.App && window.App.goTo('configurator');
        });

        document.getElementById('sim-next').addEventListener('click', () => {
            this.currentIdx = (this.currentIdx + 1) % cases.length;
            this.renderCase();
        });
    },

    renderClientScenarios() {
        const grid = document.getElementById('client-scenarios-grid');
        if (!grid) return;
        grid.innerHTML = window.VKVB2T_DATA.clientScenarios.map(s => `
            <div class="glass client-card">
                <div style="font-size:1.45rem;">${s.icon}</div>
                <div style="font-size:1.05rem; font-weight:800;">${s.title}</div>
                <div class="mono" style="font-size:0.74rem; color:var(--ex-gold);">${s.spec}</div>
                <div style="font-size:0.86rem; color:var(--text-soft); line-height:1.5;">${s.desc}</div>
            </div>
        `).join('');
    }
};

window.SimulatorModule = SimulatorModule;
