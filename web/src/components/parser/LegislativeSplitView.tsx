'use client';

import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, FileText, LayoutPanelLeft, Search, Zap, Globe } from 'lucide-react';
import { ImpactSummaryBento } from './ImpactSummaryBento';
import { EntityHighlighter } from './EntityHighlighter';

interface LegislativeSplitViewProps {
    proposition: any;
    analysis: any;
    fullText: string;
}

export function LegislativeSplitView({ proposition, analysis, fullText }: LegislativeSplitViewProps) {
    const [sidebarOpen, setSidebarOpen] = useState(true);

    const tramitacoes = proposition?.apiData?.tramitacoes || [];

    return (
        <div
            className="flex overflow-hidden bg-zinc-950 text-zinc-50"
            style={{ height: 'calc(100vh - 64px)' }}
        >
            {/* ── LEFT PANEL ── */}
            <div
                className="flex-shrink-0 border-r border-zinc-800 bg-zinc-950 flex flex-col transition-all duration-300"
                style={{ width: sidebarOpen ? '400px' : '48px' }}
            >
                {/* Sidebar Header */}
                <div className="h-12 border-b border-zinc-800 flex items-center justify-between px-3 flex-shrink-0">
                    {sidebarOpen && (
                        <span className="text-xs font-semibold tracking-widest uppercase text-zinc-500 flex items-center gap-2">
                            <LayoutPanelLeft className="w-3.5 h-3.5" />
                            Contexto & Análise
                        </span>
                    )}
                    <button
                        onClick={() => setSidebarOpen(!sidebarOpen)}
                        className="p-1.5 rounded hover:bg-zinc-800 text-zinc-500 hover:text-zinc-300 transition-colors ml-auto"
                    >
                        {sidebarOpen ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                    </button>
                </div>

                {/* Sidebar Body */}
                {sidebarOpen && (
                    <div className="flex-1 overflow-y-auto p-4 space-y-6"
                        style={{ scrollbarWidth: 'thin', scrollbarColor: '#27272a transparent' }}>

                        {/* Bento Summary */}
                        <ImpactSummaryBento analysis={analysis} />

                        {/* Metadata */}
                        <div>
                            <h4 className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest mb-3 pb-1.5 border-b border-zinc-900">
                                Metadados Oficiais
                            </h4>
                            <div className="space-y-3 text-sm">
                                <Row label="Autoria" value={proposition?.apiData?.authors || '—'} />
                                <Row label="Apresentação" value={proposition?.apiData?.dataApresentacao
                                    ? new Date(proposition.apiData.dataApresentacao).toLocaleDateString('pt-BR')
                                    : '—'} />
                                <Row label="Relator" value={proposition?.liveData?.rapporteur || '—'} />
                                <Row label="Comissão" value={proposition?.liveData?.committee || '—'} />
                                <div>
                                    <span className="block text-[10px] text-zinc-600 uppercase tracking-wider mb-1">Ementa</span>
                                    <p className="text-zinc-400 text-xs leading-relaxed">
                                        {proposition?.apiData?.ementa || proposition?.shortSummary || '—'}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Tramitação Recente */}
                        <div>
                            <h4 className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest mb-3 pb-1.5 border-b border-zinc-900">
                                Tramitação Recente
                            </h4>
                            {tramitacoes.length > 0 ? (
                                <div className="space-y-2">
                                    {tramitacoes.slice(0, 5).map((t: any, i: number) => (
                                        <div key={i} className="flex gap-3 group">
                                            <div className="flex flex-col items-center pt-1">
                                                <div className={`w-2 h-2 rounded-full flex-shrink-0 ${i === 0 ? 'bg-fnp-orange' : 'bg-zinc-700'}`} />
                                                {i < 4 && <div className="w-px flex-1 bg-zinc-800 mt-1" />}
                                            </div>
                                            <div className="pb-2">
                                                <span className="text-[10px] text-zinc-600">{t.dataHora?.slice(0, 10)}</span>
                                                <p className="text-xs text-zinc-400 leading-relaxed">{t.descricaoTramitacao}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-xs text-zinc-700 italic">Sem movimentações.</p>
                            )}
                        </div>

                        {/* News */}
                        {proposition?.newsHistory?.length > 0 && (
                            <div>
                                <h4 className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest mb-3 pb-1.5 border-b border-zinc-900 flex items-center gap-1.5">
                                    <Globe className="w-3 h-3" /> Notícias ({proposition.newsHistory.length})
                                </h4>
                                <div className="space-y-2">
                                    {proposition.newsHistory.slice(0, 5).map((n: any, i: number) => (
                                        <a key={i} href={n.link} target="_blank" rel="noreferrer"
                                            className="block p-2 rounded bg-zinc-900 border border-zinc-800 hover:border-zinc-700 transition-colors group">
                                            <p className="text-xs text-zinc-300 leading-snug group-hover:text-zinc-100 line-clamp-2">{n.title}</p>
                                            <span className="text-[10px] text-zinc-600 mt-1 block">{n.source}</span>
                                        </a>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* ── RIGHT PANEL: Document Viewer ── */}
            <div className="flex-1 flex flex-col min-w-0" style={{ background: '#0d0d0d' }}>
                {/* Editor Toolbar */}
                <div className="h-12 border-b border-zinc-800 flex items-center justify-between px-4 flex-shrink-0 bg-zinc-950">
                    <div className="flex items-center gap-3">
                        <div className="flex items-center gap-2 px-3 py-1.5 bg-zinc-900 rounded border border-zinc-800 text-zinc-500 text-xs font-mono">
                            <FileText className="w-3.5 h-3.5" />
                            texto_integral.txt
                        </div>
                        {proposition?.liveData?.isInUrgency && (
                            <span className="flex items-center gap-1 text-[10px] font-bold text-fnp-orange bg-fnp-orange/10 border border-fnp-orange/20 px-2 py-1 rounded">
                                <Zap className="w-3 h-3" /> URGÊNCIA
                            </span>
                        )}
                    </div>
                    <div className="relative">
                        <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-600 pointer-events-none" />
                        <input
                            type="text"
                            placeholder="Buscar no texto..."
                            className="h-8 pl-9 pr-3 bg-zinc-900 border border-zinc-800 rounded text-xs font-mono text-zinc-300 focus:outline-none focus:border-fnp-orange placeholder:text-zinc-700 w-56 transition-colors"
                        />
                    </div>
                </div>

                {/* Document Body */}
                <div className="flex-1 overflow-y-auto px-10 lg:px-24"
                    style={{ scrollbarWidth: 'thin', scrollbarColor: '#27272a #0d0d0d' }}>
                    <EntityHighlighter text={fullText} />
                </div>

                {/* Footer */}
                <div className="h-8 border-t border-zinc-900 flex items-center px-4 gap-4 text-[10px] text-zinc-700 font-mono flex-shrink-0">
                    <span>UTF-8</span>
                    <span>|</span>
                    <span>LEI_ORDINÁRIA</span>
                    <span>|</span>
                    <span className="text-zinc-600">{fullText.split('\n').length} linhas</span>
                </div>
            </div>
        </div>
    );
}

function Row({ label, value }: { label: string; value: string }) {
    return (
        <div>
            <span className="block text-[10px] text-zinc-600 uppercase tracking-wider mb-0.5">{label}</span>
            <span className="block text-xs text-zinc-300 truncate" title={value}>{value}</span>
        </div>
    );
}
