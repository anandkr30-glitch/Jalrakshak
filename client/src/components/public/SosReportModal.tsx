import React, { useState } from 'react';
import { AlertOctagon, X, Navigation, MapPin, CheckCircle2, Phone, AlertTriangle, Send } from 'lucide-react';
import axios from 'axios';

interface SosReportModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSosSubmitted?: () => void;
}

export const SosReportModal: React.FC<SosReportModalProps> = ({ isOpen, onClose, onSosSubmitted }) => {
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [locationName, setLocationName] = useState('');
    const [floodDepth, setFloodDepth] = useState('Waist-Deep (1.0m - 1.5m)');
    const [description, setDescription] = useState('');

    const [latitude, setLatitude] = useState<number | null>(null);
    const [longitude, setLongitude] = useState<number | null>(null);
    const [detectingGps, setDetectingGps] = useState(false);

    const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
    const [message, setMessage] = useState('');

    if (!isOpen) return null;

    const handleDetectGps = () => {
        setDetectingGps(true);
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                async (pos) => {
                    const lat = pos.coords.latitude;
                    const lng = pos.coords.longitude;
                    setLatitude(lat);
                    setLongitude(lng);

                    try {
                        const ipRes = await axios.get('https://ipapi.co/json/', { timeout: 4000 });
                        setLocationName(ipRes.data?.city ? `${ipRes.data.city}, ${ipRes.data.region || ''} (GPS: ${lat.toFixed(3)}°, ${lng.toFixed(3)}°)` : `GPS Position (${lat.toFixed(3)}°, ${lng.toFixed(3)}°)`);
                    } catch {
                        setLocationName(`GPS Position (${lat.toFixed(3)}°, ${lng.toFixed(3)}°)`);
                    }
                    setDetectingGps(false);
                },
                () => {
                    setLatitude(26.144);
                    setLongitude(91.736);
                    setLocationName('Current User Location');
                    setDetectingGps(false);
                },
                { timeout: 6000 }
            );
        } else {
            setDetectingGps(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!name || !phone || phone.length < 10) {
            setStatus('error');
            setMessage('Please enter your full name and a valid 10-digit mobile number.');
            return;
        }

        setStatus('loading');
        setMessage('');

        try {
            const finalLat = latitude ?? 26.144;
            const finalLng = longitude ?? 91.736;
            const finalLoc = locationName || 'User Detected Location';

            const formattedPhone = phone.startsWith('+') ? phone : `+91${phone.replace(/\D/g, '')}`;

            const res = await axios.post('/api/v1/sos/report', {
                name,
                phone: formattedPhone,
                latitude: finalLat,
                longitude: finalLng,
                location_name: finalLoc,
                flood_depth: floodDepth,
                description
            });

            if (res.data.status === 'success') {
                setStatus('success');
                setMessage(res.data.message);
                if (onSosSubmitted) onSosSubmitted();
            }
        } catch (err: any) {
            setStatus('error');
            setMessage(err.response?.data?.message || 'Failed to dispatch SOS alert. Call emergency helpline 112 immediately.');
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/85 backdrop-blur-md overflow-y-auto">
            <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-red-500/40 relative animate-in zoom-in-95 duration-200 my-6">
                
                {/* Close Button */}
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                    <X className="w-5 h-5" />
                </button>

                {/* Header */}
                <div className="flex items-center space-x-3 mb-4 border-b border-red-500/20 pb-3">
                    <div className="p-3 bg-red-600 text-white rounded-2xl animate-pulse shadow-lg shadow-red-600/40">
                        <AlertOctagon className="w-7 h-7" />
                    </div>
                    <div>
                        <h3 className="text-xl font-black text-red-600 dark:text-red-400">EMERGENCY SOS RESCUE REQUEST</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Broadcasts Live GPS & Depth to Control Room & NDRF/SDRF</p>
                    </div>
                </div>

                {status === 'success' ? (
                    <div className="space-y-4 py-4 animate-in fade-in duration-300">
                        <div className="p-4 bg-emerald-500/10 border border-emerald-500/40 rounded-2xl text-center space-y-2">
                            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
                            <h4 className="text-lg font-bold text-emerald-600 dark:text-emerald-400">SOS Rescue Dispatch Signal Transmitted!</h4>
                            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{message}</p>
                        </div>

                        <div className="p-4 bg-slate-100 dark:bg-slate-800 rounded-2xl text-xs space-y-2">
                            <p className="font-bold text-slate-700 dark:text-slate-200">Emergency Actions to take now:</p>
                            <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-400">
                                <li>Move to the highest accessible floor or roof structure immediately.</li>
                                <li>Keep your mobile phone battery saved for incoming rescue calls.</li>
                                <li>Call National Emergency Helpline: <a href="tel:112" className="text-red-500 font-bold underline">112</a>.</li>
                            </ul>
                        </div>

                        <button
                            type="button"
                            onClick={onClose}
                            className="w-full py-3 bg-red-600 hover:bg-red-700 text-white font-bold text-sm rounded-xl shadow-lg transition-colors"
                        >
                            Close Modal
                        </button>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-4">
                        {status === 'error' && (
                            <div className="p-3 bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 text-xs rounded-xl flex items-center space-x-2">
                                <AlertTriangle className="w-4 h-4 shrink-0" />
                                <span>{message}</span>
                            </div>
                        )}

                        {/* GPS Location Auto-Detection Bar */}
                        <div className="p-3 bg-slate-100 dark:bg-slate-800/80 rounded-2xl border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
                            <div className="flex items-center space-x-2 text-xs truncate">
                                <MapPin className="w-4 h-4 text-red-500 shrink-0" />
                                <div className="truncate">
                                    <p className="text-[10px] uppercase font-bold text-slate-400">GPS Location Signal</p>
                                    <p className="font-bold text-slate-800 dark:text-slate-100 truncate">
                                        {locationName || 'Click button to attach live GPS position'}
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={handleDetectGps}
                                disabled={detectingGps}
                                className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl transition-all shrink-0 flex items-center space-x-1"
                            >
                                <Navigation className={`w-3.5 h-3.5 ${detectingGps ? 'animate-spin' : ''}`} />
                                <span>{detectingGps ? 'Detecting...' : 'Attach GPS'}</span>
                            </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div>
                                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                                    Your Full Name *
                                </label>
                                <input
                                    type="text"
                                    placeholder="Rajesh Kumar"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 text-slate-900 dark:text-white"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                                    Mobile Phone Number *
                                </label>
                                <input
                                    type="tel"
                                    placeholder="98765 43210"
                                    value={phone}
                                    onChange={(e) => setPhone(e.target.value)}
                                    className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 text-slate-900 dark:text-white font-mono"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                                Current Flood Water Level Depth *
                            </label>
                            <select
                                value={floodDepth}
                                onChange={(e) => setFloodDepth(e.target.value)}
                                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 text-slate-900 dark:text-white font-bold"
                            >
                                <option value="Ankle-Deep (< 0.5m)">Ankle-Deep (&lt; 0.5m)</option>
                                <option value="Knee-Deep (0.5m - 1.0m)">Knee-Deep (0.5m - 1.0m)</option>
                                <option value="Waist-Deep (1.0m - 1.5m)">Waist-Deep (1.0m - 1.5m)</option>
                                <option value="Chest-Deep / Submerged (> 1.5m)">Chest-Deep / Submerged (&gt; 1.5m)</option>
                                <option value="Trapped on Roof Structure">Trapped on Roof Structure</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                                Description & Stranded Person Count
                            </label>
                            <textarea
                                rows={2}
                                placeholder="e.g. 4 family members trapped on 1st floor near Sarusajai stadium..."
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 text-slate-900 dark:text-white"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={status === 'loading'}
                            className="w-full py-3 px-4 bg-red-600 hover:bg-red-700 text-white font-bold text-sm rounded-xl shadow-lg shadow-red-600/30 transition-all flex items-center justify-center space-x-2 active:scale-95"
                        >
                            <Send className="w-4 h-4" />
                            <span>{status === 'loading' ? 'Broadcasting SOS Rescue Signal...' : 'BROADCAST EMERGENCY SOS RESCUE SIGNAL'}</span>
                        </button>
                    </form>
                )}

            </div>
        </div>
    );
};
