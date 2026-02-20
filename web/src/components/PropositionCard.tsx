'use client';

import React from 'react';
import Link from 'next/link';
import { Proposition } from '@/lib/types';
import { FnpPositionBadge } from './FnpPositionBadge';
import { useUpdatedRecently } from '@/hooks/useFirestore';

interface PropositionCardProps {
    proposition: Proposition;
}

export const PropositionCard: React.FC<PropositionCardProps> = ({ proposition }) => {
    const isRecent = useUpdatedRecently(proposition.updatedAt);
    const isUrgent = proposition.liveData?.isInUrgency || false;
    const isInAgenda = proposition.liveData?.isInAgenda || false;
    const isBlock = proposition.fnpPosition === 'BLOCK';
    const urgency = proposition.aiAnalysis?.urgencyLevel;

    return (
        <Link href={`/proposicao/${proposition.id}`} className="block group">
            <div className={`
                bg-white rounded-xl shadow-sm border p-5 transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5
                ${isUrgent ? 'border-red-300 bg-red-50/30' : 'border-slate-200'}
                ${isBlock ? 'border-l-4 border-l-red-500' : ''}
                ${isRecent ? 'fnp-glow fnp-pulse-border' : ''}
            `}>
                {/* Header: Badges */}
                <div className="flex justify-between items-start mb-3">
                    <div className="flex flex-wrap gap-1.5">
                        <span className={`px-2 py-0.5 text-[10px] font-bold rounded-md tracking-wider ${proposition.house === 'CAMARA'
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-blue-100 text-blue-700'
                            }`}>
                            {proposition.house}
                        </span>

                        {proposition.priority === 'ALTA' && (
                            <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-100 text-amber-700 rounded-md">
                                PRIORIDADE
                            </span>
                        )}
                        {isUrgent && (
                            <span className="px-2 py-0.5 text-[10px] font-bold bg-red-100 text-red-700 rounded-md urgency-pulse">
                                ⚡ URGÊNCIA
                            </span>
                        )}
                        {isInAgenda && (
                            <span className="px-2 py-0.5 text-[10px] font-bold bg-purple-100 text-purple-700 rounded-md">
                                📋 PAUTA
                            </span>
                        )}
                    </div>
                    <FnpPositionBadge position={proposition.fnpPosition} />
                </div>

                {/* Title */}
                <h3 className="text-base font-bold text-slate-800 mb-1.5 group-hover:text-[#0F2B4C] transition-colors">
                    {proposition.displayName}
                </h3>

                {/* Summary */}
                <p className="text-slate-500 text-sm line-clamp-2 mb-4 leading-relaxed">
                    {proposition.apiData?.ementa || proposition.shortSummary}
                </p>

                {/* Theme */}
                {proposition.theme && (
                    <span className="inline-block text-xs text-slate-400 bg-slate-50 px-2 py-0.5 rounded mb-3">
                        {proposition.theme}
                    </span>
                )}

                {/* Footer: Status + Urgency */}
                <div className="flex justify-between items-end border-t border-slate-100 pt-3">
                    <div className="flex flex-col gap-0.5">
                        <span className="text-[10px] text-slate-400 uppercase font-semibold tracking-wider">Status</span>
                        <span className="text-xs font-medium text-slate-700 max-w-[200px] truncate">
                            {proposition.liveData?.realStatus || proposition.currentStatus}
                        </span>
                    </div>

                    {urgency && (
                        <div className="flex items-center gap-1.5">
                            <span className={`h-2 w-2 rounded-full ${urgency === 'CRÍTICA' ? 'bg-red-500 urgency-pulse' :
                                    urgency === 'ALTA' ? 'bg-orange-500' :
                                        urgency === 'MÉDIA' ? 'bg-yellow-500' : 'bg-green-500'
                                }`} />
                            <span className={`text-xs font-medium ${urgency === 'CRÍTICA' ? 'text-red-700 font-bold' : 'text-slate-500'
                                }`}>
                                {urgency}
                            </span>
                        </div>
                    )}

                    {isRecent && (
                        <span className="text-[10px] text-blue-500 font-semibold">
                            ✦ Atualizado agora
                        </span>
                    )}
                </div>
            </div>
        </Link>
    );
};
