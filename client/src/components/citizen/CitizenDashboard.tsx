import React, { useState, useEffect } from 'react';
import { MapPin, Plus, Trash2, Bell, Shield, CheckCircle2, History, AlertTriangle } from 'lucide-react';
import axios from 'axios';

interface SavedLocation {
    id: string;
    name: string;
    region_id: string;
    region_name: string;
    state: string;
    current_category: string | null;
    current_score: number | null;
}

interface Region {
    id: string;
    name: string;
    state: string;
}

interface NotificationItem {
    id: string;
    region_name: string;
    target_category: string;
    message: string;
    status: string;
    sent_at: string;
}

interface CitizenDashboardProps {
    token: string;
    user: any;
    regions: Region[];
}

export const CitizenDashboard: React.FC<CitizenDashboardProps> = ({ token, user, regions }) => {
    const [locations, setLocations] = useState<SavedLocation[]>([]);
    const [notifications, setNotifications] = useState<NotificationItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [newPlaceName, setNewPlaceName] = useState('');
    const [selectedRegionId, setSelectedRegionId] = useState(regions[0]?.id || '');
    const [statusMsg, setStatusMsg] = useState('');

    useEffect(() => {
        fetchSavedLocations();
        fetchCitizenNotifications();
    }, []);

    const fetchSavedLocations = async () => {
        try {
            const res = await axios.get('/api/v1/user/locations', {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.data.status === 'success') {
                setLocations(res.data.data.locations);
            }
        } catch (err: any) {
            console.error('Failed fetching citizen locations', err);
        } finally {
            setLoading(false);
        }
    };

    const fetchCitizenNotifications = async () => {
        try {
            const res = await axios.get('/api/v1/user/notifications', {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.data.status === 'success') {
                setNotifications(res.data.data.notifications);
            }
        } catch (err: any) {
            console.error('Failed fetching citizen notifications', err);
        }
    };

    const handleAddLocation = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newPlaceName) return;

        try {
            await axios.post(
                '/api/v1/user/locations',
                { name: newPlaceName, region_id: selectedRegionId },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            setNewPlaceName('');
            setStatusMsg('Location saved successfully to profile');
            fetchSavedLocations();
            fetchCitizenNotifications();
            setTimeout(() => setStatusMsg(''), 3000);
        } catch (err: any) {
            alert(err.response?.data?.message || 'Failed adding location');
        }
    };

    const handleDeleteLocation = async (id: string) => {
        try {
            await axios.delete(`/api/v1/user/locations/${id}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            fetchSavedLocations();
        } catch (err: any) {
            alert('Failed deleting location');
        }
    };

    return (
        <div className="max-w-7xl mx-auto py-10 px-4 space-y-8">
            {/* Header */}
            <div className="bg-gradient-to-r from-brand-navy to-brand-darkBlue dark:from-slate-900 dark:to-slate-800 rounded-3xl p-6 md:p-8 text-white shadow-md flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div>
                    <span className="text-xs font-bold text-brand-cyan tracking-wider uppercase">Citizen Safety Portal</span>
                    <h2 className="text-2xl md:text-3xl font-bold mt-1">Welcome back, {user.full_name}</h2>
                    <p className="text-xs text-slate-300 mt-1">
                        Manage family locations, review personal SMS alert history, and customize emergency preferences.
                    </p>
                </div>
                <div className="px-4 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-xs flex items-center space-x-2">
                    <Shield className="w-4 h-4 text-emerald-400" />
                    <span>No Background GPS Tracking • Privacy Guaranteed</span>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Saved Locations List */}
                <div className="lg:col-span-2 space-y-6">
                    <div className="flex items-center justify-between">
                        <h3 className="text-lg font-bold text-brand-navy dark:text-white flex items-center space-x-2">
                            <MapPin className="w-5 h-5 text-brand-cyan" />
                            <span>My Tracked Locations ({locations.length})</span>
                        </h3>
                    </div>

                    {loading ? (
                        <div className="p-8 text-center text-slate-400 text-sm">Loading saved places...</div>
                    ) : locations.length === 0 ? (
                        <div className="p-8 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-center space-y-3">
                            <MapPin className="w-10 h-10 text-slate-300 dark:text-slate-700 mx-auto" />
                            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">No Tracked Locations Yet</p>
                            <p className="text-xs text-slate-400 max-w-sm mx-auto">
                                Add your home village, parents' location, or workplace to receive real-time localized warnings.
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {locations.map((loc) => {
                                const cat = loc.current_category || 'Low';
                                let badgeBg = 'bg-emerald-600';
                                if (cat === 'Medium') badgeBg = 'bg-amber-500';
                                if (cat === 'High') badgeBg = 'bg-orange-500';
                                if (cat === 'Critical') badgeBg = 'bg-red-600';

                                return (
                                    <div key={loc.id} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm flex flex-col justify-between">
                                        <div>
                                            <div className="flex items-start justify-between">
                                                <div>
                                                    <h4 className="text-base font-bold text-brand-navy dark:text-white">{loc.name}</h4>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">{loc.region_name} ({loc.state})</p>
                                                </div>
                                                <button
                                                    onClick={() => handleDeleteLocation(loc.id)}
                                                    className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                                    title="Remove location"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>

                                            <div className="mt-4 flex items-center justify-between bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl">
                                                <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Current Status:</span>
                                                <span className={`px-2.5 py-0.5 rounded text-xs font-bold text-white ${badgeBg}`}>
                                                    {cat} ({loc.current_score ?? 0}/100)
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {/* NEW SECTION 3: CITIZEN ALERT HISTORY */}
                    <div className="pt-6 space-y-4">
                        <h3 className="text-lg font-bold text-brand-navy dark:text-white flex items-center space-x-2">
                            <History className="w-5 h-5 text-amber-500" />
                            <span>My SMS Alert History ({notifications.length})</span>
                        </h3>

                        {notifications.length === 0 ? (
                            <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-400">
                                No emergency SMS notifications issued for your saved regions yet.
                            </div>
                        ) : (
                            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
                                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {notifications.map((n) => (
                                        <div key={n.id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                                            <div className="space-y-1">
                                                <div className="flex items-center space-x-2">
                                                    <span className="text-xs font-bold text-brand-navy dark:text-white">{n.region_name}</span>
                                                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold text-white ${
                                                        n.target_category === 'Critical' ? 'bg-red-600' :
                                                        n.target_category === 'High' ? 'bg-orange-500' : 'bg-amber-500'
                                                    }`}>
                                                        {n.target_category} Alert
                                                    </span>
                                                </div>
                                                <p className="text-xs text-slate-600 dark:text-slate-300 font-mono">{n.message}</p>
                                            </div>

                                            <div className="text-right text-[11px] text-slate-400 shrink-0">
                                                <p>{new Date(n.sent_at).toLocaleString()}</p>
                                                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold uppercase">{n.status}</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Add New Location Form */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm h-fit">
                    <h3 className="text-base font-bold text-brand-navy dark:text-white flex items-center space-x-2 mb-4">
                        <Plus className="w-4 h-4 text-brand-cyan" />
                        <span>Add Tracked Location</span>
                    </h3>

                    {statusMsg && (
                        <div className="mb-4 p-3 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs rounded-xl flex items-center space-x-2">
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                            <span>{statusMsg}</span>
                        </div>
                    )}

                    <form onSubmit={handleAddLocation} className="space-y-4">
                        <div>
                            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                                Location Alias / Name
                            </label>
                            <input
                                type="text"
                                placeholder="e.g. Ancestral Home, Parents Village"
                                value={newPlaceName}
                                onChange={(e) => setNewPlaceName(e.target.value)}
                                className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-cyan text-slate-800 dark:text-slate-100"
                                required
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                                River Basin / District
                            </label>
                            <select
                                value={selectedRegionId}
                                onChange={(e) => setSelectedRegionId(e.target.value)}
                                className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-cyan text-slate-800 dark:text-slate-100"
                            >
                                {regions.map((r) => (
                                    <option key={r.id} value={r.id}>
                                        {r.name} ({r.state})
                                    </option>
                                ))}
                            </select>
                        </div>

                        <button
                            type="submit"
                            className="w-full py-2.5 px-4 bg-brand-navy hover:bg-brand-darkBlue dark:bg-brand-cyan dark:hover:bg-sky-400 text-white dark:text-brand-navy font-bold text-sm rounded-xl shadow transition-colors flex items-center justify-center space-x-2"
                        >
                            <Plus className="w-4 h-4" />
                            <span>Save Location to Profile</span>
                        </button>
                    </form>
                </div>

            </div>
        </div>
    );
};
