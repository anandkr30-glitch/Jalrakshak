import React from 'react';
import { PhoneCall, ExternalLink, ShieldCheck, Home, MapPin, Building2 } from 'lucide-react';

interface ResourceData {
    national_helplines: Array<{ name: string; number: string; description: string }>;
    state_control_rooms: Array<{ state: string; number: string; authority: string }>;
    relief_shelters: Array<{ region_id: string; name: string; capacity: number; address: string; contact: string }>;
}

interface GovernmentResourcesProps {
    resources: ResourceData | null;
}

export const GovernmentResources: React.FC<GovernmentResourcesProps> = ({ resources }) => {
    return (
        <section id="resources-section" className="w-full bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-white py-16 px-4 border-t border-slate-200 dark:border-slate-800 transition-colors">
            <div className="max-w-7xl mx-auto space-y-12">
                
                {/* Section Header */}
                <div className="flex flex-col md:flex-row md:items-end justify-between border-b border-slate-200 dark:border-slate-800 pb-6">
                    <div>
                        <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-red-100 dark:bg-red-500/10 text-red-600 dark:text-red-400 text-xs font-bold tracking-wider uppercase mb-3 border border-red-200 dark:border-red-900">
                            <PhoneCall className="w-3.5 h-3.5" />
                            <span>Government Disaster Response Network</span>
                        </div>
                        <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-brand-navy dark:text-white">
                            Emergency Helplines & Relief Shelters
                        </h2>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 max-w-md mt-2 md:mt-0 font-medium">
                        Official 24x7 control rooms, National Disaster Management Authority (NDMA) links, Central Water Commission feeds, and verified local shelters.
                    </p>
                </div>

                {/* 1. National Emergency Helplines Cards */}
                <div>
                    <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-4 flex items-center space-x-2">
                        <ShieldCheck className="w-4 h-4 text-brand-cyan" />
                        <span>National Emergency Helplines</span>
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {resources?.national_helplines.map((item, idx) => (
                            <div key={idx} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm hover:border-brand-cyan/40 transition-colors">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{item.description}</span>
                                <p className="text-base font-bold text-brand-navy dark:text-white mt-1">{item.name}</p>
                                <a
                                    href={`tel:${item.number.replace(/\D/g, '')}`}
                                    className="mt-3 inline-flex items-center space-x-2 px-3.5 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-bold shadow transition-colors"
                                >
                                    <PhoneCall className="w-4 h-4" />
                                    <span>Call {item.number}</span>
                                </a>
                            </div>
                        ))}
                    </div>
                </div>

                {/* 2. State Control Rooms Table */}
                <div>
                    <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-4 flex items-center space-x-2">
                        <Building2 className="w-4 h-4 text-emerald-500" />
                        <span>State Disaster Management Control Rooms (SDMA)</span>
                    </h3>

                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                        {resources?.state_control_rooms.map((st, idx) => (
                            <div key={idx} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl shadow-sm">
                                <span className="text-xs font-bold text-brand-cyan">{st.state}</span>
                                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 mt-1 truncate" title={st.authority}>{st.authority}</p>
                                <p className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400 mt-2">{st.number}</p>
                            </div>
                        ))}
                    </div>
                </div>

                {/* 3. Regional Evacuation & Relief Shelter Locator */}
                <div>
                    <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-4 flex items-center space-x-2">
                        <Home className="w-4 h-4 text-amber-500" />
                        <span>Nearest Regional Relief Camps</span>
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {resources?.relief_shelters.map((sh, idx) => (
                            <div key={idx} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
                                <div className="flex items-start justify-between">
                                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">{sh.name}</h4>
                                    <span className="px-2 py-0.5 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold rounded-md border border-emerald-200 dark:border-emerald-800">
                                        Cap: {sh.capacity} Persons
                                    </span>
                                </div>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 flex items-center space-x-1">
                                    <MapPin className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                                    <span>{sh.address}</span>
                                </p>
                                <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                                    <span className="text-xs font-mono text-slate-600 dark:text-slate-400">{sh.contact}</span>
                                    <a
                                        href={`tel:${sh.contact}`}
                                        className="text-xs font-bold text-brand-cyan hover:underline"
                                    >
                                        Contact Shelter
                                    </a>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* External Portal Links */}
                <div className="pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>Official External Portals:</span>
                    <div className="flex items-center space-x-6 mt-2 md:mt-0 font-medium">
                        <a href="https://ndma.gov.in" target="_blank" rel="noreferrer" className="flex items-center space-x-1 hover:text-brand-navy dark:hover:text-white transition-colors">
                            <span>NDMA Portal (ndma.gov.in)</span>
                            <ExternalLink className="w-3 h-3" />
                        </a>
                        <a href="http://ffs.cwc.gov.in" target="_blank" rel="noreferrer" className="flex items-center space-x-1 hover:text-brand-navy dark:hover:text-white transition-colors">
                            <span>CWC Flood Forecasting Portal</span>
                            <ExternalLink className="w-3 h-3" />
                        </a>
                    </div>
                </div>

            </div>
        </section>
    );
};
