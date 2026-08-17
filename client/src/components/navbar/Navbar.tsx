import React from 'react';
import { IconLogo } from '../branding/IconLogo';
import { PhoneCall, Bell, LogOut, Lock, MapPin, Sun, Moon, BookOpen } from 'lucide-react';

interface NavbarProps {
    currentUser: any;
    onOpenLogin: () => void;
    onOpenRegister: () => void;
    onOpenAlertSignup: () => void;
    onOpenGuide: () => void;
    onOpenSos: () => void;
    onOpenEmergencyKit: () => void;
    onLogout: () => void;
    currentView: 'public' | 'citizen' | 'admin';
    onSelectView: (view: 'public' | 'citizen' | 'admin') => void;
    theme: 'light' | 'dark';
    onToggleTheme: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
    currentUser,
    onOpenLogin,
    onOpenRegister,
    onOpenAlertSignup,
    onOpenGuide,
    onOpenSos,
    onOpenEmergencyKit,
    onLogout,
    currentView,
    onSelectView,
    theme,
    onToggleTheme
}) => {
    return (
        <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md text-slate-900 dark:text-white shadow-sm dark:shadow-slate-900/50 border-b border-slate-200 dark:border-slate-800 transition-colors duration-300">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
                
                {/* Brand Logo & Name */}
                <div
                    onClick={() => onSelectView('public')}
                    className="flex items-center space-x-3 cursor-pointer group"
                >
                    <IconLogo size={34} />
                    <div className="flex flex-col text-left">
                        <span className="text-xl font-bold tracking-tight text-brand-navy dark:text-white group-hover:text-brand-cyan transition-colors">
                            Jal<span className="text-brand-cyan">Rakshak</span>
                        </span>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium tracking-wider uppercase">
                            Flood Early Warning System
                        </span>
                    </div>
                </div>

                {/* Desktop Navigation Links */}
                <nav className="hidden md:flex items-center space-x-5">
                    <button
                        onClick={onOpenSos}
                        className="flex items-center space-x-1.5 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white font-black text-xs rounded-xl shadow-md shadow-red-600/30 animate-pulse transition-all"
                    >
                        <PhoneCall className="w-3.5 h-3.5" />
                        <span>🚨 SOS RESCUE</span>
                    </button>

                    <button
                        onClick={onOpenEmergencyKit}
                        className="flex items-center space-x-1 text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline"
                    >
                        <span>📦 72h Kit</span>
                    </button>

                    <button
                        onClick={onOpenAlertSignup}
                        className="flex items-center space-x-1 text-xs font-bold text-brand-cyan hover:underline"
                    >
                        <Bell className="w-3.5 h-3.5" />
                        <span>Get Alerts</span>
                    </button>

                    <button
                        onClick={onOpenGuide}
                        className="flex items-center space-x-1 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-white"
                    >
                        <BookOpen className="w-3.5 h-3.5 text-brand-cyan" />
                        <span>Guide</span>
                    </button>

                    {currentUser && currentUser.role === 'citizen' && (
                        <button
                            onClick={() => onSelectView('citizen')}
                            className={`flex items-center space-x-1 text-sm font-medium transition-colors ${
                                currentView === 'citizen' ? 'text-brand-cyan font-semibold' : 'text-slate-600 dark:text-slate-300 hover:text-brand-navy dark:hover:text-white'
                            }`}
                        >
                            <MapPin className="w-4 h-4" />
                            <span>My Saved Places</span>
                        </button>
                    )}

                    {currentUser && currentUser.role === 'admin' && (
                        <button
                            onClick={() => onSelectView('admin')}
                            className={`flex items-center space-x-1 text-sm font-medium px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-brand-navy dark:text-cyan-300 border border-slate-200 dark:border-cyan-500/30 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors ${
                                currentView === 'admin' ? 'ring-2 ring-cyan-400' : ''
                            }`}
                        >
                            <Lock className="w-3.5 h-3.5" />
                            <span>Official Dashboard</span>
                        </button>
                    )}
                </nav>

                {/* Right Action Bar */}
                <div className="flex items-center space-x-3">
                    {/* Dark / Light Theme Toggle Button */}
                    <button
                        onClick={onToggleTheme}
                        title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
                        className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-amber-300 transition-all border border-slate-200 dark:border-slate-700"
                    >
                        {theme === 'light' ? (
                            <div className="flex items-center space-x-1">
                                <Moon className="w-4 h-4 text-slate-700" />
                                <span className="text-[11px] font-bold text-slate-700 hidden sm:inline">Dark</span>
                            </div>
                        ) : (
                            <div className="flex items-center space-x-1">
                                <Sun className="w-4 h-4 text-amber-400" />
                                <span className="text-[11px] font-bold text-amber-300 hidden sm:inline">Light</span>
                            </div>
                        )}
                    </button>

                    {/* Emergency 112 Hotline Button */}
                    <a
                        href="tel:112"
                        className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-bold tracking-wide shadow transition-transform active:scale-95 animate-pulse"
                    >
                        <PhoneCall className="w-3.5 h-3.5" />
                        <span>EMERGENCY 112</span>
                    </a>

                    {/* Authentication State */}
                    {currentUser ? (
                        <div className="flex items-center space-x-3 pl-2 border-l border-slate-200 dark:border-slate-700">
                            <div className="text-right hidden sm:block">
                                <p className="text-xs font-semibold text-slate-800 dark:text-white">{currentUser.full_name}</p>
                                <p className="text-[10px] text-slate-500 dark:text-slate-400 capitalize">{currentUser.role} Account</p>
                            </div>
                            <button
                                onClick={onLogout}
                                title="Sign Out"
                                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 hover:text-red-600 transition-colors"
                            >
                                <LogOut className="w-4 h-4" />
                            </button>
                        </div>
                    ) : (
                        <div className="flex items-center space-x-2">
                            <button
                                onClick={onOpenLogin}
                                className="px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-brand-navy dark:hover:text-white rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            >
                                Login
                            </button>
                            <button
                                onClick={onOpenRegister}
                                className="px-3.5 py-1.5 text-xs font-bold bg-brand-navy hover:bg-brand-darkBlue text-white dark:bg-brand-cyan dark:hover:bg-sky-400 dark:text-brand-navy rounded-xl shadow transition-colors"
                            >
                                Register
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
};
