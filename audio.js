class AudioManager {
    constructor() {
        this.sounds = {};
        this.bgm = null;
        this.enabled = true;
        this.volume = 0.5;
        this.bgmVolume = 0.3;
        
        this.initSounds();
    }

    initSounds() {
        const audioContext = window.AudioContext || window.webkitAudioContext;
        if (audioContext) {
            this.audioContext = new audioContext();
        }
    }

    playTone(frequency, duration, type = 'sine', volume = 0.3) {
        if (!this.enabled || !this.audioContext) return;

        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        oscillator.frequency.value = frequency;
        oscillator.type = type;

        gainNode.gain.setValueAtTime(volume, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);

        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + duration);
    }

    playCorrect() {
        if (!this.enabled) return;
        this.playTone(523.25, 0.1, 'sine', 0.3);
        setTimeout(() => this.playTone(659.25, 0.15, 'sine', 0.3), 100);
        setTimeout(() => this.playTone(783.99, 0.2, 'sine', 0.3), 250);
    }

    playWrong() {
        if (!this.enabled) return;
        this.playTone(200, 0.3, 'sawtooth', 0.3);
        setTimeout(() => this.playTone(150, 0.3, 'sawtooth', 0.3), 150);
    }

    playClick() {
        if (!this.enabled) return;
        this.playTone(800, 0.05, 'sine', 0.2);
    }

    playHover() {
        if (!this.enabled) return;
        this.playTone(400, 0.03, 'sine', 0.1);
    }

    playLevelUp() {
        if (!this.enabled) return;
        this.playTone(523.25, 0.1, 'sine', 0.3);
        setTimeout(() => this.playTone(659.25, 0.1, 'sine', 0.3), 100);
        setTimeout(() => this.playTone(783.99, 0.1, 'sine', 0.3), 200);
        setTimeout(() => this.playTone(1046.50, 0.3, 'sine', 0.3), 300);
    }

    playGameOver() {
        if (!this.enabled) return;
        this.playTone(392.00, 0.3, 'sine', 0.3);
        setTimeout(() => this.playTone(349.23, 0.3, 'sine', 0.3), 300);
        setTimeout(() => this.playTone(329.63, 0.3, 'sine', 0.3), 600);
        setTimeout(() => this.playTone(293.66, 0.6, 'sine', 0.3), 900);
    }

    playCountdown() {
        if (!this.enabled) return;
        this.playTone(440, 0.1, 'sine', 0.2);
    }

    toggle() {
        this.enabled = !this.enabled;
        return this.enabled;
    }

    setVolume(vol) {
        this.volume = Math.max(0, Math.min(1, vol));
    }
}

window.AudioManager = AudioManager;
