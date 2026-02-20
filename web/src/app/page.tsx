'use client';
import { useEffect, useState } from 'react';
import { db } from '@/lib/firebase';
import { collection, getDocs, query, orderBy, limit } from 'firebase/firestore';
import { Activity, AlertTriangle, TrendingUp, Shield, FileText, Clock, ExternalLink, ChevronRight, BarChart3, Zap } from 'lucide-react';

interface Proposition {
    id: string;
    displayName: string;
    shortSummary: string;
    theme: string;
    municipalImpact: string;
    currentStatus: string;
    house: string;
    fnpPosition: string;
    priority: string;
    riscosOportunidades?: string;
    proximosEventos?: string;
    interlocutores?: string;
}

const POSITION_COLORS: Record<string, { bg: string; text: string; label: string }> = {
    SUPPORT: { bg: 'bg-emerald-500/15', text: 'text-emerald-400', label: 'Apoiar' },
    BLOCK: { bg: 'bg-red-500/15', text: 'text-red-400', label: 'Barrar' },
    WATCH: { bg: 'bg-amber-500/15', text: 'text-amber-400', label: 'Monitorar' },
    NEUTRAL: { bg: 'bg-zinc-500/15', text: 'text-zinc-400', label: 'Neutro' },
};

const PRIORITY_COLORS: Record<string, string> = {
    ALTA: 'text-red-400',
    MEDIA: 'text-amber-400',
    BAIXA: 'text-zinc-500',
};

export default function DashboardPage() {
    const [propositions, setPropositions] = useState<Proposition[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'todas' | 'apoiar' | 'barrar' | 'monitorar'>('todas');
    const [now, setNow] = useState(new Date());

    useEffect(() => {
        async function fetchData() {
            try {
                const snap = await getDocs(collection(db, 'propositions'));
                const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Proposition));
                setPropositions(data);
            } catch (err) {
                console.error('❌ Error fetching propositions:', err);
            } finally {
                setLoading(false);
            }
        }
        fetchData();
        const timer = setInterval(() => setNow(new Date()), 60000);
        return () => clearInterval(timer);
    }, []);

    const stats = {
        total: propositions.length,
        apoiar: propositions.filter(p => p.fnpPosition === 'SUPPORT').length,
        barrar: propositions.filter(p => p.fnpPosition === 'BLOCK').length,
        monitorar: propositions.filter(p => p.fnpPosition === 'WATCH').length,
        alta: propositions.filter(p => p.priority === 'ALTA').length,
        camara: propositions.filter(p => p.house === 'CAMARA').length,
        senado: propositions.filter(p => p.house === 'SENADO').length,
    };

    const filtered = propositions.filter(p => {
        if (activeTab === 'apoiar') return p.fnpPosition === 'SUPPORT';
        if (activeTab === 'barrar') return p.fnpPosition === 'BLOCK';
        if (activeTab === 'monitorar') return p.fnpPosition === 'WATCH';
        return true;
    });

    const themes = Array.from(new Set(propositions.map(p => p.theme))).sort();

    return (
        <div className="min-h-screen bg-[#09090b] text-zinc-100 p-6 lg:p-8">
            {/* ════ HEADER ════ */}
            <header className="mb-8">
                <div className="flex items-center justify-between">
                    <div>
                        <div className="flex items-center gap-3 mb-1">
                            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                            <span className="text-xs text-zinc-500 font-mono tracking-wider uppercase">
                                Sistema Operacional
                            </span>
                        </div>
                        <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-zinc-100 to-zinc-400 bg-clip-text text-transparent">
                            Centro de Comando Legislativo
                        </h1>
                        <p className="text-zinc-500 text-sm mt-1">
                            Frente Nacional de Prefeitos — Monitoramento Estratégico
                        </p>
                    </div>
                    <div className="text-right hidden md:block">
                        <div className="text-xs text-zinc-600 font-mono">
                            {now.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })}
                        </div>
                        <div className="text-lg text-zinc-400 font-mono tabular-nums">
                            {now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                        </div>
                    </div>
                </div>
            </header>

            {/* ════ STATS BAR ════ */}
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 mb-8">
                {[
                    { label: 'Total', value: stats.total, icon: FileText, color: 'text-zinc-300' },
                    { label: 'Prioridade Alta', value: stats.alta, icon: Zap, color: 'text-red-400' },
                    { label: 'Apoiar', value: stats.apoiar, icon: TrendingUp, color: 'text-emerald-400' },
                    { label: 'Barrar', value: stats.barrar, icon: Shield, color: 'text-red-400' },
                    { label: 'Monitorar', value: stats.monitorar, icon: Activity, color: 'text-amber-400' },
                    { label: 'Câmara', value: stats.camara, icon: BarChart3, color: 'text-blue-400' },
                    { label: 'Senado', value: stats.senado, icon: BarChart3, color: 'text-purple-400' },
                ].map((s, i) => (
                    <div key={i} className="bg-zinc-900/60 border border-zinc-800/50 rounded-xl p-4 hover:border-zinc-700/60 transition-all">
                        <div className="flex items-center gap-2 mb-2">
                            <s.icon size={14} className={s.color} />
                            <span className="text-[11px] text-zinc-500 uppercase tracking-wider">{s.label}</span>
                        </div>
                        <div className={`text-2xl font-bold tabular-nums ${s.color}`}>
                            {loading ? '—' : s.value}
                        </div>
                    </div>
                ))}
            </div>

            {/* ════ MAIN GRID ════ */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                {/* ─── PROPOSITIONS PANEL (2 cols) ─── */}
                <div className="lg:col-span-2">
                    <div className="bg-zinc-900/40 border border-zinc-800/50 rounded-xl overflow-hidden">
                        {/* Tab bar */}
                        <div className="flex items-center gap-1 px-4 pt-4 pb-3 border-b border-zinc-800/50">
                            {(['todas', 'apoiar', 'barrar', 'monitorar'] as const).map(tab => (
                                <button
                                    key={tab}
                                    onClick={() => setActiveTab(tab)}
                                    className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-all capitalize ${activeTab === tab
                                        ? 'bg-[#F26522] text-white'
                                        : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50'
                                        }`}
                                >
                                    {tab} {tab === 'todas' ? `(${stats.total})` : tab === 'apoiar' ? `(${stats.apoiar})` : tab === 'barrar' ? `(${stats.barrar})` : `(${stats.monitorar})`}
                                </button>
                            ))}
                        </div>

                        {/* Card list */}
                        <div className="max-h-[600px] overflow-y-auto divide-y divide-zinc-800/30">
                            {loading ? (
                                <div className="flex items-center justify-center py-20">
                                    <div className="flex items-center gap-3 text-zinc-500">
                                        <div className="w-5 h-5 border-2 border-zinc-600 border-t-[#F26522] rounded-full animate-spin" />
                                        Carregando proposições...
                                    </div>
                                </div>
                            ) : filtered.length === 0 ? (
                                <div className="flex items-center justify-center py-20 text-zinc-600">
                                    Nenhuma proposição nesta categoria.
                                </div>
                            ) : (
                                filtered.map(prop => {
                                    const pos = POSITION_COLORS[prop.fnpPosition] || POSITION_COLORS.NEUTRAL;
                                    return (
                                        <div
                                            key={prop.id}
                                            className="px-5 py-4 hover:bg-zinc-800/20 transition-colors cursor-pointer group"
                                        >
                                            <div className="flex items-start justify-between gap-4 mb-2">
                                                <div className="flex items-center gap-3">
                                                    <span className="text-sm font-semibold text-zinc-200 group-hover:text-[#F26522] transition-colors">
                                                        {prop.displayName}
                                                    </span>
                                                    <span className={`px-2 py-0.5 rounded text-[10px] font-medium uppercase ${pos.bg} ${pos.text}`}>
                                                        {pos.label}
                                                    </span>
                                                    <span className={`text-[10px] font-mono ${PRIORITY_COLORS[prop.priority] || 'text-zinc-500'}`}>
                                                        {prop.priority}
                                                    </span>
                                                </div>
                                                <span className="text-[10px] text-zinc-600 font-mono shrink-0">
                                                    {prop.house}
                                                </span>
                                            </div>
                                            <p className="text-xs text-zinc-500 leading-relaxed line-clamp-2 mb-2">
                                                {prop.shortSummary}
                                            </p>
                                            {prop.municipalImpact && (
                                                <p className="text-[11px] text-zinc-600 italic line-clamp-1">
                                                    ↳ Impacto: {prop.municipalImpact}
                                                </p>
                                            )}
                                            <div className="flex items-center gap-3 mt-2">
                                                <span className="text-[10px] px-2 py-0.5 rounded bg-zinc-800/50 text-zinc-500">
                                                    {prop.theme}
                                                </span>
                                                <span className="text-[10px] text-zinc-600 truncate">
                                                    {prop.currentStatus}
                                                </span>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>
                </div>

                {/* ─── SIDEBAR RIGHT ─── */}
                <div className="space-y-6">

                    {/* Quick Actions */}
                    <div className="bg-zinc-900/40 border border-zinc-800/50 rounded-xl p-5">
                        <h2 className="text-sm font-semibold text-zinc-300 mb-4 flex items-center gap-2">
                            <Zap size={14} className="text-[#F26522]" /> Ações Rápidas
                        </h2>
                        <div className="space-y-2">
                            {[
                                { label: 'Consultar Base Legislativa', href: '/consultar', icon: FileText },
                                { label: 'Ver Proposições', href: '/proposicoes', icon: BarChart3 },
                                { label: 'Parlamentares', href: '/parlamentares', icon: Shield },
                            ].map((action, i) => (
                                <a
                                    key={i}
                                    href={action.href}
                                    className="flex items-center justify-between gap-3 p-3 rounded-lg bg-zinc-800/30 hover:bg-zinc-800/60 border border-zinc-800/50 hover:border-zinc-700/50 transition-all group"
                                >
                                    <div className="flex items-center gap-3">
                                        <action.icon size={14} className="text-zinc-500 group-hover:text-[#F26522] transition-colors" />
                                        <span className="text-xs text-zinc-400 group-hover:text-zinc-200">{action.label}</span>
                                    </div>
                                    <ChevronRight size={12} className="text-zinc-700 group-hover:text-zinc-400" />
                                </a>
                            ))}
                        </div>
                    </div>

                    {/* Temas Breakdown */}
                    <div className="bg-zinc-900/40 border border-zinc-800/50 rounded-xl p-5">
                        <h2 className="text-sm font-semibold text-zinc-300 mb-4 flex items-center gap-2">
                            <BarChart3 size={14} className="text-blue-400" /> Distribuição por Tema
                        </h2>
                        {loading ? (
                            <div className="text-xs text-zinc-600">Carregando...</div>
                        ) : (
                            <div className="space-y-2">
                                {themes.slice(0, 10).map(theme => {
                                    const count = propositions.filter(p => p.theme === theme).length;
                                    const pct = Math.round((count / stats.total) * 100);
                                    return (
                                        <div key={theme}>
                                            <div className="flex items-center justify-between text-xs mb-1">
                                                <span className="text-zinc-400 truncate max-w-[160px]">{theme}</span>
                                                <span className="text-zinc-600 font-mono">{count}</span>
                                            </div>
                                            <div className="h-1.5 rounded-full bg-zinc-800/50 overflow-hidden">
                                                <div
                                                    className="h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-400 transition-all duration-500"
                                                    style={{ width: `${pct}%` }}
                                                />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* Posição FNP Summary */}
                    <div className="bg-zinc-900/40 border border-zinc-800/50 rounded-xl p-5">
                        <h2 className="text-sm font-semibold text-zinc-300 mb-4 flex items-center gap-2">
                            <Shield size={14} className="text-emerald-400" /> Posição FNP
                        </h2>
                        <div className="grid grid-cols-2 gap-3">
                            {[
                                { label: 'Apoiar', count: stats.apoiar, color: 'emerald' },
                                { label: 'Barrar', count: stats.barrar, color: 'red' },
                                { label: 'Monitorar', count: stats.monitorar, color: 'amber' },
                                { label: 'Neutro', count: stats.total - stats.apoiar - stats.barrar - stats.monitorar, color: 'zinc' },
                            ].map((item, i) => (
                                <div key={i} className={`text-center p-3 rounded-lg bg-${item.color}-500/10 border border-${item.color}-500/20`}>
                                    <div className={`text-xl font-bold text-${item.color}-400`}>
                                        {loading ? '—' : item.count}
                                    </div>
                                    <div className={`text-[10px] text-${item.color}-500 uppercase tracking-wider mt-1`}>
                                        {item.label}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* System Status */}
                    <div className="bg-zinc-900/40 border border-zinc-800/50 rounded-xl p-5">
                        <h2 className="text-sm font-semibold text-zinc-300 mb-3 flex items-center gap-2">
                            <Clock size={14} className="text-zinc-500" /> Status do Sistema
                        </h2>
                        <div className="space-y-2 text-xs">
                            <div className="flex justify-between">
                                <span className="text-zinc-500">Banco de Dados</span>
                                <span className="text-emerald-400 flex items-center gap-1">
                                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> Online
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-zinc-500">Proposições</span>
                                <span className="text-zinc-300 font-mono">{loading ? '...' : stats.total}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-zinc-500">Engine IA</span>
                                <span className="text-zinc-400 font-mono text-[10px]">Gemini 2.0 Flash</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-zinc-500">Embeddings</span>
                                <span className="text-zinc-400 font-mono text-[10px]">768D Multilingual</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
