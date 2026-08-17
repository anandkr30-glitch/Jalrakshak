import React, { useState } from 'react';
import { HelpCircle, X, Shield, Calculator, CheckCircle2, Waves, Droplet, TrendingUp } from 'lucide-react';
import { RiskEngine } from '../../../../server/src/services/riskEngine'; // Wait, let's write client-side RiskEngine calculator helper

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export const HowRiskScoreWorksModal: React.FC<ModalProps> = ({ isOpen, onClose }) => {
    // Interactive Test Calculator state
    const [testRainfall24h, setTestRainfall24h] = useState<number>(85);
    const [testRainfall6h, setTestRainfall6h] = useState<number>(30);
    const [testRiverLevel, setTestRiverLevel] = useState<number>(49.2);
    const [testWarningLevel, setTestWarningLevel] = useState<number>(48.5);
    const [testDangerLevel, setTestDangerLevel] = useState<number>(49.68);
    const [testPrevLevel, setTestPrevLevel] = useState<number>(48.8);

    if (!isOpen) return null;

    // Client-side calculator calculation matching backend RiskEngine
    const deltaMeters = Number((testRiverLevel - testPrevLevel).toFixed(2));
    
    // Level score
    let levelScore = 0;
    if (testRiverLevel <= testWarningLevel) {
        levelScore = (testRiverLevel / testWarningLevel) * 45;
    } else if (testRiverLevel <= testDangerLevel) {
        const ratio = (testRiverLevel - testWarningLevel) / (testDangerLevel - testWarningLevel);
        levelScore = 45 + ratio * 35;
    } else {
        const excess = testRiverLevel - testDangerLevel;
        levelScore = 80 + Math.min(20, (excess / 1.5) * 20);
    }

    // Rainfall score
    const rain24Score = Math.min(100, (testRainfall24h / 150) * 100);
    const rain6Score = Math.min(100, (testRainfall6h / 50) * 100);
    const rainScore = Math.min(100, rain24Score * 0.65 + rain6Score * 0.35);

    // Trend score
    const trendScore = deltaMeters > 0 ? Math.min(100, (deltaMeters / 0.3) * 100) : 0;

    // Weighted total (0.45 level, 0.35 rain, 0.20 trend)
    const rawTotal = 0.45 * levelScore + 0.35 * rainScore + 0.20 * trendScore;
    const finalScore = Math.min(100, Math.max(0, Math.round(rawTotal)));

    let category: 'Low' | 'Medium' | 'High' | 'Critical' = 'Low';
    let badgeBg = 'bg-emerald-600';
    if (finalScore >= 75) {
        category = 'Critical';
        badgeBg = 'bg-red-600';
    } else if (finalScore >= 50) {
        category = 'High';
        badgeBg = 'bg-orange-500';
    } else if (finalScore >= 25) {
        category = 'Medium';
        badgeBg = 'bg-amber-500';
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/75 backdrop-blur-md overflow-y-auto">
            <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-3xl max-w-3xl w-full p-6 md:p-8 shadow-2xl border border-slate-200 dark:border-slate-800 relative my-8 animate-in fade-in zoom-in-95 duration-200">
                <button
                    onClick={onClose}
                    className="absolute top-5 right-5 p-2 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                    <X className="w-6 h-6" />
                </button>

                <div className="flex items-center space-x-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                    <div className="p-3 bg-brand-cyan/10 text-brand-cyan rounded-2xl">
                        <HelpCircle className="w-7 h-7" />
                    </div>
                    <div>
                        <span className="text-xs font-bold text-brand-cyan uppercase tracking-wider">Auditable Transparency</span>
                        <h2 className="text-xl md:text-2xl font-bold">How the JalRakshak Risk Score Works</h2>
                    </div>
                </div>

                <div className="mt-6 space-y-6 max-h-[65vh] overflow-y-auto pr-2 text-xs md:text-sm">
                    {/* Mathematical Formula Explanation */}
                    <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-3">
                        <h3 className="text-base font-bold text-brand-navy dark:text-white flex items-center space-x-2">
                            <Shield className="w-5 h-5 text-brand-cyan" />
                            <span>Dynamic Risk Model Formula</span>
                        </h3>
                        <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                            JalRakshak uses a deterministic mathematical formula. The risk score (0 to 100) is computed from three physical measurements weighted per river basin:
                        </p>

                        <div className="p-3 bg-slate-900 text-white rounded-xl font-mono text-center overflow-x-auto my-2 border border-slate-700">
                            Score = (w_level × S_level) + (w_rainfall × S_rainfall) + (w_trend × S_trend)
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
                            <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700">
                                <p className="font-bold text-brand-cyan flex items-center space-x-1">
                                    <Waves className="w-4 h-4" />
                                    <span>1. River Level (45%)</span>
                                </p>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                                    Water level relative to CWC warning & danger thresholds.
                                </p>
                            </div>

                            <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700">
                                <p className="font-bold text-sky-500 flex items-center space-x-1">
                                    <Droplet className="w-4 h-4" />
                                    <span>2. Rainfall (35%)</span>
                                </p>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                                    Open-Meteo 24-hour total and 6-hour deluge intensity.
                                </p>
                            </div>

                            <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700">
                                <p className="font-bold text-emerald-500 flex items-center space-x-1">
                                    <TrendingUp className="w-4 h-4" />
                                    <span>3. Rate of Rise (20%)</span>
                                </p>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                                    Speed of water elevation rise over the past 3 hours.
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Risk Tiers */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl text-center">
                            <span className="px-2 py-0.5 bg-emerald-600 text-white font-bold text-xs rounded">0 - 25</span>
                            <p className="font-bold text-emerald-800 dark:text-emerald-300 mt-1">LOW</p>
                            <p className="text-[10px] text-emerald-700 dark:text-emerald-400 mt-0.5">Normal Water Flow</p>
                        </div>
                        <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl text-center">
                            <span className="px-2 py-0.5 bg-amber-500 text-white font-bold text-xs rounded">26 - 50</span>
                            <p className="font-bold text-amber-800 dark:text-amber-300 mt-1">MEDIUM</p>
                            <p className="text-[10px] text-amber-700 dark:text-amber-400 mt-0.5">Elevated Advisory</p>
                        </div>
                        <div className="p-3 bg-orange-50 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-800 rounded-xl text-center">
                            <span className="px-2 py-0.5 bg-orange-500 text-white font-bold text-xs rounded">51 - 75</span>
                            <p className="font-bold text-orange-800 dark:text-orange-300 mt-1">HIGH</p>
                            <p className="text-[10px] text-orange-700 dark:text-orange-400 mt-0.5">Heavy Warning</p>
                        </div>
                        <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl text-center">
                            <span className="px-2 py-0.5 bg-red-600 text-white font-bold text-xs rounded">76 - 100</span>
                            <p className="font-bold text-red-800 dark:text-red-300 mt-1">CRITICAL</p>
                            <p className="text-[10px] text-red-700 dark:text-red-400 mt-0.5">Evacuate Immediately</p>
                        </div>
                    </div>

                    {/* Interactive Proof Calculator */}
                    <div className="p-5 bg-white dark:bg-slate-800/80 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm space-y-4">
                        <h3 className="text-base font-bold text-brand-navy dark:text-white flex items-center space-x-2">
                            <Calculator className="w-5 h-5 text-brand-cyan" />
                            <span>Interactive Model Calculator Proof</span>
                        </h3>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">River Level (m)</label>
                                <input
                                    type="number"
                                    step="0.1"
                                    value={testRiverLevel}
                                    onChange={(e) => setTestRiverLevel(parseFloat(e.target.value) || 0)}
                                    className="w-full px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono font-bold"
                                />
                                <p className="text-[10px] text-slate-400 mt-0.5">Danger Mark: {testDangerLevel}m</p>
                            </div>

                            <div>
                                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">24h Rainfall (mm)</label>
                                <input
                                    type="number"
                                    value={testRainfall24h}
                                    onChange={(e) => setTestRainfall24h(parseFloat(e.target.value) || 0)}
                                    className="w-full px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono font-bold"
                                />
                            </div>

                            <div>
                                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Previous River Level (3h ago)</label>
                                <input
                                    type="number"
                                    step="0.1"
                                    value={testPrevLevel}
                                    onChange={(e) => setTestPrevLevel(parseFloat(e.target.value) || 0)}
                                    className="w-full px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono font-bold"
                                />
                                <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold mt-0.5">
                                    Rate of Rise: {deltaMeters > 0 ? `+${deltaMeters}` : deltaMeters}m
                                </p>
                            </div>
                        </div>

                        {/* Calculated Output Result */}
                        <div className="p-4 bg-slate-900 text-white rounded-xl flex items-center justify-between">
                            <div>
                                <p className="text-xs text-slate-400 font-medium">Computed Audit Output</p>
                                <div className="flex items-center space-x-3 mt-1">
                                    <span className="text-2xl font-black font-mono text-brand-cyan">{finalScore} / 100</span>
                                    <span className={`px-2.5 py-0.5 rounded text-xs font-bold ${badgeBg}`}>
                                        {category} Risk
                                    </span>
                                </div>
                            </div>

                            <div className="text-right text-[11px] text-slate-300 font-mono space-y-0.5 hidden sm:block">
                                <p>Level Component: {Math.round(levelScore)} pt</p>
                                <p>Rain Component: {Math.round(rainScore)} pt</p>
                                <p>Trend Component: {Math.round(trendScore)} pt</p>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end">
                    <button
                        onClick={onClose}
                        className="px-6 py-2 bg-brand-navy text-white dark:bg-brand-cyan dark:text-brand-navy font-bold text-xs rounded-xl shadow transition-colors"
                    >
                        Close Explanation
                    </button>
                </div>
            </div>
        </div>
    );
};
