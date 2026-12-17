// ============================================================================
// CORE CONTROLLER: Навигация 6 сцен, Client Mode, 3D-параллакс, Deep-Links
// ============================================================================

const App = {
    allScenes: ['hero', 'physics', 'anatomy', 'battle', 'configurator', 'simulator'],
    currentScene: 'hero',
    clientMode: false,

    getVisibleScenes() {
        return this.clientMode
            ? ['hero', 'physics', 'anatomy', 'configurator', 'simulator']
            : this.allScenes;
    },

    init() {
        window.showToast = (msg) => {
            const t = document.getElementById('toast');
            if (!t) return;
            t.textContent = msg;
            t.classList.add('show');
            clearTimeout(this._toastTimer);
            this._toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
        };

        window.PhysicsModule && window.PhysicsModule.init();
        window.AnatomyModule && window.AnatomyModule.init();
        window.BattleModule && window.BattleModule.init();
        window.ConfiguratorModule && window.ConfiguratorModule.init();
        window.SimulatorModule && window.SimulatorModule.init();

        this.bindNavigation();
        this.bindHeroShowcase();
        this.bindTopControls();
        this.bindGlassSpotlight();
        const params = new URLSearchParams(window.location.search);
        if (params.get('embed') === '1') {
            document.body.classList.add('embed-mode');
        }
        if (params.get('mode') === 'client') {
            this.setClientMode(true);
        }



        // Поддержка прямых закладок, например index.html#configurator
        const hash = (window.location.hash || '').replace('#', '');
        if (this.allScenes.includes(hash)) {
            this.goTo(hash, false);
        } else {
            this.goTo('hero', false);
        }
    },

    goTo(sceneId, updateHash = true) {
        if (this.clientMode && sceneId === 'battle') sceneId = 'configurator';
        if (!this.allScenes.includes(sceneId)) return;

        this.currentScene = sceneId;
        if (updateHash) { try { history.replaceState(null, '', `#${sceneId}`); } catch (e) {} }

        document.querySelectorAll('.scene').forEach(s => s.classList.toggle('active', s.id === `scene-${sceneId}`));
        document.querySelectorAll('.stage-btn').forEach(btn => {
            const isAct = btn.dataset.scene === sceneId;
            btn.classList.toggle('active', isAct);
            if (isAct) btn.classList.add('visited');
        });

        const list = this.getVisibleScenes();
        const idx = list.indexOf(sceneId);
        document.getElementById('btn-prev').disabled = idx <= 0;
        document.getElementById('btn-next').textContent = idx < list.length - 1 ? 'Далее →' : 'В начало ↻';

        if (sceneId === 'anatomy' && window.AnatomyModule && (window.AnatomyModule.labMode === 'photo' || window.AnatomyModule.labMode === 'exp3d')) {
            requestAnimationFrame(() => window.AnatomyModule.renderActiveHotspots());
        }

        window.AudioEngine && window.AudioEngine.play(`scene_${sceneId}`, true);
    },

    setClientMode(isClient) {
        this.clientMode = isClient;
        document.body.classList.toggle('client-mode', isClient);
        document.querySelectorAll('.mode-pill').forEach(p => {
            p.classList.toggle('active', (p.dataset.mode === 'client') === isClient);
        });
        document.getElementById('stage6-label').textContent = isClient ? 'Отрасли и 3D' : 'Кейсы продаж';

        if (isClient && this.currentScene === 'battle') {
            this.goTo('configurator');
        }
        window.showToast(isClient ? 'Режим презентации клиенту (внутренние скрипты скрыты)' : 'Режим обучения менеджера ВКЛ');
    },

    bindNavigation() {
        document.querySelectorAll('.stage-btn').forEach(btn => {
            btn.addEventListener('click', () => this.goTo(btn.dataset.scene));
        });
        document.querySelectorAll('[data-goto]').forEach(btn => {
            btn.addEventListener('click', () => this.goTo(btn.dataset.goto));
        });

        document.getElementById('btn-prev').addEventListener('click', () => {
            const list = this.getVisibleScenes();
            const idx = list.indexOf(this.currentScene);
            if (idx > 0) this.goTo(list[idx - 1]);
        });
        document.getElementById('btn-next').addEventListener('click', () => {
            const list = this.getVisibleScenes();
            const idx = list.indexOf(this.currentScene);
            this.goTo(list[(idx + 1) % list.length]);
        });

        document.addEventListener('keydown', (e) => {
            if (['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;
            if (e.key === 'ArrowRight') document.getElementById('btn-next').click();
            if (e.key === 'ArrowLeft') document.getElementById('btn-prev').click();
        });
    },

    bindHeroShowcase() {
        const img = document.getElementById('hero-img');
        const box = document.getElementById('hero-showcase');
        const views = (window.VKVB2T_DATA && window.VKVB2T_DATA.assets && window.VKVB2T_DATA.assets.hero) || {
            '3d':     { src: 'img/hero_3d_ex.webp',   transparent: true },
            'photo1': { src: 'img/hero_photo_1.webp', transparent: true },
            'photo2': { src: 'img/hero_photo_2.webp', transparent: true }
        };

        const applyHeroView = (key, instant = false) => {
            const v = views[key];
            if (!v || !img) return;
            const setSrc = () => {
                img.src = v.src;
                img.classList.toggle('blend-black', !v.transparent);
                img.classList.toggle('is-transparent', !!v.transparent);
                img.style.opacity = '1';
            };
            if (instant) { setSrc(); return; }
            img.style.opacity = '0';
            setTimeout(setSrc, 140);
        };

        // Инициализация первого ракурса напрямую из пульта ассетов
        applyHeroView('3d', true);

        document.querySelectorAll('[data-hero]').forEach(btn => {
            const v = views[btn.dataset.hero];
            if (v && v.label) btn.textContent = v.label;
            btn.addEventListener('click', () => {
                document.querySelectorAll('[data-hero]').forEach(b => b.classList.toggle('active', b === btn));
                applyHeroView(btn.dataset.hero, false);
            });
        });

        // Мягкий 3D-параллакс от курсора
        if (box && img) {
            box.addEventListener('mousemove', (e) => {
                const r = box.getBoundingClientRect();
                const dx = ((e.clientX - r.left) / r.width - 0.5) * 14;
                const dy = ((e.clientY - r.top) / r.height - 0.5) * 10;
                img.style.transform = `translate3d(${-dx}px, ${-dy}px, 0) scale(1.02)`;
            });
            box.addEventListener('mouseleave', () => {
                img.style.transform = 'translate3d(0, 0, 0) scale(1)';
            });
        }
    },


    bindGlassSpotlight() {
        let rafId = null;
        document.addEventListener('pointermove', (e) => {
            if (rafId) return;
            rafId = requestAnimationFrame(() => {
                rafId = null;
                const el = e.target && e.target.closest && e.target.closest('.glass');
                if (!el) return;
                const r = el.getBoundingClientRect();
                el.style.setProperty('--mx', `${e.clientX - r.left}px`);
                el.style.setProperty('--my', `${e.clientY - r.top}px`);
            });
        }, { passive: true });
    },

    bindTopControls() {
        document.querySelectorAll('.mode-pill').forEach(pill => {
            pill.addEventListener('click', () => this.setClientMode(pill.dataset.mode === 'client'));
        });

        document.getElementById('btn-audio').addEventListener('click', () => {
            window.AudioEngine && window.AudioEngine.toggle();
        });

        document.getElementById('btn-fs').addEventListener('click', () => {
            if (!document.fullscreenElement) {
                document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
            } else {
                document.exitFullscreen && document.exitFullscreen();
            }
        });
    }
};

window.App = App;
document.addEventListener('DOMContentLoaded', () => App.init());
