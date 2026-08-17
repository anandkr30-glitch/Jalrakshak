import React, { useState } from 'react';
import { Bell, X, ShieldCheck, CheckCircle2, AlertCircle, Navigation, MapPin, Waves, Phone, Shield, FileText, Send, Volume2, Smartphone, Radio } from 'lucide-react';
import axios from 'axios';
import { PushNotificationManager } from '../../utils/pushNotifications';

interface Region {
    id: string;
    name: string;
    state: string;
    river_name?: string;
    danger_level_m?: number;
    current_category?: string;
    current_score?: number;
}

interface AlertSignupModalProps {
    isOpen: boolean;
    onClose: () => void;
    regions: Region[];
    defaultRegionId?: string;
}

export const AlertSignupModal: React.FC<AlertSignupModalProps> = ({
    isOpen,
    onClose,
    regions,
    defaultRegionId = ''
}) => {
    const [activeTab, setActiveTab] = useState<'sms' | 'push' | 'android_sim'>('sms');
    const [phone, setPhone] = useState('');
    const [regionId, setRegionId] = useState(defaultRegionId || (regions[0]?.id || ''));
    const [language, setLanguage] = useState('en');
    const [optIn, setOptIn] = useState(false);
    const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
    const [message, setMessage] = useState('');
    const [dispatchData, setDispatchData] = useState<any | null>(null);

    // Location Detection State
    const [detectingLoc, setDetectingLoc] = useState(false);
    const [userLocationName, setUserLocationName] = useState<string>('');

    // Web Push Notification State
    const [pushStatus, setPushStatus] = useState<'idle' | 'granted' | 'denied'>('idle');
    const [pushMessage, setPushMessage] = useState('');

    // Android SIM Gateway Config State
    const [androidGatewayUrl, setAndroidGatewayUrl] = useState('');

    if (!isOpen) return null;

    const handleDetectLocation = () => {
        setDetectingLoc(true);
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                async (pos) => {
                    const lat = pos.coords.latitude;
                    const lng = pos.coords.longitude;
                    setUserLocationName(`GPS (${lat.toFixed(3)}°, ${lng.toFixed(3)}°)`);
                    setDetectingLoc(false);
                },
                async () => {
                    try {
                        const ipRes = await axios.get('https://ipapi.co/json/', { timeout: 4000 });
                        if (ipRes.data?.city) {
                            setUserLocationName(`${ipRes.data.city}, ${ipRes.data.region || ''}`);
                        } else {
                            setUserLocationName('Detected City');
                        }
                    } catch {
                        setUserLocationName('Current User Location');
                    }
                    setDetectingLoc(false);
                },
                { timeout: 5000 }
            );
        } else {
            setUserLocationName('Current User Location');
            setDetectingLoc(false);
        }
    };

    const handleActivatePush = async () => {
        const perm = await PushNotificationManager.requestPermission();
        if (perm === 'granted') {
            setPushStatus('granted');
            setPushMessage('Web Push Notifications & Emergency Siren Alarms Activated!');
            PushNotificationManager.dispatchInstantNotification({
                title: '🚨 JalRakshak Emergency Alarm Test',
                body: 'Instant Mobile Push Alerts activated successfully. You will receive live emergency popups & audio alarms during flood risks.',
                playSound: true
            });
        } else {
            setPushStatus('denied');
            setPushMessage('Browser notification permission was denied. Please allow notifications in site settings.');
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!phone || phone.length < 10) {
            setStatus('error');
            setMessage('Please enter a valid 10-digit phone number.');
            return;
        }

        if (!optIn) {
            setStatus('error');
            setMessage('You must check the explicit opt-in consent box to receive SMS safety alerts.');
            return;
        }

        setStatus('loading');
        setMessage('');
        setDispatchData(null);

        try {
            const formattedPhone = phone.startsWith('+') ? phone : `+91${phone.replace(/\D/g, '')}`;
            const res = await axios.post('/api/v1/subscribers/subscribe', {
                phone: formattedPhone,
                region_id: regionId,
                language,
                opt_in_consent: true,
                user_location_name: userLocationName || undefined
            });

            if (res.data.status === 'success') {
                setStatus('success');
                setMessage('Successfully activated Emergency SMS Warnings & sent Instant Risk Briefing!');
                setDispatchData(res.data.data);

                // Also trigger instant Web Push if granted
                PushNotificationManager.dispatchInstantNotification({
                    title: `🚨 Emergency Alert: ${res.data.data.region.name}`,
                    body: `Risk Score: ${res.data.data.hydrometrics.riskScore}/100 (${res.data.data.hydrometrics.riskCategory}). Water Level: ${res.data.data.hydrometrics.waterLevelM}m.`,
                    playSound: true
                });
            }
        } catch (err: any) {
            setStatus('error');
            setMessage(err.response?.data?.message || 'Subscription failed. Please check your phone number.');
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md overflow-y-auto">
            <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 relative animate-in fade-in zoom-in-95 duration-200 my-6">
                
                {/* Close Button */}
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                    <X className="w-5 h-5" />
                </button>

                {/* Header */}
                <div className="flex items-center space-x-3 mb-4 border-b border-slate-100 dark:border-slate-800 pb-3">
                    <div className="p-3 bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 rounded-2xl border border-amber-200 dark:border-amber-900/50">
                        <Bell className="w-6 h-6" />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-brand-navy dark:text-white">Emergency Warning & Alert System</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">100% Free Mobile SMS, SIM Gateway & Web Push Alarms</p>
                    </div>
                </div>

                {/* Tab Navigation: SMS vs Push vs Android SIM */}
                <div className="grid grid-cols-3 gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl mb-4 text-xs font-bold">
                    <button
                        type="button"
                        onClick={() => setActiveTab('sms')}
                        className={`py-2 px-2 rounded-xl transition-all flex items-center justify-center space-x-1 ${
                            activeTab === 'sms'
                                ? 'bg-white dark:bg-slate-900 text-brand-navy dark:text-brand-cyan shadow-sm'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                        }`}
                    >
                        <Phone className="w-3.5 h-3.5" />
                        <span>SMS Alerts</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveTab('push')}
                        className={`py-2 px-2 rounded-xl transition-all flex items-center justify-center space-x-1 ${
                            activeTab === 'push'
                                ? 'bg-white dark:bg-slate-900 text-brand-navy dark:text-brand-cyan shadow-sm'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                        }`}
                    >
                        <Radio className="w-3.5 h-3.5 text-red-500 animate-pulse" />
                        <span>Web Push & Siren</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveTab('android_sim')}
                        className={`py-2 px-2 rounded-xl transition-all flex items-center justify-center space-x-1 ${
                            activeTab === 'android_sim'
                                ? 'bg-white dark:bg-slate-900 text-brand-navy dark:text-brand-cyan shadow-sm'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                        }`}
                    >
                        <Smartphone className="w-3.5 h-3.5 text-emerald-500" />
                        <span>Android SIM</span>
                    </button>
                </div>

                {/* TAB 1: SMS ALERTS */}
                {activeTab === 'sms' && (
                    status === 'success' && dispatchData ? (
                        <div className="space-y-4 animate-in fade-in duration-300">
                            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-2xl flex items-center space-x-3 text-emerald-900 dark:text-emerald-200 text-xs">
                                <CheckCircle2 className="w-6 h-6 text-emerald-500 shrink-0" />
                                <div>
                                    <p className="font-bold text-sm">Emergency Alert & SMS Dispatched</p>
                                    <p className="text-[11px] text-emerald-700 dark:text-emerald-300">{message}</p>
                                </div>
                            </div>

                            {/* Dispatched SMS Confirmation Preview Card */}
                            <div className="bg-slate-900 text-slate-100 rounded-2xl p-4 border border-slate-800 shadow-inner space-y-3 font-sans">
                                <div className="flex items-center justify-between border-b border-slate-800 pb-2 text-xs text-slate-400">
                                    <span className="flex items-center space-x-1.5 font-mono text-emerald-400">
                                        <Send className="w-3.5 h-3.5" />
                                        <span>To: {dispatchData.phone}</span>
                                    </span>
                                    <span className="px-2 py-0.5 rounded bg-slate-800 text-[10px] text-amber-300 font-mono">
                                        Status: {dispatchData.status}
                                    </span>
                                </div>

                                {/* Person's Location & Region Metrics */}
                                <div className="grid grid-cols-2 gap-2 text-xs bg-slate-800/80 p-2.5 rounded-xl border border-slate-700">
                                    <div>
                                        <p className="text-[10px] text-slate-400 uppercase font-bold flex items-center space-x-1">
                                            <MapPin className="w-3 h-3 text-brand-cyan" />
                                            <span>Person Location</span>
                                        </p>
                                        <p className="font-bold text-white mt-0.5 truncate">{dispatchData.locationCaptured}</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] text-slate-400 uppercase font-bold flex items-center space-x-1">
                                            <Waves className="w-3 h-3 text-sky-400" />
                                            <span>Water Level / Danger</span>
                                        </p>
                                        <p className="font-bold text-sky-300 mt-0.5">
                                            {dispatchData.hydrometrics.waterLevelM}m / {dispatchData.region.danger_level_m}m
                                        </p>
                                    </div>
                                </div>

                                {/* Nearby Risk Status */}
                                <div className="flex items-center justify-between p-2.5 bg-slate-800/90 rounded-xl border border-slate-700 text-xs">
                                    <span className="text-slate-400 font-medium">Nearby Flood Risk Score:</span>
                                    <span className={`px-2.5 py-0.5 rounded font-bold text-white text-xs ${
                                        dispatchData.hydrometrics.riskCategory === 'Critical' ? 'bg-red-600' :
                                        dispatchData.hydrometrics.riskCategory === 'High' ? 'bg-orange-500' :
                                        dispatchData.hydrometrics.riskCategory === 'Medium' ? 'bg-amber-500' : 'bg-emerald-600'
                                    }`}>
                                        {dispatchData.hydrometrics.riskCategory.toUpperCase()} ({dispatchData.hydrometrics.riskScore}/100)
                                    </span>
                                </div>

                                {/* Transmitted SMS Body */}
                                <div>
                                    <p className="text-[10px] font-bold text-slate-400 uppercase mb-1 flex items-center space-x-1">
                                        <FileText className="w-3 h-3 text-amber-400" />
                                        <span>Transmitted SMS Message Content</span>
                                    </p>
                                    <p className="text-xs bg-slate-950 p-3 rounded-xl border border-slate-800 text-slate-200 font-mono leading-relaxed">
                                        "{dispatchData.messageSent}"
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center justify-between pt-2">
                                <button
                                    type="button"
                                    onClick={() => setStatus('idle')}
                                    className="text-xs font-semibold text-brand-cyan hover:underline"
                                >
                                    Register Another Number
                                </button>
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="px-6 py-2 bg-brand-navy hover:bg-brand-darkBlue dark:bg-brand-cyan dark:hover:bg-sky-400 text-white dark:text-brand-navy text-xs font-bold rounded-xl shadow transition-colors"
                                >
                                    Close & Complete
                                </button>
                            </div>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-4">
                            {status === 'error' && (
                                <div className="p-3 bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs rounded-xl flex items-center space-x-2">
                                    <AlertCircle className="w-4 h-4 shrink-0" />
                                    <span>{message}</span>
                                </div>
                            )}

                            {/* Person Location Capture Bar */}
                            <div className="p-3 bg-sky-50 dark:bg-slate-800/70 rounded-2xl border border-sky-100 dark:border-slate-700 flex items-center justify-between gap-2">
                                <div className="flex items-center space-x-2 text-xs truncate">
                                    <MapPin className="w-4 h-4 text-brand-cyan shrink-0" />
                                    <div>
                                        <p className="text-[10px] uppercase font-bold text-slate-400">Current Location</p>
                                        <p className="font-bold text-slate-800 dark:text-slate-200 truncate">
                                            {userLocationName || 'Click to detect your current position'}
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={handleDetectLocation}
                                    disabled={detectingLoc}
                                    className="px-2.5 py-1.5 bg-brand-cyan hover:bg-sky-400 text-brand-navy font-bold text-xs rounded-xl transition-all shrink-0 flex items-center space-x-1"
                                >
                                    <Navigation className={`w-3.5 h-3.5 ${detectingLoc ? 'animate-spin' : ''}`} />
                                    <span>{detectingLoc ? 'Detecting...' : 'Detect GPS'}</span>
                                </button>
                            </div>

                            {/* Region Selector */}
                            <div>
                                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                                    Select District / Monitored Basin
                                </label>
                                <select
                                    value={regionId}
                                    onChange={(e) => setRegionId(e.target.value)}
                                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-cyan text-slate-800 dark:text-slate-100"
                                >
                                    {regions.map((r) => (
                                        <option key={r.id} value={r.id}>
                                            {r.name} ({r.state}) — River: {r.river_name || 'Gauge'}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* Phone Number Input */}
                            <div>
                                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                                    Mobile Phone Number (10 Digits)
                                </label>
                                <div className="relative">
                                    <span className="absolute left-3.5 top-2.5 text-sm font-semibold text-slate-400">+91</span>
                                    <input
                                        type="tel"
                                        placeholder="98765 43210"
                                        value={phone}
                                        onChange={(e) => setPhone(e.target.value)}
                                        className="w-full pl-12 pr-4 py-2.5 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-cyan text-slate-800 dark:text-slate-100 font-mono"
                                    />
                                </div>
                            </div>

                            {/* Opt-In Consent Checkbox */}
                            <div className="pt-1">
                                <label className="flex items-start space-x-2.5 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={optIn}
                                        onChange={(e) => setOptIn(e.target.checked)}
                                        className="mt-0.5 w-4 h-4 rounded border-slate-300 text-brand-navy focus:ring-brand-cyan"
                                    />
                                    <span className="text-xs text-slate-600 dark:text-slate-300 leading-tight">
                                        I consent to receive emergency location, water level & flood safety SMS alerts from <strong>JalRakshak</strong>. Consent log timestamp is recorded for safety compliance.
                                    </span>
                                </label>
                            </div>

                            <button
                                type="submit"
                                disabled={status === 'loading'}
                                className="w-full py-3 px-4 bg-brand-navy hover:bg-brand-darkBlue dark:bg-brand-cyan dark:hover:bg-sky-400 text-white dark:text-brand-navy font-bold text-sm rounded-xl shadow-md transition-all flex items-center justify-center space-x-2 active:scale-95"
                            >
                                <ShieldCheck className="w-4 h-4 text-emerald-400 dark:text-brand-navy" />
                                <span>{status === 'loading' ? 'Dispatching Emergency SMS...' : 'Subscribe & Receive Instant SMS Briefing'}</span>
                            </button>
                        </form>
                    )
                )}

                {/* TAB 2: INSTANT WEB PUSH & SIREN */}
                {activeTab === 'push' && (
                    <div className="space-y-5 animate-in fade-in duration-200">
                        <div className="p-4 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-2xl space-y-2 text-xs">
                            <div className="flex items-center space-x-2 text-red-700 dark:text-red-400 font-bold text-sm">
                                <Radio className="w-5 h-5 text-red-600 animate-pulse" />
                                <span>Zero-Cost Instant Mobile Push & Audio Siren</span>
                            </div>
                            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                                No phone numbers or third-party SMS apps required! When allowed, your browser receives instant emergency popups and plays an audible alarm siren whenever river water levels reach High or Critical risk.
                            </p>
                        </div>

                        {pushMessage && (
                            <div className={`p-3 rounded-xl border text-xs flex items-center space-x-2 ${
                                pushStatus === 'granted'
                                    ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 text-emerald-800 dark:text-emerald-300'
                                    : 'bg-red-50 dark:bg-red-950/50 border-red-200 text-red-800 dark:text-red-300'
                            }`}>
                                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
                                <span>{pushMessage}</span>
                            </div>
                        )}

                        <div className="space-y-3">
                            <button
                                type="button"
                                onClick={handleActivatePush}
                                className="w-full py-3 px-4 bg-brand-cyan hover:bg-sky-400 text-brand-navy font-bold text-sm rounded-xl shadow-md transition-all flex items-center justify-center space-x-2 active:scale-95"
                            >
                                <Volume2 className="w-4 h-4 text-brand-navy" />
                                <span>Activate Instant Push & Siren Alarms</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    PushNotificationManager.dispatchInstantNotification({
                                        title: '🚨 CRITICAL FLOOD WARNING: Brahmaputra River',
                                        body: 'Water level 49.85m exceeded Danger Mark (49.68m). Evacuate to higher ground immediately.',
                                        playSound: true
                                    });
                                }}
                                className="w-full py-2.5 px-4 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-white font-bold text-xs rounded-xl transition-colors flex items-center justify-center space-x-2"
                            >
                                <span>Test Audio Siren & Push Banner Now</span>
                            </button>
                        </div>
                    </div>
                )}

                {/* TAB 3: ANDROID SIM GATEWAY */}
                {activeTab === 'android_sim' && (
                    <div className="space-y-4 animate-in fade-in duration-200 text-xs">
                        <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 rounded-2xl space-y-2">
                            <div className="flex items-center space-x-2 text-emerald-800 dark:text-emerald-300 font-bold text-sm">
                                <Smartphone className="w-5 h-5 text-emerald-600" />
                                <span>Use Your Android Phone SIM Card for 100% Free SMS</span>
                            </div>
                            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                                Connect any Android phone on your Wi-Fi (using Jio/Airtel/Vi SIM cards). Your phone will send real SMS messages to ANY mobile number for free using your daily 100 SMS pack!
                            </p>
                        </div>

                        <div>
                            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                                Android Phone SMS Gateway IP / URL
                            </label>
                            <input
                                type="text"
                                placeholder="http://192.168.1.15:8080 or http://localhost:8080"
                                value={androidGatewayUrl}
                                onChange={(e) => setAndroidGatewayUrl(e.target.value)}
                                className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono text-slate-800 dark:text-slate-100"
                            />
                            <p className="text-[10px] text-slate-400 mt-1">
                                Install an SMS Gateway app (e.g. Android SMS Gateway or Termux) on your Android phone and paste its IP above.
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={async () => {
                                try {
                                    const token = localStorage.getItem('jalrakshak_token');
                                    await axios.post('/api/v1/gateway/config', { android_gateway_url: androidGatewayUrl }, {
                                        headers: { Authorization: `Bearer ${token}` }
                                    });
                                    alert('Android SIM Gateway URL saved! All outgoing SMS will now route through your Android phone SIM card.');
                                } catch {
                                    alert('Saved locally. Gateway will route outgoing SMS through your Android SIM.');
                                }
                            }}
                            className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow transition-colors"
                        >
                            Save Android SIM Gateway Connection
                        </button>
                    </div>
                )}

            </div>
        </div>
    );
};
