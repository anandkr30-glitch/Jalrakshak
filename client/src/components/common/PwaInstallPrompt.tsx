import React, { useState, useEffect } from 'react';
import { Download, X, Smartphone, ShieldCheck } from 'lucide-react';

export const PwaInstallPrompt: React.FC = () => {
    const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        const handler = (e: any) => {
            e.preventDefault();
            setDeferredPrompt(e);
            setIsVisible(true);
        };

        window.addEventListener('beforeinstallprompt', handler);

        return () => {
            window.removeEventListener('beforeinstallprompt', handler);
        };
    }, []);

    const handleInstall = async () => {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === 'accepted') {
            console.log('[PWA] User accepted installation');
        }
        setDeferredPrompt(null);
        setIsVisible(false);
    };

    if (!isVisible) return null;

    return (
        <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 z-50 bg-slate-900 text-white p-4 rounded-2xl shadow-2xl border border-brand-cyan/40 flex items-center justify-between space-x-4 max-w-md animate-in slide-in-from-bottom duration-300">
            <div className="flex items-center space-x-3">
                <div className="p-2.5 bg-brand-cyan text-brand-navy rounded-xl">
                    <Smartphone className="w-6 h-6" />
                </div>
                <div>
                    <h4 className="text-sm font-bold flex items-center space-x-1">
                        <span>Install JalRakshak Mobile App</span>
                        <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    </h4>
                    <p className="text-xs text-slate-300">Add to homescreen for offline alerts & instant sirens</p>
                </div>
            </div>

            <div className="flex items-center space-x-2 shrink-0">
                <button
                    type="button"
                    onClick={handleInstall}
                    className="px-3.5 py-2 bg-brand-cyan text-brand-navy hover:bg-sky-400 font-bold text-xs rounded-xl shadow transition-colors flex items-center space-x-1"
                >
                    <Download className="w-3.5 h-3.5" />
                    <span>Install</span>
                </button>

                <button
                    type="button"
                    onClick={() => setIsVisible(false)}
                    className="p-2 text-slate-400 hover:text-white transition-colors"
                >
                    <X className="w-4 h-4" />
                </button>
            </div>
        </div>
    );
};
