'use client';
import { useState, useMemo } from 'react';
import { Search, Eye, AlertTriangle, ShieldAlert, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { usePropositions } from '@/hooks/usePropositions';
import { PropositionCard } from '@/components/PropositionCard';
import { Proposition } from '@/lib/types';

/* ──────────────────── Helpers ──────────────────── */
const POSITION_MAP: Record<string, { label: string; isBlock: boolean }> = {
    SUPPORT: { label: 'Apoio', isBlock: false },
    BLOCK: { label: 'Barrar', isBlock: true },
    WATCH: { label: 'Monitorar', isBlock: false },
    NEUTRAL: { label: 'Neutro', isBlock: false },
};

function riskScore(p: Proposition): number {
    if (p.fnpPosition === 'BLOCK') {
        if (p.priority === 'ALTA') return 90;
        if (p.priority === 'MEDIA') return 70;
        return 50;
    }
    if (p.priority === 'ALTA') return 60;
    if (p.priority === 'MEDIA') return 35;
    return 15;
}


/* ──────────────────── Main Page ──────────────────── */
export default function ProposicoesPage() {
    const { data: propositions, loading } = usePropositions('propositions');
    const [search, setSearch] = useState('');
    const [filterPosition, setFilterPosition] = useState('');

    /* KPIs */
    const kpis = useMemo(() => {
        const total = propositions.length;
        const criticos = propositions.filter(p =>
            p.aiAnalysis?.urgencyLevel === 'CRÍTICA' || p.priority === 'ALTA'
        ).length;
        const barrar = propositions.filter(p => p.fnpPosition === 'BLOCK').length;
        return { total, criticos, barrar };
    }, [propositions]);

    /* Filtered */
    const filtered = useMemo(() => {
        let result = [...propositions];
        if (search) {
            const s = search.toLowerCase();
            result = result.filter(p =>
                p.displayName.toLowerCase().includes(s) ||
                (p.shortSummary || '').toLowerCase().includes(s) ||
                (p.theme || '').toLowerCase().includes(s)
            );
        }
        if (filterPosition) result = result.filter(p => p.fnpPosition === filterPosition);
        // Sort: ALTA first, then BLOCK
        const priorityOrder: Record<string, number> = { ALTA: 0, MEDIA: 1, BAIXA: 2 };
        result.sort((a, b) => (priorityOrder[a.priority] ?? 3) - (priorityOrder[b.priority] ?? 3));
        return result;
    }, [propositions, search, filterPosition]);

    const activeFilters = [filterPosition, search].filter(Boolean).length;

    return (
        <div className="p-6 space-y-6 max-w-7xl mx-auto">
            {/* Header */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-xl font-bold text-foreground">Proposições Legislativas</h1>
                    <p className="text-sm text-muted-foreground">
                        {loading ? 'Carregando...' : `Monitoramento em tempo real · ${filtered.length} de ${propositions.length}`}
                    </p>
                </div>
                <div className="relative w-full sm:w-72">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                        placeholder="Buscar proposição..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        className="pl-9 bg-secondary border-border text-sm"
                    />
                </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="glass p-4 flex items-center gap-4">
                    <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center">
                        <Eye className="w-5 h-5 text-foreground" />
                    </div>
                    <div>
                        <p className="text-2xl font-bold text-foreground">{loading ? '—' : kpis.total}</p>
                        <p className="text-xs text-muted-foreground">Monitorados</p>
                    </div>
                </div>
                <div className="glass p-4 flex items-center gap-4">
                    <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center">
                        <AlertTriangle className="w-5 h-5 text-destructive" />
                    </div>
                    <div>
                        <p className="text-2xl font-bold text-foreground">{loading ? '—' : kpis.criticos}</p>
                        <p className="text-xs text-muted-foreground">Críticos</p>
                    </div>
                </div>
                <div className="glass p-4 flex items-center gap-4">
                    <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center">
                        <ShieldAlert className="w-5 h-5 text-destructive" />
                    </div>
                    <div>
                        <p className="text-2xl font-bold text-foreground">{loading ? '—' : kpis.barrar}</p>
                        <p className="text-xs text-muted-foreground">Para Barrar</p>
                    </div>
                </div>
            </div>

            {/* Filters row */}
            <div className="flex flex-wrap gap-2">
                {['', 'BLOCK', 'SUPPORT', 'WATCH'].map(pos => (
                    <button
                        key={pos}
                        onClick={() => setFilterPosition(pos)}
                        className={`px-3 py-1.5 rounded-md text-xs transition-colors border ${filterPosition === pos
                            ? 'bg-primary/15 text-primary border-primary/30'
                            : 'bg-secondary text-muted-foreground border-border hover:text-foreground'
                            }`}
                    >
                        {pos === '' ? 'Todos' : POSITION_MAP[pos]?.label || pos}
                    </button>
                ))}
                {activeFilters > 0 && (
                    <button
                        onClick={() => { setSearch(''); setFilterPosition(''); }}
                        className="px-3 py-1.5 rounded-md text-xs text-muted-foreground hover:text-foreground border border-border flex items-center gap-1"
                    >
                        <X className="w-3 h-3" /> Limpar
                    </button>
                )}
            </div>

            {/* Grid */}
            {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <div key={i} className="glass p-4 space-y-3">
                            <Skeleton className="h-4 w-24" />
                            <Skeleton className="h-3 w-full" />
                            <Skeleton className="h-3 w-3/4" />
                            <Skeleton className="h-2 w-full" />
                        </div>
                    ))}
                </div>
            ) : filtered.length === 0 ? (
                <div className="glass p-12 text-center">
                    <p className="text-muted-foreground text-sm">Nenhuma proposição encontrada.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filtered.map(prop => (
                        <PropositionCard key={prop.id} proposition={prop} />
                    ))}
                </div>
            )}
        </div>
    );
}
