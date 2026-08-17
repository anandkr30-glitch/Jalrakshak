import React, { useState, useEffect } from 'react';
import { Package, X, CheckSquare, Square, Shield, PhoneCall, Zap, Droplet, AlertTriangle } from 'lucide-react';

interface EmergencyKitModalProps {
    isOpen: boolean;
    onClose: () => void;
}

const KIT_ITEMS = [
    { id: 'water', label: 'Drinking Water (1 Gallon / 4 Liters per person per day)', category: 'Essentials' },
    { id: 'food', label: '72-Hour Supply of Non-Perishable Dry Food / Energy Bars', category: 'Essentials' },
    { id: 'flashlight', label: 'Waterproof LED Flashlight & Extra Batteries', category: 'Supplies' },
    { id: 'powerbank', label: 'Fully Charged Mobile Power Bank & Charging Cables', category: 'Supplies' },
    { id: 'firstaid', label: 'First Aid Kit (Bandages, Antiseptic, Gauze, Pain Relievers)', category: 'Medical' },
    { id: 'meds', label: '7-Day Prescription Medications & Medical Records', category: 'Medical' },
    { id: 'documents', label: 'Waterproof Pouch with Aadhaar / ID, Cash & Insurance', category: 'Documents' },
    { id: 'whistle', label: 'Emergency Signal Whistle (to signal rescue teams)', category: 'Safety' },
    { id: 'sanitizer', label: 'Water Purification Tablets & Hand Sanitizer', category: 'Safety' }
];

export const EmergencyKitModal: React.FC<EmergencyKitModalProps> = ({ isOpen, onClose }) => {
    const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>(() => {
        try {
            const saved = localStorage.getItem('jalrakshak_emergency_kit');
            return saved ? JSON.parse(saved) : {};
        } catch {
            return {};
        }
    });

    useEffect(() => {
        try {
            localStorage.setItem('jalrakshak_emergency_kit', JSON.stringify(checkedItems));
        } catch (e) {
            console.error('Failed to save emergency kit progress', e);
        }
    }, [checkedItems]);

    if (!isOpen) return null;

    const toggleItem = (id: string) => {
        setCheckedItems((prev) => ({
            ...prev,
            [id]: !prev[id]
        }));
    };

    const completedCount = KIT_ITEMS.filter((item) => checkedItems[item.id]).length;
    const progressPct = Math.round((completedCount / KIT_ITEMS.length) * 100);

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md overflow-y-auto">
            <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 relative animate-in fade-in zoom-in-95 duration-200 my-6">
                
                {/* Close Button */}
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                    <X className="w-5 h-5" />
                </button>

                {/* Header */}
                <div className="flex items-center space-x-3 mb-4 border-b border-slate-100 dark:border-slate-800 pb-3">
                    <div className="p-3 bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 rounded-2xl border border-amber-200 dark:border-amber-900/50">
                        <Package className="w-6 h-6" />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-brand-navy dark:text-white">72-Hour Disaster Preparedness Survival Kit</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">Interactive Checklist & Offline Flood Safety Rules</p>
                    </div>
                </div>

                {/* Progress Bar */}
                <div className="bg-slate-100 dark:bg-slate-800 p-3 rounded-2xl mb-4 border border-slate-200 dark:border-slate-700">
                    <div className="flex justify-between items-center text-xs font-bold mb-1.5">
                        <span className="text-slate-700 dark:text-slate-200">Kit Readiness Progress:</span>
                        <span className="text-brand-cyan">{completedCount} of {KIT_ITEMS.length} Items ({progressPct}%)</span>
                    </div>
                    <div className="w-full bg-slate-200 dark:bg-slate-700 h-2.5 rounded-full overflow-hidden">
                        <div
                            className="bg-emerald-500 h-full transition-all duration-300 rounded-full"
                            style={{ width: `${progressPct}%` }}
                        />
                    </div>
                </div>

                {/* Checklist */}
                <div className="space-y-2 max-h-[45vh] overflow-y-auto pr-1">
                    {KIT_ITEMS.map((item) => {
                        const isChecked = !!checkedItems[item.id];
                        return (
                            <div
                                key={item.id}
                                onClick={() => toggleItem(item.id)}
                                className={`p-3 rounded-xl border text-xs cursor-pointer flex items-center justify-between transition-all ${
                                    isChecked
                                        ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 font-semibold'
                                        : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-brand-cyan'
                                }`}
                            >
                                <div className="flex items-center space-x-2.5">
                                    {isChecked ? (
                                        <CheckSquare className="w-4 h-4 text-emerald-500 shrink-0" />
                                    ) : (
                                        <Square className="w-4 h-4 text-slate-400 shrink-0" />
                                    )}
                                    <span>{item.label}</span>
                                </div>
                                <span className="px-2 py-0.5 rounded text-[10px] uppercase font-bold bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 shrink-0">
                                    {item.category}
                                </span>
                            </div>
                        );
                    })}
                </div>

                {/* Survival Guidelines */}
                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-2 text-[11px]">
                    <div className="p-2.5 bg-red-50 dark:bg-red-950/30 rounded-xl border border-red-200 dark:border-red-900/50 flex items-center space-x-2">
                        <Zap className="w-4 h-4 text-red-500 shrink-0" />
                        <span><strong>Turn Off Power</strong>: Switch off main electrical breaker & LPG gas before evacuating.</span>
                    </div>

                    <div className="p-2.5 bg-sky-50 dark:bg-sky-950/30 rounded-xl border border-sky-200 dark:border-sky-900/50 flex items-center space-x-2">
                        <Droplet className="w-4 h-4 text-sky-500 shrink-0" />
                        <span><strong>Avoid Flood Water</strong>: Never walk or drive through moving flood water.</span>
                    </div>
                </div>

            </div>
        </div>
    );
};
