'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Shield, TrendingUp, TrendingDown, Search, Filter } from 'lucide-react';

// Mocks removidos. Dados vêm da API (/api/stakeholders)

const RISK_COLOR: Record<string, string> = {
    BAIXO: '#4ade80', MÉDIO: '#fbbf24', ALTO: '#f87171', CRÍTICO: '#ef4444',
};

const ALIGN_COLOR = (v: number) => v >= 75 ? '#4ade80' : v >= 50 ? '#fbbf24' : '#f87171';

export default function StakeholdersPage() {
    const [search, setSearch] = useState('');
    const [house, setHouse] = useState<'ALL' | 'CAMARA' | 'SENADO' | 'PREFEITOS'>('ALL');
    const [sort, setSort] = useState<'alignment' | 'risk' | 'name'>('alignment');

    const [stakeholders, setStakeholders] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    React.useEffect(() => {
        async function fetchData() {
            setLoading(true);
            try {
                const res = await fetch(`/api/stakeholders?house=${house}`);
                const data = await res.json();
                if (Array.isArray(data)) {
                    setStakeholders(data);
                }
            } catch (err) {
                console.error("Erro listando stakeholders:", err);
            }
            setLoading(false);
        }
        fetchData();
    }, [house]);

    const list = stakeholders
        .filter(p => {
            if (search) return p.name.toLowerCase().includes(search.toLowerCase()) || p.party.toLowerCase().includes(search.toLowerCase());
            return true;
        })
        .sort((a, b) => {
            if (sort === 'alignment') return b.alignment - a.alignment;
            if (sort === 'risk') {
                const rank = { BAIXO: 0, MÉDIO: 1, ALTO: 2, CRÍTICO: 3 };
                return (rank[b.risk as keyof typeof rank] || 0) - (rank[a.risk as keyof typeof rank] || 0);
            }
            return a.name.localeCompare(b.name);
        });

    return (
        <div className="p-8 bg-zinc-950">
            {/* Header */}
            <header className="mb-6">
                <h1 className="text-2xl font-extrabold text-zinc-50">Diretório de Stakeholders</h1>
                <p className="text-zinc-600 text-sm mt-0.5">Cruzamento de dados: alinhamento com pautas municipalistas e histórico de participação</p>
            </header>

            {/* Filters */}
            <div className="flex flex-wrap gap-3 mb-6 items-center">
                <div className="relative flex-1 min-w-[200px]">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-700" />
                    <input type="text" placeholder="Buscar por nome ou partido..." value={search}
                        onChange={e => setSearch(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-zinc-800 text-zinc-300 placeholder:text-zinc-700 focus:outline-none focus:border-orange-500 bg-zinc-900"
                    />
                </div>
                <div className="flex gap-1 p-1 rounded-lg border border-zinc-800 bg-zinc-900">
                    {(['ALL', 'CAMARA', 'SENADO', 'PREFEITOS'] as const).map(h => (
                        <button key={h} onClick={() => setHouse(h)}
                            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${house === h ? 'bg-zinc-700 text-zinc-100' : 'text-zinc-600 hover:text-zinc-300'}`}>
                            {h === 'ALL' ? 'Todos' : h === 'CAMARA' ? 'Câmara' : h === 'SENADO' ? 'Senado' : 'Prefeitos'}
                        </button>
                    ))}
                </div>
                <select
                    value={sort}
                    onChange={e => setSort(e.target.value as any)}
                    aria-label="Ordenar stakeholders"
                    className="px-3 py-2 text-sm rounded-lg border border-zinc-800 text-zinc-300 focus:outline-none bg-zinc-900"
                >
                    <option value="alignment">Maior Alinhamento</option>
                    <option value="risk">Maior Risco</option>
                    <option value="name">Nome A-Z</option>
                </select>
                <span className="text-xs text-zinc-700 font-mono ml-auto">{list.length} parlamentares</span>
            </div>

            {loading && (
                <div className="flex justify-center p-12">
                    <div className="w-8 h-8 rounded-full border-4 border-[#F26522] border-t-transparent animate-spin" />
                </div>
            )}

            {/* Grid */}
            {!loading && <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
                {list.map(p => (
                    <Link key={p.id} href={`/parlamentar/${p.id}`}
                        className="block p-5 rounded-2xl border border-zinc-800 hover:border-zinc-700 transition-all group animate-fade-in bg-[#111114]"
                    >
                        {/* Card Header */}
                        <div className="flex items-start gap-3 mb-4">
                            {/* Avatar */}
                            <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 text-lg font-bold text-zinc-500 border border-zinc-800 bg-zinc-900">
                                {p.name.charAt(0)}
                            </div>
                            <div className="flex-1 min-w-0">
                                <h3 className="text-sm font-bold text-zinc-200 group-hover:text-zinc-50 truncate">{p.name}</h3>
                                <p className="text-xs text-zinc-600">
                                    {p.house === 'PREFEITOS' ? `${p.role} de ${p.city}` : `${p.role} · ${p.state}`}
                                </p>
                                <div className="flex items-center gap-1.5 mt-1">
                                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded border border-zinc-800 text-zinc-500 bg-zinc-900">
                                        {p.party}
                                    </span>
                                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded" style={{
                                        color: RISK_COLOR[p.risk],
                                        background: `${RISK_COLOR[p.risk]}18`,
                                        border: `1px solid ${RISK_COLOR[p.risk]}30`,
                                    }}>
                                        {p.risk}
                                    </span>
                                </div>
                            </div>
                        </div>
                        {/* Alignment Bar */}
                        <div>
                            <div className="flex justify-between items-center mb-1.5">
                                <span className="text-[10px] text-zinc-700 uppercase tracking-wider">Alinhamento Municipalista</span>
                                <span className="text-sm font-extrabold" style={{ color: ALIGN_COLOR(p.alignment) }}>{p.alignment}%</span>
                            </div>
                            <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                                <div className="h-full rounded-full" style={{ width: `${p.alignment}%`, background: ALIGN_COLOR(p.alignment) }} />
                            </div>
                        </div>
                        {/* Mini Stats */}
                        <div className="flex gap-4 mt-4 pt-3 border-t border-zinc-900">
                            <div className="flex items-center gap-1">
                                <TrendingUp className="w-3 h-3 text-emerald-500" />
                                <span className="text-xs font-bold text-emerald-500">{p.pro}</span>
                                <span className="text-[10px] text-zinc-700">pró-FNP</span>
                            </div>
                            <div className="flex items-center gap-1">
                                <TrendingDown className="w-3 h-3 text-red-500" />
                                <span className="text-xs font-bold text-red-500">{p.contra}</span>
                                <span className="text-[10px] text-zinc-700">contra</span>
                            </div>
                            <div className="ml-auto flex items-center gap-1">
                                <Shield className="w-3 h-3 text-zinc-700" />
                                <span className="text-[10px] text-zinc-700">{p.authoredCount} autoria</span>
                            </div>
                        </div>
                    </Link>
                ))}
            </div>}
        </div>
    );
}
