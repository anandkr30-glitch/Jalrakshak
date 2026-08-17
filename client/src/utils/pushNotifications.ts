// JalRakshak Web Push & Emergency Alarm Audio Synthesizer

export class PushNotificationManager {
    /**
     * Register Service Worker sw.js
     */
    public static async registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
        if ('serviceWorker' in navigator) {
            try {
                const reg = await navigator.serviceWorker.register('/sw.js');
                console.log('[PushManager] Service Worker registered successfully:', reg.scope);
                return reg;
            } catch (err) {
                console.error('[PushManager] Service Worker registration failed:', err);
            }
        }
        return null;
    }

    /**
     * Request browser notification permissions
     */
    public static async requestPermission(): Promise<NotificationPermission> {
        if (!('Notification' in window)) {
            console.warn('[PushManager] Notifications not supported in this browser');
            return 'denied';
        }

        if (Notification.permission === 'granted') {
            return 'granted';
        }

        const permission = await Notification.requestPermission();
        return permission;
    }

    /**
     * Synthesize Emergency Siren Alarm Sound using Web Audio API (No external mp3 needed)
     */
    public static playEmergencySirenSound() {
        try {
            const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
            if (!AudioContext) return;
            const ctx = new AudioContext();

            // Create dual-tone oscillator for emergency warning sound
            const osc1 = ctx.createOscillator();
            const osc2 = ctx.createOscillator();
            const gain = ctx.createGain();

            osc1.type = 'sawtooth';
            osc2.type = 'sine';

            // High-low alternating siren frequency
            const now = ctx.currentTime;
            osc1.frequency.setValueAtTime(880, now);
            osc1.frequency.exponentialRampToValueAtTime(440, now + 0.4);
            osc1.frequency.exponentialRampToValueAtTime(880, now + 0.8);
            osc1.frequency.exponentialRampToValueAtTime(440, now + 1.2);

            osc2.frequency.setValueAtTime(600, now);
            osc2.frequency.exponentialRampToValueAtTime(300, now + 0.6);
            osc2.frequency.exponentialRampToValueAtTime(600, now + 1.2);

            gain.gain.setValueAtTime(0.3, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 1.5);

            osc1.connect(gain);
            osc2.connect(gain);
            gain.connect(ctx.destination);

            osc1.start(now);
            osc2.start(now);
            osc1.stop(now + 1.5);
            osc2.stop(now + 1.5);
        } catch (err) {
            console.warn('[PushManager] Could not play Web Audio siren sound:', err);
        }
    }

    /**
     * Dispatch an instant Web Push / Browser Notification to mobile or desktop
     */
    public static async dispatchInstantNotification(params: {
        title: string;
        body: string;
        regionName?: string;
        riskCategory?: string;
        playSound?: boolean;
    }) {
        const { title, body, playSound = true } = params;

        if (playSound) {
            this.playEmergencySirenSound();
        }

        const permission = await this.requestPermission();
        if (permission !== 'granted') {
            console.warn('[PushManager] Notification permission not granted');
            return false;
        }

        const reg = await this.registerServiceWorker();

        if (reg) {
            reg.showNotification(title, {
                body,
                icon: '/favicon.svg',
                badge: '/favicon.svg',
                vibrate: [300, 100, 300, 100, 500],
                tag: `jalrakshak-${Date.now()}`,
                data: { url: '/' }
            } as any);
        } else {
            // Fallback for browsers without Service Worker
            new Notification(title, {
                body,
                icon: '/favicon.svg'
            });
        }

        return true;
    }
}
