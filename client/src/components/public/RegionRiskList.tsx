import React, { useState } from 'react';
import { Search, Waves, Droplet, Bell, TrendingUp, HelpCircle } from 'lucide-react';
import { t, LanguageCode } from '../../utils/i18n';

interface Region {
    id: string;
    name: string;
    state: string;
    code: string;
    river_name: string;
    warning_level_m: number;
    danger_level_m: number;
    current_score: number | null;
    current_category: 'Low' | 'Medium' | 'High' | 'Critical' | null;
    current_river_level: number | null;
    current_rainfall_24h: number | null;
    subscriber_count?: number;
    rate_of_rise_m?: number;
}

interface RegionRiskListProps {
    regions: Region[];
    lang?: LanguageCode;
    onSelectRegionForAlerts: (regionId: string) => void;
    onOpenHowItWorks: () => void;
}

export const RegionRiskList: React.FC<RegionRiskListProps> = ({
    regions,
    lang = 'en',
    onSelectRegionForAlerts,
    onOpenHowItWorks
}) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [filterCategory, setFilterCategory] = useState<string>('ALL');

    const filtered = regions.filter((r) => {
        const matchesSearch = r.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                              r.state.toLowerCase().includes(searchTerm.toLowerCase()) ||
                              r.river_name.toLowerCase().includes(searchTerm.toLowerCase());

        if (filterCategory === 'ALL') return matchesSearch;
        return matchesSearch && (r.current_category || 'Low') === filterCategory;
    });

    return (
        <div className="w-full space-y-6">
            {/* Search & Filter Controls */}
            <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                {/* Search Bar */}
                <div className="relative w-full md:w-96">
                    <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Search by district, river, or state..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-cyan/50 text-slate-800 dark:text-slate-100 placeholder-slate-400"
                    />
                </div>

                {/* Filter Tabs & How it Works button */}
                <div className="flex items-center space-x-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
                    {['ALL', 'Critical', 'High', 'Medium', 'Low'].map((cat) => (
                        <button
                            key={cat}
                            onClick={() => setFilterCategory(cat)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                                filterCategory === cat
                                    ? 'bg-brand-navy dark:bg-brand-cyan text-white dark:text-brand-navy shadow-sm'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                            }`}
                        >
                            {cat === 'ALL' ? 'All Regions' : cat}
                        </button>
                    ))}

                    <button
                        onClick={onOpenHowItWorks}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold bg-sky-50 dark:bg-sky-950/60 text-brand-cyan border border-sky-200 dark:border-sky-800 hover:bg-sky-100 transition-colors flex items-center space-x-1 whitespace-nowrap"
                    >
                        <HelpCircle className="w-3.5 h-3.5" />
                        <span>{t('why_this_score', lang)}</span>
                    </button>
                </div>
            </div>

            {/* Regions Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filtered.map((region) => {
                    const category = region.current_category || 'Low';
                    const score = region.current_score ?? 0;
                    const riverLevel = region.current_river_level ?? 0;
                    const rateOfRise = region.rate_of_rise_m ?? 0;

                    let badgeBg = 'bg-emerald-600';
                    let borderAccent = 'border-l-emerald-500';

                    if (category === 'Medium') {
                        badgeBg = 'bg-amber-500';
                        borderAccent = 'border-l-amber-500';
                    } else if (category === 'High') {
                        badgeBg = 'bg-orange-500';
                        borderAccent = 'border-l-orange-500';
                    } else if (category === 'Critical') {
                        badgeBg = 'bg-red-600';
                        borderAccent = 'border-l-red-600';
                    }

                    return (
                        <div
                            key={region.id}
                            className={`bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 border-l-4 ${borderAccent} shadow-sm hover:shadow-md transition-shadow p-5 flex flex-col justify-between`}
                        >
                            <div>
                                <div className="flex items-start justify-between">
                                    <div>
                                        <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">{region.state}</span>
                                        <h4 className="text-lg font-bold text-brand-navy dark:text-white leading-snug">{region.name}</h4>
                                    </div>
                                    <span className={`px-2.5 py-1 rounded-md text-xs font-bold text-white shadow-sm ${badgeBg}`}>
                                        {category} ({score}/100)
                                    </span>
                                </div>

                                <div className="mt-4 grid grid-cols-2 gap-3 text-xs bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                                    <div>
                                        <p className="text-slate-400 font-medium flex items-center space-x-1">
                                            <Waves className="w-3.5 h-3.5 text-brand-cyan" />
                                            <span>{region.river_name} River</span>
                                        </p>
                                        <p className="text-sm font-bold text-slate-800 dark:text-slate-100 mt-0.5">{riverLevel} m</p>
                                        <p className="text-[10px] text-slate-400">{t('danger_mark', lang)}: {region.danger_level_m}m</p>
                                    </div>
                                    <div>
                                        <p className="text-slate-400 font-medium flex items-center space-x-1">
                                            <Droplet className="w-3.5 h-3.5 text-sky-500" />
                                            <span>{t('precip_24h', lang)}</span>
                                        </p>
                                        <p className="text-sm font-bold text-slate-800 dark:text-slate-100 mt-0.5">{region.current_rainfall_24h ?? 0} mm</p>
                                        <p className="text-[10px] text-slate-400">Precipitation</p>
                                    </div>
                                </div>

                                {/* RATE OF RISE INDICATOR */}
                                <div className="mt-3 p-2.5 bg-sky-50/80 dark:bg-sky-950/40 rounded-xl border border-sky-100 dark:border-sky-900/50 flex items-center justify-between text-xs">
                                    <span className="text-slate-500 dark:text-slate-400 font-medium flex items-center space-x-1">
                                        <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
                                        <span>{t('rate_of_rise', lang)}:</span>
                                    </span>
                                    <span className={`font-mono font-bold ${rateOfRise > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-600 dark:text-slate-300'}`}>
                                        {rateOfRise > 0 ? `+${rateOfRise}m in last 3h` : `${rateOfRise}m (Stable)`}
                                    </span>
                                </div>
                            </div>

                            <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                                <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                                    {region.subscriber_count ?? 0} {t('subscribers_active', lang)}
                                </span>
                                <button
                                    onClick={() => onSelectRegionForAlerts(region.id)}
                                    className="px-3 py-1.5 bg-brand-navy hover:bg-brand-darkBlue dark:bg-brand-cyan dark:hover:bg-sky-400 text-white dark:text-brand-navy text-xs font-semibold rounded-xl shadow-sm transition-colors flex items-center space-x-1.5"
                                >
                                    <Bell className="w-3.5 h-3.5 text-amber-300 dark:text-brand-navy" />
                                    <span>{t('get_sms_alerts', lang)}</span>
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};
