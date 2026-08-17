import React from 'react';
import { JalRakshakLogo } from '../branding/JalRakshakLogo';
import { Droplet, Heart, Globe, Users, ChevronDown } from 'lucide-react';

interface HeroBannerProps {
    onOpenAlertSignup: () => void;
    onScrollToMap: () => void;
    onScrollToResources: () => void;
}

export const HeroBanner: React.FC<HeroBannerProps> = ({
    onOpenAlertSignup,
    onScrollToMap,
    onScrollToResources
}) => {
    return (
        <div className="relative w-full overflow-hidden bg-gradient-to-b from-sky-50/70 via-blue-50/40 to-slate-50 dark:from-slate-900 dark:via-slate-900/90 dark:to-slate-950 border-b border-sky-100/60 dark:border-slate-800 pt-10 pb-16 px-4 transition-colors">
            {/* Soft Watercolor Illustration Background Elements */}
            <div className="absolute inset-0 opacity-15 dark:opacity-10 pointer-events-none">
                <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 1200 400" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M0 240 Q300 120 600 200 T1200 180 V400 H0 Z" fill="#00A8E8" opacity="0.3" />
                    <path d="M0 320 C400 280 800 380 1200 300 V400 H0 Z" fill="#003459" opacity="0.2" />
                    <path d="M700 220 H720 V180 H740 V220 H770 V160 H790 V220 H820 V190 H840 V220 H880" stroke="#0B2545" strokeWidth="2" opacity="0.4" strokeLinecap="round" />
                    <path d="M920 80 Q930 70 940 80 Q950 70 960 80" stroke="#0B2545" strokeWidth="1.5" opacity="0.5" fill="none" />
                    <path d="M950 60 Q958 52 966 60 Q974 52 982 60" stroke="#0B2545" strokeWidth="1.5" opacity="0.5" fill="none" />
                </svg>
            </div>

            <div className="max-w-6xl mx-auto flex flex-col items-center text-center relative z-10">
                {/* Official Governance Badge */}
                <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-blue-100/80 dark:bg-blue-950/80 border border-blue-200 dark:border-blue-800 text-brand-navy dark:text-cyan-300 text-xs font-semibold tracking-wide mb-6">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span>Real-Time Regional Hydrometric Warning Network</span>
                </div>

                {/* Main Logo Lockup Centered */}
                <div className="transform hover:scale-105 transition-transform duration-300 filter drop-shadow-md">
                    <JalRakshakLogo width={460} height={165} variant="auto" />
                </div>

                <p className="mt-4 max-w-2xl text-slate-700 dark:text-slate-300 text-base md:text-lg font-medium leading-relaxed">
                    Protecting lives and communities through automated, multi-variable flood risk intelligence, 
                    continuous river gauge tracking, and direct localized SMS emergency alerts.
                </p>

                {/* Four Value Pillars Row */}
                <div className="mt-10 grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-8 w-full max-w-4xl">
                    <button
                        onClick={onScrollToMap}
                        className="flex flex-col items-center justify-center p-4 rounded-2xl bg-white/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md hover:border-brand-cyan/50 dark:hover:border-brand-cyan/50 transition-all group"
                    >
                        <div className="w-12 h-12 rounded-full bg-blue-50 dark:bg-blue-950/50 text-brand-cyan flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                            <Droplet className="w-6 h-6 fill-current text-brand-cyan" />
                        </div>
                        <span className="text-xs md:text-sm font-bold text-brand-navy dark:text-white tracking-wide uppercase">Save Water</span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">Gauge & Basin Monitoring</span>
                    </button>

                    <button
                        onClick={onOpenAlertSignup}
                        className="flex flex-col items-center justify-center p-4 rounded-2xl bg-white/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md hover:border-emerald-500/50 dark:hover:border-emerald-500/50 transition-all group"
                    >
                        <div className="w-12 h-12 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                            <Heart className="w-6 h-6 fill-current text-emerald-600 dark:text-emerald-400" />
                        </div>
                        <span className="text-xs md:text-sm font-bold text-brand-navy dark:text-white tracking-wide uppercase">Save Life</span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">Instant SMS Warnings</span>
                    </button>

                    <button
                        onClick={onScrollToResources}
                        className="flex flex-col items-center justify-center p-4 rounded-2xl bg-white/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md hover:border-brand-leafGreen/50 dark:hover:border-brand-leafGreen/50 transition-all group"
                    >
                        <div className="w-12 h-12 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-brand-leafGreen dark:text-emerald-400 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                            <Globe className="w-6 h-6 text-brand-leafGreen dark:text-emerald-400" />
                        </div>
                        <span className="text-xs md:text-sm font-bold text-brand-navy dark:text-white tracking-wide uppercase">Save Earth</span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">Disaster Mitigation</span>
                    </button>

                    <button
                        onClick={onScrollToMap}
                        className="flex flex-col items-center justify-center p-4 rounded-2xl bg-white/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md hover:border-brand-darkBlue/50 dark:hover:border-cyan-500/50 transition-all group"
                    >
                        <div className="w-12 h-12 rounded-full bg-blue-50 dark:bg-blue-950/50 text-brand-darkBlue dark:text-cyan-400 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                            <Users className="w-6 h-6 text-brand-darkBlue dark:text-cyan-400" />
                        </div>
                        <span className="text-xs md:text-sm font-bold text-brand-navy dark:text-white tracking-wide uppercase">Together We Protect</span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">Citizens & Officials</span>
                    </button>
                </div>

                <div className="mt-8 text-slate-400">
                    <ChevronDown className="w-6 h-6 animate-bounce mx-auto" />
                </div>
            </div>
        </div>
    );
};
