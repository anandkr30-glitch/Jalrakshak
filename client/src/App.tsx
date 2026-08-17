import React, { useState, useEffect } from 'react';
import { SplashScreen } from './components/splash/SplashScreen';
import { Navbar } from './components/navbar/Navbar';
import { HeroBanner } from './components/public/HeroBanner';
import { RegionRiskMap } from './components/public/RegionRiskMap';
import { RegionRiskList } from './components/public/RegionRiskList';
import { AlertSignupModal } from './components/public/AlertSignupModal';
import { GovernmentResources } from './components/public/GovernmentResources';
import { ReliefDonations } from './components/public/ReliefDonations';
import { CitizenDashboard } from './components/citizen/CitizenDashboard';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { LoginModal } from './components/auth/LoginModal';
import { RegisterModal } from './components/auth/RegisterModal';
import { PlatformGuideModal } from './components/guide/PlatformGuideModal';
import { HowRiskScoreWorksModal } from './components/public/HowRiskScoreWorksModal';
import { SosReportModal } from './components/public/SosReportModal';
import { EmergencyKitModal } from './components/public/EmergencyKitModal';
import { PwaInstallPrompt } from './components/common/PwaInstallPrompt';
import { IconLogo } from './components/branding/IconLogo';
import { calculateHaversineDistanceKm } from './utils/geo';
import { LanguageCode, t } from './utils/i18n';
import { Navigation, MapPin, BookOpen, CheckCircle2, HelpCircle } from 'lucide-react';
import axios from 'axios';

interface UserLocationState {
    latitude: number;
    longitude: number;
    city?: string;
    state?: string;
    nearestRegionId?: string;
    distanceKm?: number;
}

export const App: React.FC = () => {
    // Session-scoped Splash screen check
    const [showSplash, setShowSplash] = useState<boolean>(() => {
        return !sessionStorage.getItem('jalrakshak_splash_seen');
    });

    // Dark / Light Theme State
    const [theme, setTheme] = useState<'light' | 'dark'>(() => {
        const saved = localStorage.getItem('jalrakshak_theme');
        return (saved === 'dark' || saved === 'light') ? saved : 'light';
    });

    // Language State
    const [lang, setLang] = useState<LanguageCode>('en');

    useEffect(() => {
        const root = document.documentElement;
        if (theme === 'dark') {
            root.classList.add('dark');
        } else {
            root.classList.remove('dark');
        }
        localStorage.setItem('jalrakshak_theme', theme);
    }, [theme]);

    const toggleTheme = () => {
        setTheme(prev => prev === 'light' ? 'dark' : 'light');
    };

    const [currentView, setCurrentView] = useState<'public' | 'citizen' | 'admin'>('public');
    const [regions, setRegions] = useState<any[]>([]);
    const [resources, setResources] = useState<any>(null);

    // Auth State
    const [token, setToken] = useState<string | null>(() => localStorage.getItem('jalrakshak_token'));
    const [currentUser, setCurrentUser] = useState<any | null>(null);

    // Modals
    const [isAlertModalOpen, setIsAlertModalOpen] = useState(false);
    const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
    const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
    const [isGuideModalOpen, setIsGuideModalOpen] = useState(false);
    const [isHowItWorksOpen, setIsHowItWorksOpen] = useState(false);
    const [isSosModalOpen, setIsSosModalOpen] = useState(false);
    const [isEmergencyKitOpen, setIsEmergencyKitOpen] = useState(false);
    const [selectedAlertRegionId, setSelectedAlertRegionId] = useState<string>('');

    // Enhanced Geolocation State
    const [userLocation, setUserLocation] = useState<UserLocationState | null>(null);
    const [geoLoading, setGeoLoading] = useState(false);
    const [detectedLocationMsg, setDetectedLocationMsg] = useState('');

    useEffect(() => {
        fetchRegions();
        fetchGovernmentResources();
        if (token) {
            fetchCurrentUser(token);
        }
    }, []);

    const fetchRegions = async () => {
        try {
            const res = await axios.get('/api/v1/regions');
            if (res.data.status === 'success') {
                setRegions(res.data.data.regions);
            }
        } catch (err: any) {
            console.error('Failed fetching regions', err);
        }
    };

    const fetchGovernmentResources = async () => {
        try {
            const res = await axios.get('/api/v1/resources');
            if (res.data.status === 'success') {
                setResources(res.data.data);
            }
        } catch (err: any) {
            console.error('Failed fetching resources', err);
        }
    };

    const fetchCurrentUser = async (authToken: string) => {
        try {
            const res = await axios.get('/api/v1/auth/me', {
                headers: { Authorization: `Bearer ${authToken}` }
            });
            if (res.data.status === 'success') {
                setCurrentUser(res.data.data.user);
            }
        } catch (err: any) {
            logout();
        }
    };

    const handleAuthSuccess = (authToken: string, user: any) => {
        setToken(authToken);
        setCurrentUser(user);
        localStorage.setItem('jalrakshak_token', authToken);
        if (user.role === 'admin') {
            setCurrentView('admin');
        } else {
            setCurrentView('citizen');
        }
    };

    const logout = () => {
        setToken(null);
        setCurrentUser(null);
        localStorage.removeItem('jalrakshak_token');
        setCurrentView('public');
    };

    const handleOpenAlertForRegion = (regionId: string) => {
        setSelectedAlertRegionId(regionId);
        setIsAlertModalOpen(true);
    };

    // Helper: Find nearest region using Haversine formula (km)
    const findNearestRegion = (lat: number, lng: number, allRegions: any[]) => {
        if (!allRegions || allRegions.length === 0) return { nearest: null, distanceKm: 0 };
        let nearest = allRegions[0];
        let minDistance = Infinity;

        for (const r of allRegions) {
            const dist = calculateHaversineDistanceKm(lat, lng, r.latitude, r.longitude);
            if (dist < minDistance) {
                minDistance = dist;
                nearest = r;
            }
        }
        return { nearest, distanceKm: minDistance };
    };

    // Production-Grade Location Handling (GPS + IP Fallback)
    const handleOneTimeLocationCapture = () => {
        setGeoLoading(true);
        setDetectedLocationMsg('');

        const processCoords = async (lat: number, lng: number, city?: string, stateName?: string) => {
            try {
                // Dynamically compute live Open-Meteo risk for user's exact GPS location
                const dynRes = await axios.post('/api/v1/locations/dynamic-risk', {
                    latitude: lat,
                    longitude: lng,
                    city,
                    state: stateName
                });

                if (dynRes.data.status === 'success') {
                    await fetchRegions();
                    const dynData = dynRes.data.data;
                    const locState: UserLocationState = {
                        latitude: lat,
                        longitude: lng,
                        city,
                        state: stateName,
                        nearestRegionId: dynData.region.id,
                        distanceKm: 0
                    };

                    setUserLocation(locState);
                    setSelectedAlertRegionId(dynData.region.id);
                    setDetectedLocationMsg(
                        `Position detected: ${dynData.region.name} (${dynData.region.state}) — Live Open-Meteo Hydrometric Risk: ${dynData.category.toUpperCase()} (${dynData.score}/100)`
                    );
                    setGeoLoading(false);
                    scrollToSection('risk-map-section');
                    return;
                }
            } catch (dynErr) {
                console.warn('Dynamic location calculation fallback to nearest region:', dynErr);
            }

            const { nearest, distanceKm } = findNearestRegion(lat, lng, regions);
            const locState: UserLocationState = {
                latitude: lat,
                longitude: lng,
                city,
                state: stateName,
                nearestRegionId: nearest?.id,
                distanceKm
            };

            setUserLocation(locState);
            if (nearest) {
                setSelectedAlertRegionId(nearest.id);
                setDetectedLocationMsg(
                    `Position detected: ${city ? `${city}, ` : ''}${stateName || ''} — Nearest monitored basin: ${nearest.name} (${distanceKm} km away)`
                );
            }
            setGeoLoading(false);
            scrollToSection('risk-map-section');
        };

        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (pos) => {
                    processCoords(pos.coords.latitude, pos.coords.longitude);
                },
                async (err) => {
                    console.log('Browser GPS unavailable/denied. Falling back to IP Geolocation...', err);
                    try {
                        const ipRes = await axios.get('https://ipapi.co/json/', { timeout: 5000 });
                        if (ipRes.data && ipRes.data.latitude && ipRes.data.longitude) {
                            processCoords(
                                ipRes.data.latitude,
                                ipRes.data.longitude,
                                ipRes.data.city,
                                ipRes.data.region || ipRes.data.country_name
                            );
                            return;
                        }
                    } catch (ipErr) {
                        console.error('IP Geolocation fallback failed', ipErr);
                    }
                    setGeoLoading(false);
                    alert('Location detection unavailable. Please select your district from the list below.');
                },
                { enableHighAccuracy: true, timeout: 6000 }
            );
        } else {
            setGeoLoading(false);
            alert('Location detection unavailable in this browser.');
        }
    };

    const scrollToSection = (sectionId: string) => {
        const el = document.getElementById(sectionId);
        if (el) {
            el.scrollIntoView({ behavior: 'smooth' });
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col selection:bg-brand-cyan/20 selection:text-brand-navy font-sans transition-colors">
            {/* First-Load Session Splash Screen */}
            {showSplash && <SplashScreen onFinish={() => setShowSplash(false)} />}

            {/* Navigation Header Bar */}
            <Navbar
                currentUser={currentUser}
                onOpenLogin={() => setIsLoginModalOpen(true)}
                onOpenRegister={() => setIsRegisterModalOpen(true)}
                onOpenAlertSignup={() => setIsAlertModalOpen(true)}
                onOpenGuide={() => setIsGuideModalOpen(true)}
                onOpenSos={() => setIsSosModalOpen(true)}
                onOpenEmergencyKit={() => setIsEmergencyKitOpen(true)}
                onLogout={logout}
                currentView={currentView}
                onSelectView={setCurrentView}
                theme={theme}
                onToggleTheme={toggleTheme}
            />

            {/* MAIN CONTENT VIEWS */}
            <main className="flex-1">
                {currentView === 'public' && (
                    <div>
                        {/* Landing Hero Section */}
                        <HeroBanner
                            onOpenAlertSignup={() => setIsAlertModalOpen(true)}
                            onScrollToMap={() => scrollToSection('risk-map-section')}
                            onScrollToResources={() => scrollToSection('resources-section')}
                        />

                        {/* Interactive Risk Map & Regional Data Section */}
                        <section id="risk-map-section" className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8 space-y-8">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
                                <div>
                                    <div className="inline-flex items-center space-x-2 text-brand-cyan text-xs font-bold uppercase tracking-wider mb-1">
                                        <MapPin className="w-3.5 h-3.5" />
                                        <span>Regional Hydrometric Basins</span>
                                    </div>
                                    <h2 className="text-2xl font-bold text-brand-navy dark:text-white">{t('risk_map_header', lang)}</h2>
                                </div>

                                <div className="flex items-center space-x-3">
                                    <button
                                        onClick={() => setIsHowItWorksOpen(true)}
                                        className="px-3.5 py-2.5 bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 rounded-xl text-xs font-bold text-brand-cyan hover:bg-sky-100 transition-colors flex items-center space-x-1.5"
                                    >
                                        <HelpCircle className="w-4 h-4" />
                                        <span>{t('why_this_score', lang)}</span>
                                    </button>

                                    {/* High-Precision Location Button */}
                                    <button
                                        onClick={handleOneTimeLocationCapture}
                                        disabled={geoLoading}
                                        className="px-4 py-2.5 bg-brand-navy text-white hover:bg-brand-darkBlue dark:bg-brand-cyan dark:hover:bg-sky-400 dark:text-brand-navy rounded-xl text-xs font-bold shadow transition-all flex items-center space-x-2 active:scale-95"
                                    >
                                        <Navigation className={`w-4 h-4 ${geoLoading ? 'animate-spin' : ''}`} />
                                        <span>{geoLoading ? t('detecting_location', lang) : t('use_my_location', lang)}</span>
                                    </button>
                                </div>
                            </div>

                            {detectedLocationMsg && (
                                <div className="p-4 bg-sky-50 dark:bg-sky-950/70 text-sky-900 dark:text-sky-200 text-xs rounded-2xl border border-sky-200 dark:border-sky-800 font-medium flex items-center space-x-3 shadow-sm animate-in fade-in">
                                    <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                                    <span>{detectedLocationMsg}</span>
                                </div>
                            )}

                            {/* Interactive Leaflet Map View with MapFlyTo & Haversine Distance */}
                            <RegionRiskMap
                                regions={regions}
                                userLocation={userLocation}
                                onSelectRegionForAlerts={handleOpenAlertForRegion}
                            />

                            {/* Searchable Accessible Region List Cards with Rate of Rise & i18n */}
                            <div className="pt-6">
                                <h3 className="text-lg font-bold text-brand-navy dark:text-white mb-4">Search Regional Risk Levels</h3>
                                <RegionRiskList
                                    regions={regions}
                                    lang={lang}
                                    onSelectRegionForAlerts={handleOpenAlertForRegion}
                                    onOpenHowItWorks={() => setIsHowItWorksOpen(true)}
                                />
                            </div>
                        </section>

                        {/* Government Helplines & Shelters */}
                        <GovernmentResources resources={resources} />

                        {/* Verified CM Relief Fund Links */}
                        <ReliefDonations />
                    </div>
                )}

                {currentView === 'citizen' && currentUser && (
                    <CitizenDashboard
                        token={token!}
                        user={currentUser}
                        regions={regions}
                    />
                )}

                {currentView === 'admin' && currentUser && currentUser.role === 'admin' && (
                    <AdminDashboard
                        token={token!}
                        user={currentUser}
                        regions={regions}
                        onRefreshData={fetchRegions}
                    />
                )}
            </main>

            {/* Floating Multilingual Guide Button */}
            <button
                onClick={() => setIsGuideModalOpen(true)}
                className="fixed bottom-6 right-6 z-30 p-3.5 bg-brand-cyan hover:bg-sky-400 text-brand-navy font-bold text-xs rounded-full shadow-lg transition-transform hover:scale-105 flex items-center space-x-2 border border-sky-300"
            >
                <BookOpen className="w-5 h-5" />
                <span className="hidden sm:inline">App Guide & Languages</span>
            </button>

            {/* Universal Footer */}
            <footer className="bg-brand-navy dark:bg-slate-900 text-slate-300 border-t border-slate-800 py-10 px-4">
                <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-left">
                    <div className="flex items-center space-x-3">
                        <IconLogo size={32} />
                        <div>
                            <p className="text-base font-bold text-white">JalRakshak Emergency Platform</p>
                            <p className="text-xs text-slate-400">National Hydrometric Early Warning Network</p>
                        </div>
                    </div>

                    <div className="flex items-center space-x-6 text-xs text-slate-400">
                        <button onClick={() => setCurrentView('public')} className="hover:text-white">Public Portal</button>
                        <button onClick={() => setIsHowItWorksOpen(true)} className="hover:text-white font-bold text-brand-cyan">How Risk Score Works</button>
                        <button onClick={() => setIsGuideModalOpen(true)} className="hover:text-white">Guide & Multilingual</button>
                        <a href="tel:112" className="text-red-400 font-bold hover:underline">National Emergency 112</a>
                        <button onClick={() => setIsLoginModalOpen(true)} className="hover:text-white">Official Login</button>
                    </div>

                    <p className="text-xs text-slate-500">
                        &copy; 2026 JalRakshak. Built for Public Safety & Disaster Mitigation.
                    </p>
                </div>
            </footer>

            {/* MODALS */}
            <AlertSignupModal
                isOpen={isAlertModalOpen}
                onClose={() => setIsAlertModalOpen(false)}
                regions={regions}
                defaultRegionId={selectedAlertRegionId}
            />

            <PlatformGuideModal
                isOpen={isGuideModalOpen}
                onClose={() => setIsGuideModalOpen(false)}
            />

            <HowRiskScoreWorksModal
                isOpen={isHowItWorksOpen}
                onClose={() => setIsHowItWorksOpen(false)}
            />

            <LoginModal
                isOpen={isLoginModalOpen}
                onClose={() => setIsLoginModalOpen(false)}
                onSuccess={handleAuthSuccess}
                onSwitchToRegister={() => {
                    setIsLoginModalOpen(false);
                    setIsRegisterModalOpen(true);
                }}
            />

            <RegisterModal
                isOpen={isRegisterModalOpen}
                onClose={() => setIsRegisterModalOpen(false)}
                onSuccess={handleAuthSuccess}
                onSwitchToLogin={() => {
                    setIsRegisterModalOpen(false);
                    setIsLoginModalOpen(true);
                }}
            />

            <SosReportModal
                isOpen={isSosModalOpen}
                onClose={() => setIsSosModalOpen(false)}
                onSosSubmitted={fetchRegions}
            />

            <EmergencyKitModal
                isOpen={isEmergencyKitOpen}
                onClose={() => setIsEmergencyKitOpen(false)}
            />

            <PwaInstallPrompt />
        </div>
    );
};
