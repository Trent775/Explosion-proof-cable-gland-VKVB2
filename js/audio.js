// ============================================================================
// AUDIO ENGINE (Опциональный голосовой гид)
// По умолчанию ВЫКЛ (уважает темп чтения и СДВГ-восприятие).
// Включается одной кнопкой в шапке. Если MP3-файлы ещё не записаны в audio/,
// движок работает бесшумно и без ошибок.
// ============================================================================

const AudioEngine = {
    enabled: false,
    currentAudio: null,
    playedOnce: new Set(),

    toggle() {
        this.enabled = !this.enabled;
        const btn = document.getElementById('btn-audio');
        if (btn) {
            btn.classList.toggle('audio-on', this.enabled);
            btn.textContent = this.enabled ? '🔊 Аудио ВКЛ' : '🔇 Аудио';
        }
        if (!this.enabled) {
            this.stop();
        } else {
            window.showToast && window.showToast('Голосовой гид включён (файлы из папки audio/)');
        }
    },

    play(trackId, onlyOnce = true) {
        if (!this.enabled) return;
        if (onlyOnce && this.playedOnce.has(trackId)) return;
        this.stop();
        try {
            const audio = new Audio(`audio/${trackId}.mp3`);
            this.currentAudio = audio;
            this.playedOnce.add(trackId);
            audio.onended = () => {
                if (this.currentAudio === audio) this.currentAudio = null;
            };
            audio.play().catch(() => {
                // Файл ещё не записан в audio/ — тихо игнорируем
                if (this.currentAudio === audio) this.currentAudio = null;
            });
        } catch (e) {
            this.currentAudio = null;
        }
    },

    stop() {
        if (this.currentAudio) {
            this.currentAudio.pause();
            this.currentAudio.currentTime = 0;
            this.currentAudio.onended = null;
            this.currentAudio = null;
        }
    }
};

window.AudioEngine = AudioEngine;
