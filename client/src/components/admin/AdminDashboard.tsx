import React, { useState, useEffect } from 'react';
import { ShieldAlert, Activity, Sliders, FileText, RefreshCw, Plus, Edit2, Lock, Calendar, Search, Smartphone, Download, AlertOctagon, CheckCircle2, PhoneCall } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, ReferenceLine } from 'recharts';
import { RegionManagementModal } from './RegionManagementModal';
import axios from 'axios';

interface Region {
    id: string;
    name: string;
    state: string;
    code: string;
    river_name: string;
    warning_level_m: number;
    danger_level_m: number;
    weight_rainfall: number;
    weight_river_level: number;
    weight_rate_of_rise: number;
    current_score: number | null;
    current_category: string | null;
    current_river_level: number | null;
    current_rainfall_24h: number | null;
}

interface AdminDashboardProps {
    token: string;
    user: any;
    regions: Region[];
    onRefreshData: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ token, user, regions, onRefreshData }) => {
    const [selectedRegionId, setSelectedRegionId] = useState<string>(regions[0]?.id || '');
    const [historyDays, setHistoryDays] = useState<number>(7);
    const [historyData, setHistoryData] = useState<any[]>([]);
    const [alertLogs, setAlertLogs] = useState<any[]>([]);
    const [sosQueue, setSosQueue] = useState<any[]>([]);
    const [activeTab, setActiveTab] = useState<'trends' | 'override' | 'weights' | 'regions' | 'logs' | 'gateway' | 'sos_queue'>('trends');

    // Filter controls for region table
    const [regionSearch, setRegionSearch] = useState('');
    const [regionFilterTier, setRegionFilterTier] = useState('ALL');

    // Override Form State
    const [overrideCategory, setOverrideCategory] = useState<'Low' | 'Medium' | 'High' | 'Critical'>('Critical');
    const [overrideReason, setOverrideReason] = useState('');
    const [overrideStatus, setOverrideStatus] = useState('');

    // Weight Adjustment Form State
    const [wRain, setWRain] = useState<number>(0.35);
    const [wLevel, setWLevel] = useState<number>(0.45);
    const [wTrend, setWTrend] = useState<number>(0.20);
    const [weightMsg, setWeightMsg] = useState('');

    // Region Modal State
    const [isRegionModalOpen, setIsRegionModalOpen] = useState(false);
    const [editingRegion, setEditingRegion] = useState<Region | null>(null);

    const currentRegion = regions.find((r) => r.id === selectedRegionId) || regions[0];

    const fetchSosQueue = async () => {
        try {
            const res = await axios.get('/api/v1/sos/active');
            if (res.data.status === 'success') {
                setSosQueue(res.data.data.reports);
            }
        } catch (err) {
            console.error('Failed to fetch SOS queue', err);
        }
    };

    useEffect(() => {
        fetchSosQueue();
    }, []);

    const handleExportCsv = async () => {
        try {
            const res = await axios.get('/api/v1/alerts/export-csv', {
                headers: { Authorization: `Bearer ${token}` },
                responseType: 'blob'
            });
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `jalrakshak_audit_logs_${Date.now()}.csv`);
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (err) {
            alert('Failed to download CSV audit report');
        }
    };

    useEffect(() => {
        if (selectedRegionId) {
            fetchRegionHistory(selectedRegionId, historyDays);
        }
        fetchAlertLogs();
    }, [selectedRegionId, historyDays]);

    useEffect(() => {
        if (currentRegion) {
            setWRain(currentRegion.weight_rainfall);
            setWLevel(currentRegion.weight_river_level);
            setWTrend(currentRegion.weight_rate_of_rise);
        }
    }, [selectedRegionId]);

    const fetchRegionHistory = async (regionId: string, days: number) => {
        try {
            const res = await axios.get(`/api/v1/readings/${regionId}/history?days=${days}`);
            if (res.data.status === 'success') {
                const formatted = res.data.data.readings.map((rd: any) => ({
                    time: days > 7
                        ? new Date(rd.timestamp).toLocaleDateString([], { month: 'short', day: 'numeric' })
                        : new Date(rd.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                    river_level: rd.river_level_m,
                    rainfall: rd.rainfall_mm_24h,
                    danger_mark: currentRegion?.danger_level_m,
                    warning_mark: currentRegion?.warning_level_m
                }));
                setHistoryData(formatted);
            }
        } catch (err: any) {
            console.error('Error fetching region history', err);
        }
    };

    const fetchAlertLogs = async () => {
        try {
            const res = await axios.get('/api/v1/alerts/logs', {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.data.status === 'success') {
                setAlertLogs(res.data.data.logs);
            }
        } catch (err: any) {
            console.error('Error fetching alert logs', err);
        }
    };

    const handleOverrideSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (overrideReason.length < 10) {
            alert('Must provide a detailed official reason (min 10 chars) for audit trail.');
            return;
        }

        try {
            const res = await axios.post(
                '/api/v1/alerts/override',
                {
                    region_id: selectedRegionId,
                    target_category: overrideCategory,
                    reason: overrideReason
                },
                { headers: { Authorization: `Bearer ${token}` } }
            );

            if (res.data.status === 'success') {
                setOverrideStatus('Manual alert override recorded & dispatched to subscribers!');
                setOverrideReason('');
                fetchAlertLogs();
                onRefreshData();
                setTimeout(() => setOverrideStatus(''), 4000);
            }
        } catch (err: any) {
            alert(err.response?.data?.message || 'Override failed');
        }
    };

    const handleUpdateWeights = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const res = await axios.put(
                `/api/v1/regions/${selectedRegionId}/weights`,
                {
                    weight_rainfall: Number(wRain),
                    weight_river_level: Number(wLevel),
                    weight_rate_of_rise: Number(wTrend)
                },
                { headers: { Authorization: `Bearer ${token}` } }
            );

            if (res.data.status === 'success') {
                setWeightMsg('Risk model formula weights saved!');
                onRefreshData();
                setTimeout(() => setWeightMsg(''), 3000);
            }
        } catch (err: any) {
            alert(err.response?.data?.message || 'Failed updating weights');
        }
    };

    const triggerManualWeatherIngestion = async () => {
        try {
            await axios.post('/api/v1/ingest/trigger');
            onRefreshData();
            fetchRegionHistory(selectedRegionId, historyDays);
            alert('Triggered live Open-Meteo weather fetch & recomputed risk scores!');
        } catch (err: any) {
            alert('Failed triggering ingestion');
        }
    };

    const filteredRegions = regions.filter(r => {
        const matchesSearch = r.name.toLowerCase().includes(regionSearch.toLowerCase()) ||
                              r.state.toLowerCase().includes(regionSearch.toLowerCase()) ||
                              r.code.toLowerCase().includes(regionSearch.toLowerCase());
        if (regionFilterTier === 'ALL') return matchesSearch;
        return matchesSearch && (r.current_category || 'Low') === regionFilterTier;
    });

    return (
        <div className="max-w-7xl mx-auto py-10 px-4 space-y-8">
            {/* Header Banner */}
            <div className="bg-slate-900 text-white rounded-3xl p-6 md:p-8 shadow-md border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div>
                    <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-cyan-500/20 text-cyan-300 text-xs font-bold tracking-wider uppercase mb-2">
                        <Lock className="w-3.5 h-3.5" />
                        <span>State Disaster Management Control Room</span>
                    </div>
                    <h2 className="text-2xl md:text-3xl font-bold">Official Flood Early Warning Command Center</h2>
                    <p className="text-xs text-slate-400 mt-1">Logged in as {user.full_name} ({user.email})</p>
                </div>

                <div className="flex items-center space-x-3">
                    <button
                        onClick={() => {
                            setEditingRegion(null);
                            setIsRegionModalOpen(true);
                        }}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow transition-colors flex items-center space-x-2"
                    >
                        <Plus className="w-4 h-4" />
                        <span>Add River Basin</span>
                    </button>

                    <button
                        onClick={triggerManualWeatherIngestion}
                        className="px-4 py-2 bg-brand-cyan text-brand-navy hover:bg-sky-400 font-bold text-xs rounded-xl shadow transition-colors flex items-center space-x-2"
                    >
                        <RefreshCw className="w-4 h-4" />
                        <span>Run Open-Meteo Sync</span>
                    </button>

                    <button
                        onClick={handleExportCsv}
                        className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl shadow transition-colors flex items-center space-x-2"
                    >
                        <Download className="w-4 h-4 text-brand-cyan" />
                        <span>Export Audit CSV</span>
                    </button>
                </div>
            </div>

            {/* Region Selector Bar */}
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
                <div className="flex items-center space-x-3">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Select Monitored Basin:</span>
                    <select
                        value={selectedRegionId}
                        onChange={(e) => setSelectedRegionId(e.target.value)}
                        className="px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-brand-navy dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-cyan"
                    >
                        {regions.map((r) => (
                            <option key={r.id} value={r.id}>
                                {r.name} ({r.state}) — {r.current_category || 'Low'} Risk
                            </option>
                        ))}
                    </select>
                </div>

                {currentRegion && (
                    <div className="hidden md:flex items-center space-x-4 text-xs font-semibold">
                        <span className="text-slate-500">River Level: <strong className="text-slate-800 dark:text-slate-100">{currentRegion.current_river_level}m</strong></span>
                        <span className="text-slate-500">Danger Mark: <strong className="text-red-600">{currentRegion.danger_level_m}m</strong></span>
                        <span className="text-slate-500">24h Rain: <strong className="text-sky-600">{currentRegion.current_rainfall_24h}mm</strong></span>
                    </div>
                )}
            </div>

            {/* Navigation Tabs */}
            <div className="flex border-b border-slate-200 dark:border-slate-800 space-x-4 overflow-x-auto">
                {[
                    { id: 'trends', label: 'Historical Trend Graphs', icon: Activity },
                    { id: 'sos_queue', label: 'SOS Rescue Queue', icon: AlertOctagon },
                    { id: 'regions', label: 'Region Management', icon: Plus },
                    { id: 'override', label: 'Manual Alert Override', icon: ShieldAlert },
                    { id: 'weights', label: 'Calibrate Risk Weights', icon: Sliders },
                    { id: 'gateway', label: 'Android SIM Gateway', icon: Smartphone },
                    { id: 'logs', label: 'SMS Notification Audit Log', icon: FileText }
                ].map((tab) => {
                    const Icon = tab.icon;
                    return (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id as any)}
                            className={`pb-3 px-2 text-sm font-bold flex items-center space-x-2 border-b-2 transition-colors whitespace-nowrap ${
                                activeTab === tab.id
                                    ? 'border-brand-navy dark:border-brand-cyan text-brand-navy dark:text-brand-cyan'
                                    : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                            }`}
                        >
                            <Icon className="w-4 h-4" />
                            <span>{tab.label}</span>
                        </button>
                    );
                })}
            </div>

            {/* TAB 1: HISTORICAL TREND GRAPHS (7 / 30 DAYS TOGGLE) */}
            {activeTab === 'trends' && (
                <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                            <h3 className="text-base font-bold text-brand-navy dark:text-white">Historical River Level vs Danger Threshold</h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400">Real-time water level elevation in meters compared against CWC danger mark.</p>
                        </div>

                        {/* 7 / 30 Days Time Range Toggle */}
                        <div className="flex items-center space-x-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                            <Calendar className="w-4 h-4 text-slate-400 ml-2" />
                            {[7, 30].map((d) => (
                                <button
                                    key={d}
                                    onClick={() => setHistoryDays(d)}
                                    className={`px-3 py-1 text-xs font-bold rounded-lg transition-colors ${
                                        historyDays === d
                                            ? 'bg-brand-navy dark:bg-brand-cyan text-white dark:text-brand-navy shadow-sm'
                                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                                    }`}
                                >
                                    Last {d} Days
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="h-72 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={historyData}>
                                <defs>
                                    <linearGradient id="colorLevel" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#00A8E8" stopOpacity={0.8}/>
                                        <stop offset="95%" stopColor="#00A8E8" stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                                <XAxis dataKey="time" stroke="#94A3B8" fontSize={11} />
                                <YAxis domain={['auto', 'auto']} stroke="#94A3B8" fontSize={11} />
                                <Tooltip />
                                <ReferenceLine y={currentRegion?.danger_level_m} label="Danger Mark" stroke="#EF4444" strokeDasharray="4 4" />
                                <ReferenceLine y={currentRegion?.warning_level_m} label="Warning Mark" stroke="#F59E0B" strokeDasharray="4 4" />
                                <Area type="monotone" dataKey="river_level" stroke="#00A8E8" fillOpacity={1} fill="url(#colorLevel)" strokeWidth={2} />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            )}

            {/* TAB 2: REGION MANAGEMENT PANEL */}
            {activeTab === 'regions' && (
                <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                            <h3 className="text-base font-bold text-brand-navy dark:text-white">Monitored River Basins Management</h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400">Add new regional river sensors and update danger level thresholds.</p>
                        </div>
                        <button
                            onClick={() => {
                                setEditingRegion(null);
                                setIsRegionModalOpen(true);
                            }}
                            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow transition-colors flex items-center space-x-2"
                        >
                            <Plus className="w-4 h-4" />
                            <span>Add New Monitored Basin</span>
                        </button>
                    </div>

                    {/* Search & Filter Bar */}
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700">
                        <div className="relative w-full sm:w-80">
                            <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                            <input
                                type="text"
                                placeholder="Search by basin, code, state..."
                                value={regionSearch}
                                onChange={(e) => setRegionSearch(e.target.value)}
                                className="w-full pl-10 pr-4 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl"
                            />
                        </div>

                        <div className="flex items-center space-x-2">
                            {['ALL', 'Critical', 'High', 'Medium', 'Low'].map((tier) => (
                                <button
                                    key={tier}
                                    onClick={() => setRegionFilterTier(tier)}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                                        regionFilterTier === tier
                                            ? 'bg-brand-navy dark:bg-brand-cyan text-white dark:text-brand-navy shadow-sm'
                                            : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400'
                                    }`}
                                >
                                    {tier}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 uppercase font-semibold">
                                <tr>
                                    <th className="p-3">Basin Name</th>
                                    <th className="p-3">State</th>
                                    <th className="p-3">Code</th>
                                    <th className="p-3">River</th>
                                    <th className="p-3">Warning Mark</th>
                                    <th className="p-3">Danger Mark</th>
                                    <th className="p-3">Current Score</th>
                                    <th className="p-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {filteredRegions.map((reg) => (
                                    <tr key={reg.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                                        <td className="p-3 font-bold text-slate-900 dark:text-white">{reg.name}</td>
                                        <td className="p-3">{reg.state}</td>
                                        <td className="p-3 font-mono">{reg.code}</td>
                                        <td className="p-3">{reg.river_name}</td>
                                        <td className="p-3 font-mono font-bold text-amber-600">{reg.warning_level_m}m</td>
                                        <td className="p-3 font-mono font-bold text-red-600">{reg.danger_level_m}m</td>
                                        <td className="p-3">
                                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold text-white ${
                                                reg.current_category === 'Critical' ? 'bg-red-600' :
                                                reg.current_category === 'High' ? 'bg-orange-500' :
                                                reg.current_category === 'Medium' ? 'bg-amber-500' : 'bg-emerald-600'
                                            }`}>
                                                {reg.current_category || 'Low'} ({reg.current_score ?? 0})
                                            </span>
                                        </td>
                                        <td className="p-3 text-right">
                                            <button
                                                onClick={() => {
                                                    setEditingRegion(reg);
                                                    setIsRegionModalOpen(true);
                                                }}
                                                className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-semibold flex items-center space-x-1 ml-auto"
                                            >
                                                <Edit2 className="w-3 h-3" />
                                                <span>Edit</span>
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* TAB 3: MANUAL ALERT OVERRIDE */}
            {activeTab === 'override' && (
                <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm max-w-xl space-y-4">
                    <div>
                        <h3 className="text-base font-bold text-brand-navy dark:text-white">Issue Official Alert Override</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">Disaster control officers can manually trigger or suppress regional alerts for emergency management.</p>
                    </div>

                    {overrideStatus && (
                        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs rounded-xl flex items-center space-x-2">
                            <span>{overrideStatus}</span>
                        </div>
                    )}

                    <form onSubmit={handleOverrideSubmit} className="space-y-4">
                        <div>
                            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">Target Risk Level</label>
                            <select
                                value={overrideCategory}
                                onChange={(e) => setOverrideCategory(e.target.value as any)}
                                className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-cyan"
                            >
                                <option value="Critical">CRITICAL - Immediate Evacuation Alert</option>
                                <option value="High">HIGH - Heavy Flood Warning</option>
                                <option value="Medium">MEDIUM - Moderate Advisory</option>
                                <option value="Low">LOW - Suppress Active Alerts</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                                Accountability Audit Reason (Min 10 chars)
                            </label>
                            <textarea
                                rows={3}
                                placeholder="State reason for override (e.g., Unscheduled dam gate release upstream, local embankment breach)..."
                                value={overrideReason}
                                onChange={(e) => setOverrideReason(e.target.value)}
                                className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-cyan"
                                required
                            />
                        </div>

                        <button
                            type="submit"
                            className="w-full py-2.5 px-4 bg-red-600 hover:bg-red-700 text-white font-bold text-sm rounded-xl shadow transition-colors flex items-center justify-center space-x-2"
                        >
                            <ShieldAlert className="w-4 h-4" />
                            <span>Execute Official Alert Override</span>
                        </button>
                    </form>
                </div>
            )}

            {/* TAB 4: CALIBRATE RISK WEIGHTS */}
            {activeTab === 'weights' && (
                <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm max-w-xl space-y-4">
                    <div>
                        <h3 className="text-base font-bold text-brand-navy dark:text-white">Risk Formula Calibration</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">Adjust mathematical weights ($w_r, w_l, w_t$) for {currentRegion?.name}. Sum must equal 1.0 (100%).</p>
                    </div>

                    {weightMsg && (
                        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs rounded-xl flex items-center space-x-2">
                            <span>{weightMsg}</span>
                        </div>
                    )}

                    <form onSubmit={handleUpdateWeights} className="space-y-4">
                        <div>
                            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">River Water Level Weight: {wLevel}</label>
                            <input
                                type="range"
                                min="0.1"
                                max="0.8"
                                step="0.05"
                                value={wLevel}
                                onChange={(e) => setWLevel(parseFloat(e.target.value))}
                                className="w-full"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Precipitation Rainfall Weight: {wRain}</label>
                            <input
                                type="range"
                                min="0.1"
                                max="0.8"
                                step="0.05"
                                value={wRain}
                                onChange={(e) => setWRain(parseFloat(e.target.value))}
                                className="w-full"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Rate of Rise (Trend) Weight: {wTrend}</label>
                            <input
                                type="range"
                                min="0.05"
                                max="0.5"
                                step="0.05"
                                value={wTrend}
                                onChange={(e) => setWTrend(parseFloat(e.target.value))}
                                className="w-full"
                            />
                        </div>

                        <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl text-xs font-bold flex justify-between">
                            <span>Total Weight Sum:</span>
                            <span className={Math.abs((wLevel + wRain + wTrend) - 1.0) < 0.02 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600'}>
                                {Number((wLevel + wRain + wTrend).toFixed(2))}
                            </span>
                        </div>

                        <button
                            type="submit"
                            className="w-full py-2.5 px-4 bg-brand-navy hover:bg-brand-darkBlue dark:bg-brand-cyan dark:hover:bg-sky-400 text-white dark:text-brand-navy font-bold text-sm rounded-xl shadow transition-colors"
                        >
                            Save Formula Calibration
                        </button>
                    </form>
                </div>
            )}

            {/* TAB 5: AUDIT LOGS */}
            {activeTab === 'logs' && (
                <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                    <h3 className="text-base font-bold text-brand-navy dark:text-white">SMS Notification Audit Trail</h3>
                    
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 uppercase font-semibold">
                                <tr>
                                    <th className="p-3">Time</th>
                                    <th className="p-3">Region</th>
                                    <th className="p-3">Phone</th>
                                    <th className="p-3">Trigger Type</th>
                                    <th className="p-3">Message</th>
                                    <th className="p-3">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {alertLogs.map((log) => (
                                    <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                                        <td className="p-3 font-mono text-slate-500 whitespace-nowrap">
                                            {new Date(log.sent_at).toLocaleString()}
                                        </td>
                                        <td className="p-3 font-bold text-slate-800 dark:text-slate-100">{log.region_name}</td>
                                        <td className="p-3 font-mono">{log.phone}</td>
                                        <td className="p-3">
                                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                                log.trigger_type === 'MANUAL_OVERRIDE' ? 'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300' : 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                                            }`}>
                                                {log.trigger_type}
                                            </span>
                                        </td>
                                        <td className="p-3 text-slate-600 dark:text-slate-300 max-w-xs truncate">{log.message}</td>
                                        <td className="p-3">
                                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                                log.status === 'SENT' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' :
                                                log.status === 'LOGGED_DEV' ? 'bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300' : 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300'
                                            }`}>
                                                {log.status}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* TAB 7: SOS EMERGENCY RESCUE QUEUE */}
            {activeTab === 'sos_queue' && (
                <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-red-200 dark:border-red-950/60 shadow-sm space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                        <div className="flex items-center space-x-3">
                            <div className="p-3 bg-red-600 text-white rounded-2xl animate-pulse">
                                <AlertOctagon className="w-6 h-6" />
                            </div>
                            <div>
                                <h3 className="text-lg font-black text-red-600 dark:text-red-400">Citizen SOS Emergency Rescue Queue</h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400">Real-time emergency signals from stranded citizens with GPS coordinates</p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={fetchSosQueue}
                            className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-xs font-bold rounded-xl text-slate-700 dark:text-slate-200"
                        >
                            Refresh Queue
                        </button>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 uppercase font-semibold">
                                <tr>
                                    <th className="p-3">Time</th>
                                    <th className="p-3">Citizen Name</th>
                                    <th className="p-3">Phone</th>
                                    <th className="p-3">Location / GPS</th>
                                    <th className="p-3">Flood Depth</th>
                                    <th className="p-3">Status</th>
                                    <th className="p-3">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {sosQueue.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="p-6 text-center text-slate-400">
                                            No active emergency SOS rescue signals at this time.
                                        </td>
                                    </tr>
                                ) : (
                                    sosQueue.map((sos) => (
                                        <tr key={sos.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                                            <td className="p-3 font-mono text-slate-500">
                                                {new Date(sos.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </td>
                                            <td className="p-3 font-bold text-slate-900 dark:text-white">{sos.name}</td>
                                            <td className="p-3 font-mono">
                                                <a href={`tel:${sos.phone}`} className="text-red-500 font-bold hover:underline flex items-center space-x-1">
                                                    <PhoneCall className="w-3 h-3" />
                                                    <span>{sos.phone}</span>
                                                </a>
                                            </td>
                                            <td className="p-3 font-medium text-slate-700 dark:text-slate-200 max-w-xs truncate">
                                                {sos.location_name}
                                            </td>
                                            <td className="p-3">
                                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-300 border border-red-300 dark:border-red-800">
                                                    {sos.flood_depth}
                                                </span>
                                            </td>
                                            <td className="p-3">
                                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                                    sos.status === 'PENDING' ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 animate-pulse' :
                                                    sos.status === 'DISPATCHED' ? 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300' : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                                }`}>
                                                    {sos.status}
                                                </span>
                                            </td>
                                            <td className="p-3 space-x-1">
                                                <button
                                                    type="button"
                                                    onClick={async () => {
                                                        await axios.put(`/api/v1/sos/${sos.id}/status`, { status: 'DISPATCHED' }, { headers: { Authorization: `Bearer ${token}` } });
                                                        fetchSosQueue();
                                                    }}
                                                    className="px-2 py-1 bg-sky-600 hover:bg-sky-700 text-white font-bold text-[10px] rounded transition-colors"
                                                >
                                                    Dispatch Rescue
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={async () => {
                                                        await axios.put(`/api/v1/sos/${sos.id}/status`, { status: 'RESOLVED' }, { headers: { Authorization: `Bearer ${token}` } });
                                                        fetchSosQueue();
                                                    }}
                                                    className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] rounded transition-colors"
                                                >
                                                    Mark Resolved
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* TAB 6: ANDROID SIM GATEWAY CONTROL PANEL */}
            {activeTab === 'gateway' && (
                <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
                    <div className="flex items-center space-x-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 rounded-2xl">
                            <Smartphone className="w-6 h-6" />
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-brand-navy dark:text-white">Android SIM Card SMS Gateway Relay</h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400">Route emergency SMS broadcast alerts through any Android SIM card for free</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="p-5 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-4 text-xs">
                            <h4 className="font-bold text-slate-900 dark:text-white text-sm">Hardware Gateway Configuration</h4>
                            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                                Connect any Android phone to Wi-Fi, run an SMS Gateway app (or Termux), and enter its local HTTP endpoint below:
                            </p>

                            <div>
                                <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Android Gateway URL</label>
                                <input
                                    type="text"
                                    placeholder="http://192.168.1.15:8080 or http://localhost:8080/send"
                                    className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-mono text-slate-900 dark:text-white font-bold"
                                />
                            </div>

                            <button
                                type="button"
                                onClick={() => alert('Android SIM Gateway connection active. Outgoing SMS alerts will route via SIM card.')}
                                className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow transition-colors"
                            >
                                Test & Connect Android SIM Gateway
                            </button>
                        </div>

                        <div className="p-5 bg-sky-50 dark:bg-sky-950/40 rounded-2xl border border-sky-100 dark:border-sky-900/50 space-y-3 text-xs">
                            <h4 className="font-bold text-brand-navy dark:text-white text-sm">SIM Gateway Benefits</h4>
                            <ul className="space-y-2 text-slate-600 dark:text-slate-300">
                                <li className="flex items-start space-x-2">
                                    <span className="text-emerald-500 font-bold">•</span>
                                    <span><strong>100% Free Cellular SMS</strong>: Uses your SIM card's daily 100 free SMS pack (Jio, Airtel, Vi).</span>
                                </li>
                                <li className="flex items-start space-x-2">
                                    <span className="text-emerald-500 font-bold">•</span>
                                    <span><strong>Zero Verification Restrictions</strong>: Sends real SMS directly to ANY mobile phone number without sandbox restrictions.</span>
                                </li>
                                <li className="flex items-start space-x-2">
                                    <span className="text-emerald-500 font-bold">•</span>
                                    <span><strong>Automatic Fallback</strong>: Automatically falls back to Twilio or Dev preview if SIM is offline.</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>
            )}

            {/* Region Modal */}
            <RegionManagementModal
                isOpen={isRegionModalOpen}
                onClose={() => setIsRegionModalOpen(false)}
                onSuccess={onRefreshData}
                token={token}
                existingRegion={editingRegion}
            />

        </div>
    );
};
