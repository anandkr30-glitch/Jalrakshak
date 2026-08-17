import React, { useState, useEffect } from 'react';
import { JalRakshakLogo } from '../branding/JalRakshakLogo';
import { ArrowRight, ShieldCheck } from 'lucide-react';

interface SplashScreenProps {
    onFinish: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish }) => {
    const [canSkip, setCanSkip] = useState(false);
    const [isFadingOut, setIsFadingOut] = useState(false);

    useEffect(() => {
        const skipTimer = setTimeout(() => {
            setCanSkip(true);
        }, 1500);

        const completeTimer = setTimeout(() => {
            triggerFinish();
        }, 5200);

        return () => {
            clearTimeout(skipTimer);
            clearTimeout(completeTimer);
        };
    }, []);

    const triggerFinish = () => {
        if (isFadingOut) return;
        setIsFadingOut(true);
        sessionStorage.setItem('jalrakshak_splash_seen', 'true');
        setTimeout(() => {
            onFinish();
        }, 600);
    };

    return (
        <div
            className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#030914] text-white transition-opacity duration-600 ease-out ${
                isFadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
            }`}
        >
            {/* Ambient Background Glow */}
            <div className="absolute w-96 h-96 rounded-full bg-brand-cyan/20 blur-3xl pointer-events-none" />
            <div className="absolute w-72 h-72 rounded-full bg-blue-600/20 blur-2xl pointer-events-none" />

            {/* Main Centered Sequenced SVG Logo Animation */}
            <div className="relative z-10 flex flex-col items-center px-4">
                <JalRakshakLogo width={450} height={170} animated={true} variant="dark-bg" />

                {/* Subtitle tag line appearing cleanly at end of draw */}
                <div className="mt-8 flex items-center space-x-2 text-cyan-300 font-bold text-sm tracking-widest uppercase animate-fade-in drop-shadow-md">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    <span>National Flood Early-Warning Platform</span>
                </div>
            </div>

            {/* Skip Control */}
            {canSkip && (
                <button
                    onClick={triggerFinish}
                    className="absolute bottom-8 right-8 z-20 flex items-center space-x-2 px-4 py-2 text-sm font-medium text-slate-300 hover:text-white bg-slate-900/90 hover:bg-slate-800 border border-slate-700 rounded-full transition-all duration-200 backdrop-blur-sm shadow-xl group"
                >
                    <span>Skip Intro</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </button>
            )}
        </div>
    );
};
