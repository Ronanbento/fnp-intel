'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import { useDocument } from '@/hooks/useFirestore';
import Link from 'next/link';
import { ArrowLeft, Zap, Calendar, BookOpen, AlertTriangle, Users, TrendingUp, Clock, Newspaper, Bot, ExternalLink } from 'lucide-react';

const POSITION_STYLES: Record<string, { bg: string; text: string; label: string }> = {
    SUPPORT: { bg: 'bg-emerald-500/15 border-emerald-500/20', text: 'text-emerald-400', label: 'Apoiar' },
    BLOCK: { bg: 'bg-red-500/15 border-red-500/20', text: 'text-red-400', label: 'Barrar' },
    WATCH: { bg: 'bg-amber-500/15 border-amber-500/20', text: 'text-amber-400', label: 'Monitorar' },
    NEUTRAL: { bg: 'bg-zinc-500/10 border-zinc-500/20', text: 'text-zinc-400', label: 'Neutro' },
};

export default function ProposicaoDetailPage() {
    const params = useParams();
    const id = params?.id as string;
    const { data, loading, error } = useDocument<any>('propositions', id);

    if (loading) {
        return (
            <div className="min-h-screen bg-[#09090b] flex items-center justify-center">
                <div className="flex items-center gap-3 text-zinc-500">
                    <div className="w-5 h-5 border-2 border-zinc-600 border-t-[#F26522] rounded-full animate-spin" />
                    Carregando proposição...
                </div>
            </div>
        );
    }

    if (error || !data) {
        return (
            <div className="min-h-screen bg-[#09090b] flex items-center justify-center">
                <div className="text-center">
                    <AlertTriangle size={32} className="text-amber-500 mx-auto mb-3" />
                    <h2 className="text-lg font-semibold text-zinc-200 mb-1">Proposição não encontrada</h2>
                    <p className="text-sm text-zinc-500 mb-4">{error || `ID: ${id}`}</p>
                    <Link href="/proposicoes" className="text-sm text-[#F26522] hover:underline">
                        ← Voltar para Proposições
                    </Link>
                </div>
            </div>
        );
    }

    const pos = POSITION_STYLES[data.fnpPosition] || POSITION_STYLES.NEUTRAL;
    const apiData = data.apiData || {};
    const liveData = data.liveData || {};
    const aiAnalysis = data.aiAnalysis || {};
    const newsHistory = data.newsHistory || [];

    return (
        <div className="min-h-screen bg-[#09090b] text-zinc-100">
            {/* Header */}
            <div className="border-b border-zinc-800/50 px-6 py-4">
                <Link href="/proposicoes" className="text-xs text-zinc-600 hover:text-zinc-400 flex items-center gap-1 mb-3">
                    <ArrowLeft size={12} /> Voltar
                </Link>
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <h1 className="text-xl font-bold text-zinc-100">{data.displayName}</h1>
                        <p className="text-sm text-zinc-500 mt-1 max-w-2xl">
                            {apiData.ementa || data.shortSummary}
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <span className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${pos.bg} ${pos.text}`}>
                            {pos.label}
                        </span>
                        <span className={`px-3 py-1.5 rounded-lg text-xs font-mono border ${data.priority === 'ALTA' ? 'bg-red-500/10 border-red-500/20 text-red-400'
                                : data.priority === 'MEDIA' ? 'bg-amber-500/10 border-amber-500/20 text-amber-400'
                                    : 'bg-zinc-800 border-zinc-700 text-zinc-500'
                            }`}>
                            {data.priority}
                        </span>
                        <span className="px-3 py-1.5 rounded-lg text-xs bg-zinc-800 border border-zinc-700 text-zinc-400">
                            {data.house === 'CAMARA' ? 'Câmara' : 'Senado'}
                        </span>
                    </div>
                </div>
            </div>

            {/* Content Grid */}
            <div className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Main Content (2 cols) */}
                <div className="lg:col-span-2 space-y-6">

                    {/* AI Analysis */}
                    {aiAnalysis.fullAnalysis && (
                        <div className="bg-zinc-900/40 border border-zinc-800/50 rounded-xl overflow-hidden">
                            <div className="flex items-center gap-2 px-5 py-3 border-b border-zinc-800/50">
                                <Bot size={14} className="text-[#F26522]" />
                                <span className="text-xs font-semibold text-zinc-300">Análise de Impacto Municipal — Gemini 2.0 Flash</span>
                                {aiAnalysis.urgencyLevel && (
                                    <span className={`ml-auto px-2 py-0.5 rounded text-[10px] font-bold ${aiAnalysis.urgencyLevel === 'CRÍTICA' || aiAnalysis.urgencyLevel === 'ALTA'
                                            ? 'bg-red-500/15 text-red-400'
                                            : aiAnalysis.urgencyLevel === 'MÉDIA'
                                                ? 'bg-amber-500/15 text-amber-400'
                                                : 'bg-zinc-800 text-zinc-500'
                                        }`}>
                                        Urgência: {aiAnalysis.urgencyLevel}
                                    </span>
                                )}
                            </div>
                            <div className="px-5 py-4 text-xs text-zinc-300 leading-relaxed whitespace-pre-wrap">
                                {aiAnalysis.fullAnalysis}
                            </div>
                            <div className="px-5 py-2 border-t border-zinc-800/30 text-[10px] text-zinc-600">
                                Gerado em {aiAnalysis.generatedAt?.toDate ? aiAnalysis.generatedAt.toDate().toLocaleDateString('pt-BR') : 'data não disponível'}
                                {' · '}{aiAnalysis.newsCount || 0} notícias analisadas
                            </div>
                        </div>
                    )}

                    {/* Dados Técnicos */}
                    <div className="bg-zinc-900/40 border border-zinc-800/50 rounded-xl overflow-hidden">
                        <div className="flex items-center gap-2 px-5 py-3 border-b border-zinc-800/50">
                            <BookOpen size={14} className="text-zinc-500" />
                            <span className="text-xs font-semibold text-zinc-300">Dados Técnicos</span>
                        </div>
                        <div className="px-5 py-4 grid grid-cols-2 gap-4 text-xs">
                            <div>
                                <span className="text-[10px] text-zinc-600 uppercase tracking-wider">Tema</span>
                                <p className="text-zinc-300 mt-0.5">{data.theme || 'N/A'}</p>
                            </div>
                            <div>
                                <span className="text-[10px] text-zinc-600 uppercase tracking-wider">Tipo</span>
                                <p className="text-zinc-300 mt-0.5">{data.type} {data.number}/{data.year}</p>
                            </div>
                            <div>
                                <span className="text-[10px] text-zinc-600 uppercase tracking-wider">Status</span>
                                <p className="text-zinc-300 mt-0.5">{data.currentStatus || 'N/A'}</p>
                            </div>
                            <div>
                                <span className="text-[10px] text-zinc-600 uppercase tracking-wider">Autor(es)</span>
                                <p className="text-zinc-300 mt-0.5">{apiData.authors || 'N/A'}</p>
                            </div>
                            {apiData.dataApresentacao && (
                                <div>
                                    <span className="text-[10px] text-zinc-600 uppercase tracking-wider">Data Apresentação</span>
                                    <p className="text-zinc-300 mt-0.5">{new Date(apiData.dataApresentacao).toLocaleDateString('pt-BR')}</p>
                                </div>
                            )}
                            {liveData.rapporteur && (
                                <div>
                                    <span className="text-[10px] text-zinc-600 uppercase tracking-wider">Relator</span>
                                    <p className="text-zinc-300 mt-0.5">{liveData.rapporteur}</p>
                                </div>
                            )}
                            {liveData.committee && (
                                <div>
                                    <span className="text-[10px] text-zinc-600 uppercase tracking-wider">Comissão</span>
                                    <p className="text-zinc-300 mt-0.5">{liveData.committee}</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Impacto Municipal */}
                    {data.municipalImpact && (
                        <div className="bg-blue-500/5 border border-blue-500/10 rounded-xl p-5">
                            <div className="flex items-center gap-2 mb-2">
                                <TrendingUp size={14} className="text-blue-400" />
                                <span className="text-xs font-semibold text-blue-300">Impacto Municipal</span>
                            </div>
                            <p className="text-xs text-zinc-300 leading-relaxed">{data.municipalImpact}</p>
                        </div>
                    )}

                    {/* Riscos e Oportunidades */}
                    {data.riscosOportunidades && (
                        <div className="bg-amber-500/5 border border-amber-500/10 rounded-xl p-5">
                            <div className="flex items-center gap-2 mb-2">
                                <AlertTriangle size={14} className="text-amber-400" />
                                <span className="text-xs font-semibold text-amber-300">Riscos e Oportunidades</span>
                            </div>
                            <p className="text-xs text-zinc-300 leading-relaxed">{data.riscosOportunidades}</p>
                        </div>
                    )}

                    {/* Tramitação Recente */}
                    {liveData.tramitacaoRecente && liveData.tramitacaoRecente.length > 0 && (
                        <div className="bg-zinc-900/40 border border-zinc-800/50 rounded-xl overflow-hidden">
                            <div className="flex items-center gap-2 px-5 py-3 border-b border-zinc-800/50">
                                <Clock size={14} className="text-zinc-500" />
                                <span className="text-xs font-semibold text-zinc-300">Tramitação Recente (Scraping)</span>
                            </div>
                            <div className="px-5 py-3 space-y-2">
                                {liveData.tramitacaoRecente.slice(0, 8).map((t: string, i: number) => (
                                    <div key={i} className="flex gap-3 text-xs">
                                        <span className="text-zinc-700 font-mono shrink-0">{i + 1}.</span>
                                        <span className="text-zinc-400">{t}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Sidebar (1 col) */}
                <div className="space-y-6">
                    {/* Alertas */}
                    <div className="bg-zinc-900/40 border border-zinc-800/50 rounded-xl p-5 space-y-3">
                        <h3 className="text-xs font-semibold text-zinc-300 flex items-center gap-2">
                            <Zap size={14} className="text-[#F26522]" /> Alertas
                        </h3>
                        <div className="space-y-2">
                            <div className={`flex items-center gap-2 text-xs px-3 py-2 rounded-lg ${liveData.isInUrgency ? 'bg-red-500/10 text-red-400' : 'bg-zinc-800/30 text-zinc-600'
                                }`}>
                                <Zap size={12} />
                                {liveData.isInUrgency ? '⚡ Em Regime de Urgência' : 'Sem urgência detectada'}
                            </div>
                            <div className={`flex items-center gap-2 text-xs px-3 py-2 rounded-lg ${liveData.isInAgenda ? 'bg-emerald-500/10 text-emerald-400' : 'bg-zinc-800/30 text-zinc-600'
                                }`}>
                                <Calendar size={12} />
                                {liveData.isInAgenda ? '📋 Na Pauta / Ordem do Dia' : 'Fora da pauta'}
                            </div>
                        </div>
                    </div>

                    {/* Interlocutores */}
                    {data.interlocutores && (
                        <div className="bg-zinc-900/40 border border-zinc-800/50 rounded-xl p-5">
                            <h3 className="text-xs font-semibold text-zinc-300 flex items-center gap-2 mb-2">
                                <Users size={14} className="text-zinc-500" /> Interlocutores Estratégicos
                            </h3>
                            <p className="text-xs text-zinc-400 leading-relaxed">{data.interlocutores}</p>
                        </div>
                    )}

                    {/* Ações de Incidência */}
                    {data.acoesIncidencia && (
                        <div className="bg-zinc-900/40 border border-zinc-800/50 rounded-xl p-5">
                            <h3 className="text-xs font-semibold text-zinc-300 flex items-center gap-2 mb-2">
                                <TrendingUp size={14} className="text-zinc-500" /> Ações de Incidência
                            </h3>
                            <p className="text-xs text-zinc-400 leading-relaxed">{data.acoesIncidencia}</p>
                        </div>
                    )}

                    {/* Próximos Eventos */}
                    {data.proximosEventos && (
                        <div className="bg-zinc-900/40 border border-zinc-800/50 rounded-xl p-5">
                            <h3 className="text-xs font-semibold text-zinc-300 flex items-center gap-2 mb-2">
                                <Calendar size={14} className="text-zinc-500" /> Próximos Eventos
                            </h3>
                            <p className="text-xs text-zinc-400 leading-relaxed">{data.proximosEventos}</p>
                        </div>
                    )}

                    {/* Notícias */}
                    {newsHistory.length > 0 && (
                        <div className="bg-zinc-900/40 border border-zinc-800/50 rounded-xl overflow-hidden">
                            <div className="flex items-center gap-2 px-5 py-3 border-b border-zinc-800/50">
                                <Newspaper size={14} className="text-zinc-500" />
                                <span className="text-xs font-semibold text-zinc-300">
                                    Notícias ({newsHistory.length})
                                </span>
                            </div>
                            <div className="divide-y divide-zinc-800/30 max-h-[400px] overflow-y-auto">
                                {newsHistory.slice(0, 15).map((n: any, i: number) => (
                                    <a key={i} href={n.link} target="_blank" rel="noopener noreferrer"
                                        className="block px-5 py-3 hover:bg-zinc-800/20 transition-colors">
                                        <div className="flex items-start gap-2">
                                            <ExternalLink size={10} className="text-zinc-700 shrink-0 mt-0.5" />
                                            <div>
                                                <p className="text-[11px] text-zinc-300 leading-snug">{n.title}</p>
                                                <p className="text-[10px] text-zinc-600 mt-0.5">
                                                    {n.source} {n.pubDate ? `· ${new Date(n.pubDate).toLocaleDateString('pt-BR')}` : ''}
                                                </p>
                                            </div>
                                        </div>
                                    </a>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Metadados */}
                    <div className="bg-zinc-900/40 border border-zinc-800/50 rounded-xl p-5 text-[10px] text-zinc-600 space-y-1">
                        <p>ID: <span className="font-mono text-zinc-500">{id}</span></p>
                        {data.lastSyncAt && (
                            <p>Último sync: {data.lastSyncAt?.toDate ? data.lastSyncAt.toDate().toLocaleString('pt-BR') : 'N/A'}</p>
                        )}
                        {apiData.camaraId && (
                            <p>API ID: {apiData.camaraId}</p>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
