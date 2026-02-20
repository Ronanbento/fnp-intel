'use client';

import React from 'react';
import { AlertTriangle, CheckCircle2, TrendingUp, ShieldAlert, Scale } from 'lucide-react';

interface ImpactSummaryProps {
    analysis: {
        riskLevel?: string;
        financialImpact?: boolean;
        municipalDefense?: string;
        summary?: string;
    };
}

export function ImpactSummaryBento({ analysis }: ImpactSummaryProps) {
    const level = analysis?.riskLevel || 'MÉDIO';
    const isHigh = level === 'ALTO' || level === 'CRÍTICA';

    return (
        <div className="space-y-3">
            {/* Risk + Financial - 2 col */}
            <div className="grid grid-cols-2 gap-3">
                <div className={`p-4 rounded-lg border flex flex-col gap-2 ${isHigh
                    ? 'bg-orange-950/40 border-orange-800/40'
                    : 'bg-emerald-950/30 border-emerald-800/30'}`}>
                    <div className={`flex items-center gap-1.5 ${isHigh ? 'text-orange-400' : 'text-emerald-400'}`}>
                        {isHigh
                            ? <AlertTriangle className="w-4 h-4" />
                            : <CheckCircle2 className="w-4 h-4" />}
                        <span className="text-[10px] font-bold uppercase tracking-wider">Risco</span>
                    </div>
                    <span className={`text-xl font-extrabold tracking-tight leading-none ${isHigh ? 'text-orange-300' : 'text-emerald-300'}`}>
                        {level}
                    </span>
                </div>

                <div className={`p-4 rounded-lg border flex flex-col gap-2 ${analysis?.financialImpact
                    ? 'bg-red-950/30 border-red-800/30'
                    : 'bg-zinc-900 border-zinc-800'}`}>
                    <div className="flex items-center gap-1.5 text-zinc-500">
                        <TrendingUp className="w-4 h-4" />
                        <span className="text-[10px] font-bold uppercase tracking-wider">Financeiro</span>
                    </div>
                    <span className={`text-sm font-bold leading-none ${analysis?.financialImpact ? 'text-red-400' : 'text-zinc-600'}`}>
                        {analysis?.financialImpact ? 'DETECTADO' : 'N/A'}
                    </span>
                </div>
            </div>

            {/* Summary */}
            <div className="p-4 rounded-lg bg-zinc-900 border border-zinc-800">
                <div className="flex items-center gap-1.5 text-zinc-500 mb-2">
                    <Scale className="w-3.5 h-3.5" />
                    <span className="text-[10px] font-bold uppercase tracking-wider">Resumo IA</span>
                </div>
                <p className="text-xs text-zinc-400 leading-relaxed">
                    {analysis?.summary || 'Análise de impacto pendente. Execute o pipeline de sincronização.'}
                </p>
            </div>

            {/* Defense */}
            <div className="p-4 rounded-lg bg-zinc-900 border border-zinc-800">
                <div className="flex items-center gap-1.5 text-blue-500 mb-2">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span className="text-[10px] font-bold uppercase tracking-wider">Defesa Municipal</span>
                </div>
                <p className="text-xs text-zinc-400 leading-relaxed">
                    {analysis?.municipalDefense || 'Nenhuma ação específica identificada.'}
                </p>
            </div>
        </div>
    );
}
