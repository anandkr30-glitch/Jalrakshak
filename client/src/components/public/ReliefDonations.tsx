import React from 'react';
import { Heart, ExternalLink, AlertCircle } from 'lucide-react';

export const ReliefDonations: React.FC = () => {
    const verifiedFunds = [
        {
            name: "Prime Minister's National Relief Fund (PMNRF)",
            url: "https://pmnrf.gov.in",
            authority: "Government of India Trust",
            description: "Direct national flood rehabilitation, emergency relief, and family assistance across affected states."
        },
        {
            name: "Chief Minister's Relief Fund - Assam",
            url: "https://cm.assam.gov.in",
            authority: "Government of Assam",
            description: "Dedicated state fund supporting annual Brahmaputra basin flood rescue, medical camps, and housing rebuilds."
        },
        {
            name: "Chief Minister's Distress Relief Fund - Kerala",
            url: "https://cmdrf.kerala.gov.in",
            authority: "Government of Kerala",
            description: "State disaster mitigation and immediate financial aid for river overflow victims in Periyar & Western Ghats."
        }
    ];

    return (
        <section id="donations-section" className="w-full bg-white dark:bg-slate-950 py-16 px-4 border-t border-slate-200 dark:border-slate-800 transition-colors">
            <div className="max-w-7xl mx-auto space-y-8">
                
                {/* Header */}
                <div className="text-center max-w-3xl mx-auto">
                    <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 text-xs font-bold uppercase tracking-wider mb-3 border border-rose-100 dark:border-rose-900">
                        <Heart className="w-3.5 h-3.5 fill-current text-rose-500" />
                        <span>Support Relief & Rehabilitation</span>
                    </div>
                    <h2 className="text-2xl md:text-3xl font-bold text-brand-navy dark:text-white">
                        Verified Government Relief Funds
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                        To maintain zero financial compliance friction and ensure 100% transparency, <strong>JalRakshak</strong> does not collect or process money directly. We direct all public aid directly to official, tax-exempt government relief trusts.
                    </p>
                </div>

                {/* Verified Funds Cards Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
                    {verifiedFunds.map((fund, idx) => (
                        <div key={idx} className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm hover:shadow-md hover:border-brand-cyan/40 transition-all flex flex-col justify-between">
                            <div>
                                <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-0.5 rounded border border-emerald-100 dark:border-emerald-900">
                                    {fund.authority}
                                </span>
                                <h3 className="text-lg font-bold text-brand-navy dark:text-white mt-3 leading-snug">{fund.name}</h3>
                                <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">{fund.description}</p>
                            </div>

                            <div className="mt-6 pt-4 border-t border-slate-200/80 dark:border-slate-800">
                                <a
                                    href={fund.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="w-full py-2.5 px-4 bg-brand-navy hover:bg-brand-darkBlue dark:bg-brand-cyan dark:hover:bg-sky-400 text-white dark:text-brand-navy text-xs font-bold rounded-xl shadow-sm transition-colors flex items-center justify-center space-x-2"
                                >
                                    <span>Donate via Official Portal</span>
                                    <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Compliance Disclaimer */}
                <div className="max-w-4xl mx-auto p-4 bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 rounded-2xl text-xs text-amber-900 dark:text-amber-200 flex items-start space-x-3">
                    <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div>
                        <p className="font-bold">Official Governance Notice</p>
                        <p className="text-amber-800/90 dark:text-amber-300/90 mt-0.5 leading-relaxed">
                            JalRakshak complies with Indian disaster governance standards. Direct payment gateways are intentionally omitted. Always verify URL certificates (`.gov.in` domain) before contributing to any relief fund.
                        </p>
                    </div>
                </div>

            </div>
        </section>
    );
};
