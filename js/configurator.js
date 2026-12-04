// ============================================================================
// СЦЕНА 5: КОНФИГУРАТОР 216 АРТИКУЛОВ ВКВБ2Т + ПРЯМАЯ ЗАМЕНА ГОРЭЛТЕХ КОВТВ
// Прямой поиск по базе VKVB2T_SKUS (216 позиций), копирование в КП, экспорт CSV
// ============================================================================

const ConfiguratorModule = {
    filtered: [],
    kovtvMat: 'Л',
    kovtvSeal: 'С',

    init() {
        this.populateSelects();
        this.bindEvents();
        this.applyFilters();
        this.renderKovtv();
    },

    populateSelects() {
        const skus = window.VKVB2T_SKUS || [];
        const d1s = [...new Set(skus.map(s => s.d1))];
        const d4s = [...new Set(skus.map(s => s.d4))];

        const selD1 = document.getElementById('flt-d1');
        const selD4 = document.getElementById('flt-d4');
        d1s.forEach(v => {
            const opt = document.createElement('option');
            opt.value = v; opt.textContent = v;
            selD1.appendChild(opt);
        });
        d4s.forEach(v => {
            const opt = document.createElement('option');
            opt.value = v; opt.textContent = v;
            selD4.appendChild(opt);
        });
    },

    applyFilters() {
        const mat = document.getElementById('flt-mat').value;
        const seal = document.getElementById('flt-seal').value;
        const d1 = document.getElementById('flt-d1').value;
        const d4 = document.getElementById('flt-d4').value;
        const d3Val = parseFloat(document.getElementById('flt-d3').value);
        const q = document.getElementById('flt-q').value.trim().toLowerCase();

        this.filtered = (window.VKVB2T_SKUS || []).filter(s => {
            if (mat && s.mat !== mat) return false;
            if (seal && s.seal !== seal) return false;
            if (d1 && s.d1 !== d1) return false;
            if (d4 && s.d4 !== d4) return false;
            if (!isNaN(d3Val) && (d3Val < s.d3Min || d3Val > s.d3Max)) return false;
            if (q && !(s.sku.toLowerCase().includes(q) || s.name.toLowerCase().includes(q) || s.d1.toLowerCase().includes(q) || s.d4.toLowerCase().includes(q))) return false;
            return true;
        });

        this.renderSkuTable();
        this.renderFormula(this.filtered[0] || window.VKVB2T_SKUS[0]);
    },

    renderFormula(sku) {
        const strip = document.getElementById('formula-strip');
        if (!strip || !sku) return;
        const matTxt = sku.mat === 'Л' ? 'Латунь ЛС 59-1 (Нб6)' : 'Нержавейка 08Х18Н10';
        const sealTxt = sku.seal === 'С' ? 'Силикон (−60…+130 °C)' : 'МБС (−40…+100 °C)';
        strip.innerHTML = `
            <span class="detail-lbl" style="margin:0 0.5rem 0 0;">ФОРМУЛА ВЫБРАННОГО SKU:</span>
            <span class="code-seg">ВКВБ2Т</span>
            <span class="code-dash">-</span>
            <span class="code-seg gold-seg" title="${matTxt}">${sku.mat}</span>
            <span class="code-seg gold-seg" title="${sealTxt}">${sku.seal}</span>
            <span class="code-dash">-</span>
            <span class="code-seg cyan-seg" title="Входная резьба D1">${sku.d1Code}</span>
            <span class="code-dash">-</span>
            <span class="code-seg" title="Макс. Ø внутр. оболочки D2">${sku.d2Max}</span>
            <span class="code-dash">-</span>
            <span class="code-seg" title="Макс. Ø наруж. оболочки D3">${sku.d3Max}</span>
            <span class="code-dash">-</span>
            <span class="code-seg cyan-seg" title="Трубная резьба D4">${sku.d4Code}</span>
            <span class="mono" style="margin-left:auto; font-size:0.78rem; color:var(--emerald);">${sku.sku} · ${matTxt} · ${sealTxt}</span>
        `;
    },

    renderSkuTable() {
        const tbody = document.getElementById('sku-tbody');
        const cnt = document.getElementById('sku-count');
        cnt.textContent = `Найдено: ${this.filtered.length} из ${(window.VKVB2T_SKUS || []).length} артикулов`;

        if (this.filtered.length === 0) {
            tbody.innerHTML = `<tr><td colspan="10" style="text-align:center; padding:1.6rem; color:var(--text-muted);">Нет позиций по заданным фильтрам — сбросьте часть условий.</td></tr>`;
            return;
        }

        tbody.innerHTML = this.filtered.map(s => `
            <tr data-sku="${s.sku}">
                <td class="mono gold" style="font-weight:800;">${s.sku}</td>
                <td style="font-weight:600;">${s.name}</td>
                <td class="mono cyan">${s.d1}</td>
                <td class="mono">${s.d2}</td>
                <td class="mono">${s.armor}</td>
                <td class="mono">${s.d3}</td>
                <td class="mono cyan">${s.d4}</td>
                <td class="mono" style="font-size:0.74rem; color:var(--text-muted);">${s.keys}</td>
                <td class="mono" style="font-size:0.74rem; color:var(--text-muted);">${s.lens}</td>
                <td><button class="copy-btn" data-copy="${s.sku}">Копировать</button></td>
            </tr>
        `).join('');

        tbody.querySelectorAll('tr').forEach(tr => {
            tr.addEventListener('click', () => {
                const found = this.filtered.find(x => x.sku === tr.dataset.sku);
                if (found) this.renderFormula(found);
            });
        });

        tbody.querySelectorAll('.copy-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const s = window.VKVB2T_SKUS.find(x => x.sku === btn.dataset.copy);
                if (!s) return;
                const line = `${s.sku} — ${s.printName}`;
                navigator.clipboard && navigator.clipboard.writeText(line).catch(() => {});
                btn.textContent = '✓ Готово';
                btn.classList.add('copied');
                window.showToast && window.showToast(`Скопировано в КП: ${s.sku}`);
                setTimeout(() => { btn.textContent = 'Копировать'; btn.classList.remove('copied'); }, 1500);
            });
        });
    },

    renderKovtv() {
        const tbody = document.getElementById('kovtv-tbody');
        const q = (document.getElementById('kovtv-search').value || '').trim().toLowerCase();
        const skus = window.VKVB2T_SKUS || [];

        const rows = window.VKVB2T_DATA.kovtvMap.map(item => {
            const match = skus.find(s =>
                s.mat === this.kovtvMat &&
                s.seal === this.kovtvSeal &&
                s.d1Code === item.d1Code &&
                s.d2Max === item.d2Max &&
                s.d3Max === item.d3Max &&
                s.d4Code === item.d4Code
            );
            return { item, match };
        }).filter(({ item, match }) => {
            if (!match) return false;
            if (!q) return true;
            return item.kovtv.toLowerCase().includes(q) || match.sku.toLowerCase().includes(q) || match.name.toLowerCase().includes(q);
        });

        tbody.innerHTML = rows.map(({ item, match }) => `
            <tr>
                <td class="mono" style="font-weight:800; color:#fff;">${item.kovtv}</td>
                <td class="mono cyan">${match.d1} → ${match.d4}</td>
                <td class="mono">${match.d2} / ${match.d3}</td>
                <td class="mono">${match.armor}</td>
                <td class="mono gold" style="font-weight:800;">${match.sku}</td>
                <td style="font-weight:600;">${match.name}</td>
                <td><button class="copy-btn" data-kcopy="${match.sku}" data-kovtv="${item.kovtv}">Копировать</button></td>
            </tr>
        `).join('');

        tbody.querySelectorAll('[data-kcopy]').forEach(btn => {
            btn.addEventListener('click', () => {
                const s = skus.find(x => x.sku === btn.dataset.kcopy);
                if (!s) return;
                const txt = `Аналог ${btn.dataset.kovtv}: ${s.sku} — ${s.printName}`;
                navigator.clipboard && navigator.clipboard.writeText(txt).catch(() => {});
                btn.textContent = '✓ Готово';
                btn.classList.add('copied');
                window.showToast && window.showToast(`Аналог ${btn.dataset.kovtv} скопирован (${s.sku})`);
                setTimeout(() => { btn.textContent = 'Копировать'; btn.classList.remove('copied'); }, 1500);
            });
        });
    },

    exportCsv() {
        if (!this.filtered.length) return;
        const header = ['Артикул', 'Наименование для печати', 'Вход D1', 'D2 (мм)', 'Броня B (мм)', 'D3 (мм)', 'Труба D4', 'Ключи S1-S4', 'Длины Lp/Lpm/L'];
        const lines = [header.join(';')];
        this.filtered.forEach(s => {
            lines.push([s.sku, s.printName, s.d1, s.d2, s.armor, s.d3, s.d4, s.keys, s.lens].join(';'));
        });
        const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `VKVB2T_GOFROMATIK_${this.filtered.length}_SKU.csv`;
        a.click();
        URL.revokeObjectURL(a.href);
        window.showToast && window.showToast(`Выгружено ${this.filtered.length} артикулов в CSV`);
    },

    bindEvents() {
        ['flt-mat', 'flt-seal', 'flt-d1', 'flt-d4', 'flt-d3', 'flt-q'].forEach(id => {
            document.getElementById(id).addEventListener('input', () => this.applyFilters());
            document.getElementById(id).addEventListener('change', () => this.applyFilters());
        });

        document.getElementById('btn-reset-flt').addEventListener('click', () => {
            ['flt-mat', 'flt-seal', 'flt-d1', 'flt-d4', 'flt-d3', 'flt-q'].forEach(id => {
                document.getElementById(id).value = '';
            });
            this.applyFilters();
        });

        document.getElementById('btn-export-csv').addEventListener('click', () => this.exportCsv());

        document.querySelectorAll('[data-cfgtab]').forEach(btn => {
            btn.addEventListener('click', () => {
                const tab = btn.dataset.cfgtab;
                document.querySelectorAll('[data-cfgtab]').forEach(b => b.classList.toggle('active', b.dataset.cfgtab === tab));
                document.getElementById('cfg-panel-skus').style.display = tab === 'skus' ? 'flex' : 'none';
                document.getElementById('cfg-panel-kovtv').style.display = tab === 'kovtv' ? 'flex' : 'none';
            });
        });

        document.querySelectorAll('[data-kmat]').forEach(btn => {
            btn.addEventListener('click', () => {
                this.kovtvMat = btn.dataset.kmat;
                document.querySelectorAll('[data-kmat]').forEach(b => b.classList.toggle('active', b.dataset.kmat === this.kovtvMat));
                this.renderKovtv();
            });
        });

        document.querySelectorAll('[data-kseal]').forEach(btn => {
            btn.addEventListener('click', () => {
                this.kovtvSeal = btn.dataset.kseal;
                document.querySelectorAll('[data-kseal]').forEach(b => b.classList.toggle('active', b.dataset.kseal === this.kovtvSeal));
                this.renderKovtv();
            });
        });

        document.getElementById('kovtv-search').addEventListener('input', () => this.renderKovtv());
    }
};

window.ConfiguratorModule = ConfiguratorModule;
