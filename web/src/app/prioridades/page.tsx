'use client';

import React from 'react';
import { useCollection } from '@/hooks/useFirestore';
import { Proposition } from '@/lib/types';
import { PropositionCard } from '@/components/PropositionCard';
import Link from 'next/link';

export default function PrioridadesPage() {
    const { data: propositions, loading } = useCollection<Proposition>('propositions');

    // Filtrar: ALTA prioridade OU BLOCK (barrar)
    const critical = propositions.filter(p =>
        p.priority === 'ALTA' || p.fnpPosition === 'BLOCK'
    );

    // Separar por tipo de ação
    const toBlock = critical.filter(p => p.fnpPosition === 'BLOCK');
    const urgent = critical.filter(p => p.liveData?.isInUrgency && p.fnpPosition !== 'BLOCK');
    const highPriority = critical.filter(p =>
        p.priority === 'ALTA' && !p.liveData?.isInUrgency && p.fnpPosition !== 'BLOCK'
    );

    return (
        <div>
            {/* Header */}
            <div className="mb-8">
                <h1 className="text-2xl font-bold text-[#0F2B4C] mb-1">
                    🔴 Central de Prioridades
                </h1>
                <p className="text-sm text-slate-500">
                    Ações urgentes, proposições a barrar e oportunidades de alta prioridade
                </p>
            </div>

            {/* Alert Banner */}
            {toBlock.length > 0 && (
                <div className="bg-red-50 border-2 border-red-200 rounded-xl p-5 mb-8">
                    <div className="flex items-center gap-3 mb-3">
                        <span className="text-xl">🚨</span>
                        <div>
                            <h2 className="text-lg font-bold text-red-800">
                                {toBlock.length} {toBlock.length === 1 ? 'proposição' : 'proposições'} para BARRAR
                            </h2>
                            <p className="text-sm text-red-600">Ação imediata necessária — risco de impacto negativo aos municípios</p>
                        </div>
                    </div>
                </div>
            )}

            {loading && (
                <div className="flex items-center justify-center py-20">
                    <div className="w-8 h-8 border-3 border-red-500 border-t-transparent rounded-full animate-spin" />
                </div>
            )}

            {/* BARRAR Section */}
            {toBlock.length > 0 && (
                <section className="mb-10">
                    <div className="flex items-center gap-2 mb-4">
                        <span className="h-6 w-1.5 bg-red-500 rounded-full" />
                        <h2 className="text-lg font-bold text-slate-800">Barrar</h2>
                        <span className="ml-2 text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-medium">
                            {toBlock.length}
                        </span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                        {toBlock.map(p => <PropositionCard key={p.id} proposition={p} />)}
                    </div>
                </section>
            )}

            {/* URGÊNCIA Section */}
            {urgent.length > 0 && (
                <section className="mb-10">
                    <div className="flex items-center gap-2 mb-4">
                        <span className="h-6 w-1.5 bg-orange-500 rounded-full" />
                        <h2 className="text-lg font-bold text-slate-800">Em Regime de Urgência</h2>
                        <span className="ml-2 text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full font-medium">
                            {urgent.length}
                        </span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                        {urgent.map(p => <PropositionCard key={p.id} proposition={p} />)}
                    </div>
                </section>
            )}

            {/* ALTA PRIORIDADE Section */}
            {highPriority.length > 0 && (
                <section className="mb-10">
                    <div className="flex items-center gap-2 mb-4">
                        <span className="h-6 w-1.5 bg-amber-500 rounded-full" />
                        <h2 className="text-lg font-bold text-slate-800">Alta Prioridade</h2>
                        <span className="ml-2 text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-medium">
                            {highPriority.length}
                        </span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                        {highPriority.map(p => <PropositionCard key={p.id} proposition={p} />)}
                    </div>
                </section>
            )}

            {/* Empty State */}
            {!loading && critical.length === 0 && (
                <div className="text-center py-16 text-slate-400">
                    <p className="text-4xl mb-3">✅</p>
                    <p className="text-sm">Nenhuma proposição de alta prioridade ou para barrar no momento.</p>
                    <Link href="/proposicoes" className="text-sm text-[#0F2B4C] underline mt-2 inline-block">
                        Ver todas as proposições →
                    </Link>
                </div>
            )}
        </div>
    );
}
