import React, { useState } from 'react';
import { X, MapPin, Plus, Edit2, AlertCircle, CheckCircle2 } from 'lucide-react';
import axios from 'axios';

interface RegionManagementModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    token: string;
    existingRegion?: any | null;
}

export const RegionManagementModal: React.FC<RegionManagementModalProps> = ({
    isOpen,
    onClose,
    onSuccess,
    token,
    existingRegion = null
}) => {
    const isEdit = !!existingRegion;

    const [name, setName] = useState(existingRegion?.name || '');
    const [state, setState] = useState(existingRegion?.state || '');
    const [code, setCode] = useState(existingRegion?.code || '');
    const [latitude, setLatitude] = useState(existingRegion?.latitude || 20.0);
    const [longitude, setLongitude] = useState(existingRegion?.longitude || 78.0);
    const [riverName, setRiverName] = useState(existingRegion?.river_name || '');
    const [warningLevel, setWarningLevel] = useState(existingRegion?.warning_level_m || 10.0);
    const [dangerLevel, setDangerLevel] = useState(existingRegion?.danger_level_m || 12.0);

    const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
    const [msg, setMsg] = useState('');

    if (!isOpen) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setStatus('loading');
        setMsg('');

        try {
            if (isEdit) {
                await axios.put(
                    `/api/v1/regions/${existingRegion.id}`,
                    {
                        name,
                        state,
                        river_name: riverName,
                        warning_level_m: Number(warningLevel),
                        danger_level_m: Number(dangerLevel)
                    },
                    { headers: { Authorization: `Bearer ${token}` } }
                );
                setMsg('Region details updated successfully');
            } else {
                await axios.post(
                    '/api/v1/regions',
                    {
                        name,
                        state,
                        code,
                        latitude: Number(latitude),
                        longitude: Number(longitude),
                        river_name: riverName,
                        warning_level_m: Number(warningLevel),
                        danger_level_m: Number(dangerLevel)
                    },
                    { headers: { Authorization: `Bearer ${token}` } }
                );
                setMsg('New monitored river basin created');
            }

            setStatus('success');
            onSuccess();
            setTimeout(() => {
                onClose();
            }, 1500);
        } catch (err: any) {
            setStatus('error');
            setMsg(err.response?.data?.message || 'Operation failed');
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/75 backdrop-blur-sm">
            <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-3xl max-w-lg w-full p-6 md:p-8 shadow-2xl border border-slate-200 dark:border-slate-800 relative animate-in fade-in zoom-in-95 duration-200">
                <button
                    onClick={onClose}
                    className="absolute top-5 right-5 p-2 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                    <X className="w-5 h-5" />
                </button>

                <div className="flex items-center space-x-3 mb-6">
                    <div className="p-3 bg-cyan-50 dark:bg-cyan-950/50 text-brand-cyan rounded-2xl">
                        <MapPin className="w-6 h-6" />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold">{isEdit ? 'Edit Monitored Basin' : 'Add Monitored River Basin'}</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">Configure CWC warning/danger marks & location</p>
                    </div>
                </div>

                {status === 'error' && (
                    <div className="mb-4 p-3 bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs rounded-xl flex items-center space-x-2">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{msg}</span>
                    </div>
                )}

                {status === 'success' && (
                    <div className="mb-4 p-3 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs rounded-xl flex items-center space-x-2">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>{msg}</span>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Region Name</label>
                            <input
                                type="text"
                                placeholder="Guwahati (Brahmaputra)"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                                required
                            />
                        </div>

                        <div>
                            <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">State</label>
                            <input
                                type="text"
                                placeholder="Assam"
                                value={state}
                                onChange={(e) => setState(e.target.value)}
                                className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                                required
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Region Code</label>
                            <input
                                type="text"
                                placeholder="AS-GHY-01"
                                value={code}
                                disabled={isEdit}
                                onChange={(e) => setCode(e.target.value)}
                                className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono uppercase"
                                required
                            />
                        </div>

                        <div>
                            <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">River Name</label>
                            <input
                                type="text"
                                placeholder="Brahmaputra"
                                value={riverName}
                                onChange={(e) => setRiverName(e.target.value)}
                                className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                                required
                            />
                        </div>
                    </div>

                    {!isEdit && (
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Latitude</label>
                                <input
                                    type="number"
                                    step="0.0001"
                                    value={latitude}
                                    onChange={(e) => setLatitude(parseFloat(e.target.value))}
                                    className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono"
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Longitude</label>
                                <input
                                    type="number"
                                    step="0.0001"
                                    value={longitude}
                                    onChange={(e) => setLongitude(parseFloat(e.target.value))}
                                    className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono"
                                    required
                                />
                            </div>
                        </div>
                    )}

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-[11px] font-bold text-amber-600 dark:text-amber-400 uppercase mb-1">Warning Level (m)</label>
                            <input
                                type="number"
                                step="0.1"
                                value={warningLevel}
                                onChange={(e) => setWarningLevel(parseFloat(e.target.value))}
                                className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono font-bold"
                                required
                            />
                        </div>

                        <div>
                            <label className="block text-[11px] font-bold text-red-600 dark:text-red-400 uppercase mb-1">Danger Level (m)</label>
                            <input
                                type="number"
                                step="0.1"
                                value={dangerLevel}
                                onChange={(e) => setDangerLevel(parseFloat(e.target.value))}
                                className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono font-bold"
                                required
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={status === 'loading'}
                        className="w-full py-2.5 px-4 bg-brand-navy hover:bg-brand-darkBlue dark:bg-brand-cyan dark:hover:bg-sky-400 text-white dark:text-brand-navy font-bold text-xs rounded-xl shadow transition-colors"
                    >
                        {status === 'loading' ? 'Saving...' : isEdit ? 'Update Basin Details' : 'Create River Basin'}
                    </button>
                </form>
            </div>
        </div>
    );
};
