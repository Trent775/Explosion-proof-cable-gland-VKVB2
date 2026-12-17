// ============================================================================
// СЦЕНА 5: КОНФИГУРАТОР 216 АРТИКУЛОВ ВКВБ2Т + ПРЯМАЯ ЗАМЕНА ГОРЭЛТЕХ КОВТВ (v2.4)
// Полная фасетная (каскадная) фильтрация без тупиков:
//   - Материал (Л / Н), Уплотнитель (С / Р), Вход D1 (M / K), Труба D4 (M / G)
//   - Внутр. Ø D2, Толщина брони B, Наруж. Ø D3 с динамическими коридорами
//   - Нормализация кириллицы/латиницы, сравнение диапазонов КОВТВ, КП и CSV
// ============================================================================

const ConfiguratorModule = {
    filtered: [],
    selectedSku: null,
    kovtvMat: 'Л',
    kovtvSeal: 'Р',
    facets: null,
    ranges: { d2: null, arm: null, d3: null },

    init() {
        this.hydrateNumericBounds();
        this.buildFacetCatalog();
        this.bindEvents();
        this.applyFilters();
        this.renderKovtv();
    },

    // Один раз предвычисляем числовые границы толщины брони (armorMin / armorMax),
    // чтобы не парсить строки на каждый ввод символа
    hydrateNumericBounds() {
        (window.VKVB2T_SKUS || []).forEach(s => {
            if (typeof s.armorMin !== 'number' || typeof s.armorMax !== 'number') {
                const parts = String(s.armor || '').replace(/,/g, '.').split('-').map(parseFloat);
                s.armorMin = !isNaN(parts[0]) ? parts[0] : 0;
                s.armorMax = !isNaN(parts[1]) ? parts[1] : s.armorMin;
            }
        });
    },

    // Нормализация поиска: убираем конфликт кириллицы/латиницы (М/M, К/K, х/x) и точки/запятой
    normalizeText(str) {
        return String(str || '')
            .trim()
            .toLowerCase()
            .replace(/м/g, 'm')
            .replace(/к/g, 'k')
            .replace(/х/g, 'x')
            .replace(/,/g, '.');
    },

    formatNum(val) {
        return String(val).replace('.', ',');
    },

    buildFacetCatalog() {
        const skus = window.VKVB2T_SKUS || [];
        const uniqueBy = (typeField, valField, targetType) => {
            const seen = new Set();
            const out = [];
            skus.forEach(s => {
                if (s[typeField] === targetType && !seen.has(s[valField])) {
                    seen.add(s[valField]);
                    out.push(s[valField]);
                }
            });
            return out;
        };

        this.facets = {
            mat: [
                { value: 'Л', label: 'Л — Латунь никел. (ЛС 59-1)' },
                { value: 'Н', label: 'Н — Нержавейка (08Х18Н10)' }
            ],
            seal: [
                { value: 'С', label: 'С — Силикон (−60…+130 °C)' },
                { value: 'Р', label: 'Р — Резина МБС (−40…+100 °C)' }
            ],
            d1Groups: [
                { label: 'Метрическая (M)',      values: uniqueBy('d1Type', 'd1', 'M') },
                { label: 'Коническая (K / NPT)', values: uniqueBy('d1Type', 'd1', 'K') }
            ],
            d4Groups: [
                { label: 'Метрическая труба (M)',       values: uniqueBy('d4Type', 'd4', 'M') },
                { label: 'Трубная цилиндрическая (G)',  values: uniqueBy('d4Type', 'd4', 'G') }
            ]
        };
    },

    parseOptionalNum(id) {
        const el = document.getElementById(id);
        if (!el || el.value === '') return NaN;
        return parseFloat(el.value);
    },

    getFilterState() {
        return {
            mat:  document.getElementById('flt-mat').value,
            seal: document.getElementById('flt-seal').value,
            d1:   document.getElementById('flt-d1').value,
            d4:   document.getElementById('flt-d4').value,
            d2:   this.parseOptionalNum('flt-d2'),
            arm:  this.parseOptionalNum('flt-arm'),
            d3:   this.parseOptionalNum('flt-d3'),
            q:    this.normalizeText(document.getElementById('flt-q').value)
        };
    },

    filterSkus(state, excludeKey = null) {
        return (window.VKVB2T_SKUS || []).filter(s => {
            if (excludeKey !== 'mat'  && state.mat  && s.mat  !== state.mat)  return false;
            if (excludeKey !== 'seal' && state.seal && s.seal !== state.seal) return false;
            if (excludeKey !== 'd1'   && state.d1   && s.d1   !== state.d1)   return false;
            if (excludeKey !== 'd4'   && state.d4   && s.d4   !== state.d4)   return false;
            if (excludeKey !== 'd2'   && !isNaN(state.d2)  && (state.d2  < s.d2Min    || state.d2  > s.d2Max))    return false;
            if (excludeKey !== 'arm'  && !isNaN(state.arm) && (state.arm < s.armorMin || state.arm > s.armorMax)) return false;
            if (excludeKey !== 'd3'   && !isNaN(state.d3)  && (state.d3  < s.d3Min    || state.d3  > s.d3Max))    return false;
            if (excludeKey !== 'q'    && state.q) {
                const hay = this.normalizeText(`${s.sku} ${s.name} ${s.d1} ${s.d4}`);
                if (!hay.includes(state.q)) return false;
            }
            return true;
        });
    },

    createOption(value, text) {
        const opt = document.createElement('option');
        opt.value = value;
        opt.textContent = text;
        opt.style.background = '#0B162C';
        opt.style.color = '#FFFFFF';
        return opt;
    },

    rebuildFlatSelect(selectId, allLabel, optionsDef, counts, currentValue) {
        const sel = document.getElementById(selectId);
        if (!sel) return;
        sel.innerHTML = '';
        sel.appendChild(this.createOption('', allLabel));

        optionsDef.forEach(item => {
            const cnt = counts[item.value] || 0;
            if (cnt > 0 || currentValue === item.value) {
                sel.appendChild(this.createOption(item.value, `${item.label} (${cnt})`));
            }
        });
        sel.value = currentValue;
    },

    rebuildGroupedSelect(selectId, baseAllLabel, groupsDef, counts, currentValue) {
        const sel = document.getElementById(selectId);
        if (!sel) return;
        sel.innerHTML = '';

        const totalPossible = groupsDef.reduce((sum, g) => sum + g.values.length, 0);
        const availCount = Object.keys(counts).filter(k => counts[k] > 0).length;
        const allText = availCount < totalPossible && availCount > 0
            ? `${baseAllLabel} (${availCount} вар.)`
            : baseAllLabel;
        sel.appendChild(this.createOption('', allText));

        let currentIncluded = !currentValue;

        groupsDef.forEach(group => {
            const visibleVals = group.values.filter(v => (counts[v] || 0) > 0 || currentValue === v);
            if (!visibleVals.length) return;

            const grp = document.createElement('optgroup');
            grp.label = group.label;
            grp.style.background = '#071022';
            grp.style.color = '#93AACB';

            visibleVals.forEach(v => {
                const cnt = counts[v] || 0;
                grp.appendChild(this.createOption(v, `${v} (${cnt})`));
                if (v === currentValue) currentIncluded = true;
            });
            sel.appendChild(grp);
        });

        if (!currentIncluded && currentValue) {
            sel.appendChild(this.createOption(currentValue, `${currentValue} (0)`));
        }
        sel.value = currentValue;
    },

    updateNumericCorridor(inputId, rangeKey, pool, minField, maxField, fallbackMin, fallbackMax) {
        const el = document.getElementById(inputId);
        if (!el) return;
        if (pool.length > 0) {
            const minV = Math.min(...pool.map(s => s[minField]));
            const maxV = Math.max(...pool.map(s => s[maxField]));
            this.ranges[rangeKey] = { min: minV, max: maxV };
            el.min = String(minV);
            el.max = String(maxV);
            el.placeholder = `${this.formatNum(minV)}–${this.formatNum(maxV)} мм`;
        } else {
            this.ranges[rangeKey] = null;
            el.min = String(fallbackMin);
            el.max = String(fallbackMax);
            el.placeholder = `${this.formatNum(fallbackMin)}–${this.formatNum(fallbackMax)} мм`;
        }
    },

    updateFacets(state) {
        const countField = (pool, field) => {
            const map = {};
            pool.forEach(s => { map[s[field]] = (map[s[field]] || 0) + 1; });
            return map;
        };

        this.rebuildFlatSelect(
            'flt-mat', 'Все (Л и Н)',
            this.facets.mat,
            countField(this.filterSkus(state, 'mat'), 'mat'),
            state.mat
        );
        this.rebuildFlatSelect(
            'flt-seal', 'Все (Р и С)',
            this.facets.seal,
            countField(this.filterSkus(state, 'seal'), 'seal'),
            state.seal
        );
        this.rebuildGroupedSelect(
            'flt-d1', 'Любая D1',
            this.facets.d1Groups,
            countField(this.filterSkus(state, 'd1'), 'd1'),
            state.d1
        );
        this.rebuildGroupedSelect(
            'flt-d4', 'Любая D4',
            this.facets.d4Groups,
            countField(this.filterSkus(state, 'd4'), 'd4'),
            state.d4
        );

        // Динамические коридоры для всех 3 числовых параметров кабеля и брони
        this.updateNumericCorridor('flt-d2',  'd2',  this.filterSkus(state, 'd2'),  'd2Min',    'd2Max',    3, 51);
        this.updateNumericCorridor('flt-arm', 'arm', this.filterSkus(state, 'arm'), 'armorMin', 'armorMax', 0, 2.5);
        this.updateNumericCorridor('flt-d3',  'd3',  this.filterSkus(state, 'd3'),  'd3Min',    'd3Max',    7, 57);
    },

    applyFilters() {
        const state = this.getFilterState();
        this.updateFacets(state);
        this.filtered = this.filterSkus(state, null);

        if (!this.filtered.some(s => s.sku === this.selectedSku)) {
            this.selectedSku = this.filtered[0] ? this.filtered[0].sku : null;
        }

        this.renderSkuTable(state);
        const activeSku = this.filtered.find(s => s.sku === this.selectedSku)
            || this.filtered[0]
            || (window.VKVB2T_SKUS && window.VKVB2T_SKUS[0]);
        this.renderFormula(activeSku);
    },

    resetFilters() {
        ['flt-mat', 'flt-seal', 'flt-d1', 'flt-d4', 'flt-d2', 'flt-arm', 'flt-d3', 'flt-q'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = '';
        });
        this.applyFilters();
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

    buildEmptyHint(state) {
        if (!state) return 'Нет позиций по заданным фильтрам — сбросьте часть условий.';
        const checks = [
            { val: state.d2,  rng: this.ranges.d2,  name: 'внутренний Ø кабеля D2' },
            { val: state.arm, rng: this.ranges.arm, name: 'толщина брони B' },
            { val: state.d3,  rng: this.ranges.d3,  name: 'наружный Ø кабеля D3' }
        ];
        const missed = checks.find(c => !isNaN(c.val) && c.rng && (c.val < c.rng.min || c.val > c.rng.max));
        if (missed) {
            return `Для выбранных параметров доступен ${missed.name}: ${this.formatNum(missed.rng.min)}–${this.formatNum(missed.rng.max)} мм (введено ${this.formatNum(missed.val)} мм).`;
        }
        return 'Нет позиций по заданным фильтрам — сбросьте часть условий.';
    },

    renderSkuTable(state) {
        const tbody = document.getElementById('sku-tbody');
        const cnt = document.getElementById('sku-count');
        cnt.textContent = `Найдено: ${this.filtered.length} из ${(window.VKVB2T_SKUS || []).length} артикулов`;

        if (this.filtered.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="10" style="text-align:center; padding:1.6rem; color:var(--text-muted);">
                        <div>${this.buildEmptyHint(state)}</div>
                        <button type="button" class="mini-btn" id="btn-inline-reset" style="margin-top:0.65rem;">Сбросить фильтры</button>
                    </td>
                </tr>
            `;
            const inlineBtn = document.getElementById('btn-inline-reset');
            if (inlineBtn) inlineBtn.addEventListener('click', () => this.resetFilters());
            return;
        }

        tbody.innerHTML = this.filtered.map(s => `
            <tr data-sku="${s.sku}" class="${s.sku === this.selectedSku ? 'selected' : ''}">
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
                if (!found) return;
                this.selectedSku = found.sku;
                tbody.querySelectorAll('tr').forEach(r => r.classList.toggle('selected', r === tr));
                this.renderFormula(found);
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
        const q = this.normalizeText(document.getElementById('kovtv-search').value || '');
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
            const hay = this.normalizeText(`${item.kovtv} ${match.sku} ${match.name}`);
            return hay.includes(q);
        });

        tbody.innerHTML = rows.map(({ item, match }) => `
            <tr>
                <td class="mono" style="font-weight:800; color:#fff;">
                    <div>${item.kovtv}</div>
                    <div style="font-weight:500; font-size:0.71rem; color:var(--text-muted); margin-top:0.15rem;">кабель КОВТВ: ${item.kovtvCable || 'по каталогу'}</div>
                </td>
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
        ['flt-mat', 'flt-seal', 'flt-d1', 'flt-d4'].forEach(id => {
            document.getElementById(id).addEventListener('change', () => this.applyFilters());
        });
        ['flt-d2', 'flt-arm', 'flt-d3', 'flt-q'].forEach(id => {
            document.getElementById(id).addEventListener('input', () => this.applyFilters());
        });

        document.getElementById('btn-reset-flt').addEventListener('click', () => this.resetFilters());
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
