'use client';

import React, { useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
    ArrowLeft, TrendingUp, TrendingDown, Shield, AlertTriangle,
    FileText, CheckCircle2, XCircle, Minus, ExternalLink, ChevronRight
} from 'lucide-react';

// Mock Data lookup
const MOCK_DB: Record<string, any> = {
    'dep-arthur-lira': {
        name: 'Arthur Lira', role: 'Deputado Federal', party: 'PP', state: 'AL', house: 'CAMARA',
        alignment: 82, risk: 'MÉDIO', mandate: '2023-2027', commission: 'Liderança PP',
        bio: 'Presidente da Câmara até 01/2025. Influente na pauta tributária e municipal.',
        keyStats: [
            { label: 'Votos pró-FNP', value: '14', delta: '+3 este ano', up: true },
            { label: 'Votos contra', value: '6', delta: 'Última: PL 4123', up: false },
            { label: 'PLs de Autoria', value: '23', delta: '4 sobre municípios', up: true },
            { label: 'Alinhamento', value: '82%', delta: 'Acima da média (64%)', up: true },
        ],
        projects: [
            { id: 'pl-5473-2025', name: 'PL 5473/2025', desc: 'IA na gestão municipal', position: 'BLOCK', risk: 'ALTO', authored: false },
            { id: 'pl-4123-2025', name: 'PL 4123/2025', desc: 'Altera distribuição FPM', position: 'BLOCK', risk: 'ALTO', authored: false },
            { id: 'pl-0890-2024', name: 'PL 0890/2024', desc: 'Autonomia portuária', position: 'SUPPORT', risk: 'BAIXO', authored: true },
            { id: 'pl-2345-2024', name: 'PL 2345/2024', desc: 'Marco saneamento rural', position: 'SUPPORT', risk: 'BAIXO', authored: true },
        ],
        votes: [
            { date: '2025-02-10', pl: 'PL 4123/2025', vote: 'SIM', desc: 'Aprovação urgência', aligned: false },
            { date: '2025-01-28', pl: 'PEC 15/2025', vote: 'SIM', desc: 'Constitui comissão', aligned: false },
            { date: '2024-12-15', pl: 'PL 2980/2024', vote: 'SIM', desc: 'Ampliação Fundeb', aligned: true },
            { date: '2024-11-05', pl: 'PL 1100/2024', vote: 'SIM', desc: 'Marco saneamento', aligned: true },
            { date: '2024-09-22', pl: 'PL 0777/2024', vote: 'NÃO', desc: 'Corte FPM emergencial', aligned: true },
        ],
        riskAnalysis: {
            overallRisk: 'MÉDIO',
            aiSummary: 'Arthur Lira possui histórico moderado de alinhamento com pautas municipalistas. Votou a favor de 2 proposições críticas contrárias aos municípios em 2025. Sua influência como ex-presidente da Câmara representa tanto risco quanto oportunidade.',
            flags: [
                { label: 'Apoiou PEC 15/2025 (Limita ITBI)', severity: 'ALTO' },
                { label: 'Base eleitoral em municípios < 50k hab.', severity: 'BAIXO' },
                { label: 'Relação com agenda de prefeitos de AL', severity: 'BAIXO' },
            ],
            recommendation: 'Engajar pessoalmente para entender posição sobre PL 5473. Apresentar dados de impacto em municípios alagoanos.',
        },
    },
};

const DEFAULT_DATA = {
    name: 'Parlamentar', role: 'Cargo', party: '—', state: '—', house: 'CAMARA',
    alignment: 50, risk: 'MÉDIO', mandate: '2023-2027', commission: '—', bio: '—',
    keyStats: [], projects: [], votes: [], riskAnalysis: { overallRisk: 'MÉDIO', aiSummary: '—', flags: [], recommendation: '—' },
};

const POS_MAP: Record<string, string> = { BLOCK: '⛔ Barrar', SUPPORT: '✅ Apoio', WATCH: '👁 Monitorar' };
const VOTE_COLOR: Record<string, string> = { SIM: '#4ade80', NÃO: '#f87171', ABSTENÇÃO: '#fbbf24' };
const RISK_COLOR: Record<string, string> = { BAIXO: '#4ade80', MÉDIO: '#fbbf24', ALTO: '#f87171' };

type Tab = 'projetos' | 'votos' | 'risco';

export default function StakeholdersDetailPage() {
    const params = useParams();
    const id = (params?.id as string) || '';
    const initialData = MOCK_DB[id] || DEFAULT_DATA;

    const [data, setData] = useState(initialData);
    const [tab, setTab] = useState<Tab>('projetos');
    const [isEditing, setIsEditing] = useState(false);
    const [editForm, setEditForm] = useState(initialData);

    const alignColor = data.alignment >= 75 ? '#4ade80' : data.alignment >= 50 ? '#fbbf24' : '#f87171';

    const handleSave = () => {
        setData(editForm);
        setIsEditing(false);
        // Em um app real, aqui faríamos o update no Firestore
        console.log('Salvando dados:', editForm);
    };

    return (
        <div className="min-h-screen" style={{ background: '#09090b' }}>
            {/* ── BACK ── */}
            <div className="px-8 pt-6 flex justify-between items-center">
                <Link href="/parlamentares" className="flex items-center gap-1.5 text-xs text-zinc-700 hover:text-zinc-400 transition-colors">
                    <ArrowLeft className="w-3.5 h-3.5" /> Diretório de Stakeholders
                </Link>
                <button
                    onClick={() => isEditing ? handleSave() : setIsEditing(true)}
                    className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${isEditing ? 'bg-emerald-600 text-white' : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'}`}
                >
                    {isEditing ? 'Salvar Alterações' : 'Editar Informações'}
                </button>
            </div>

            {/* ── PROFILE HEADER ── */}
            <header className="px-8 pt-5 pb-6 border-b border-zinc-900">
                <div className="flex items-start gap-5">
                    {/* Avatar */}
                    <div className="w-20 h-20 rounded-2xl flex items-center justify-center text-3xl font-bold text-zinc-400 border border-zinc-800 flex-shrink-0" style={{ background: '#18181b' }}>
                        {data.name.charAt(0)}
                    </div>
                    {/* Identity */}
                    <div className="flex-1">
                        <div className="flex items-center gap-3 flex-wrap mb-1">
                            {isEditing ? (
                                <div className="flex flex-col gap-1">
                                    <label htmlFor="edit-name" className="sr-only">Nome do Stakeholder</label>
                                    <input
                                        id="edit-name"
                                        title="Nome do Stakeholder"
                                        placeholder="Ex: Arthur Lira"
                                        className="text-2xl font-extrabold bg-zinc-900 border border-zinc-800 text-zinc-50 rounded px-2 py-1 focus:border-orange-500 outline-none"
                                        value={editForm.name}
                                        onChange={e => setEditForm({ ...editForm, name: e.target.value })}
                                    />
                                </div>
                            ) : (
                                <h1 className="text-2xl font-extrabold text-zinc-50">{data.name}</h1>
                            )}
                            <span className="text-sm font-bold px-2.5 py-1 rounded-full border border-zinc-800 text-zinc-500" style={{ background: '#18181b' }}>
                                {isEditing ? (
                                    <>
                                        <label htmlFor="edit-party" className="sr-only">Partido</label>
                                        <input
                                            id="edit-party"
                                            title="Partido"
                                            placeholder="Ex: PP"
                                            className="bg-transparent border-none w-20 focus:outline-none focus:ring-1 focus:ring-orange-500/30 rounded"
                                            value={editForm.party}
                                            onChange={e => setEditForm({ ...editForm, party: e.target.value })}
                                        />
                                    </>
                                ) : data.party} · {data.state}
                            </span>
                            {!isEditing && (
                                <span className="text-sm font-bold px-2.5 py-1 rounded-full" style={{ color: RISK_COLOR[data.risk], background: `${RISK_COLOR[data.risk]}15`, border: `1px solid ${RISK_COLOR[data.risk]}30` }}>
                                    Risco {data.risk}
                                </span>
                            )}
                        </div>
                        {isEditing ? (
                            <div className="space-y-3 mt-3">
                                <div className="flex flex-col gap-1">
                                    <label htmlFor="edit-role" className="text-[10px] text-zinc-600 font-bold uppercase">Cargo</label>
                                    <input
                                        id="edit-role"
                                        title="Cargo"
                                        placeholder="Ex: Deputado Federal"
                                        className="block w-full text-zinc-400 text-sm bg-zinc-900 border border-zinc-800 rounded px-3 py-2 focus:border-orange-500 outline-none"
                                        value={editForm.role}
                                        onChange={e => setEditForm({ ...editForm, role: e.target.value })}
                                    />
                                </div>
                                <div className="flex flex-col gap-1">
                                    <label htmlFor="edit-bio" className="text-[10px] text-zinc-600 font-bold uppercase">Biografia</label>
                                    <textarea
                                        id="edit-bio"
                                        title="Biografia"
                                        placeholder="Breve descrição do stakeholder..."
                                        className="block w-full text-zinc-500 text-xs bg-zinc-900 border border-zinc-800 rounded px-3 py-2 h-28 focus:border-orange-500 outline-none resize-none"
                                        value={editForm.bio}
                                        onChange={e => setEditForm({ ...editForm, bio: e.target.value })}
                                    />
                                </div>
                            </div>
                        ) : (
                            <>
                                <p className="text-zinc-600 text-sm">
                                    {data.role} · {data.house === 'PREFEITOS' ? 'Gestão Municipal' : data.house === 'CAMARA' ? 'Câmara dos Deputados' : 'Senado Federal'} · Mandato {data.mandate}
                                </p>
                                <p className="text-zinc-500 text-xs mt-1.5 max-w-2xl leading-relaxed">{data.bio}</p>
                            </>
                        )}
                    </div>
                    {/* Alignment Meter */}
                    {!isEditing && (
                        <div className="flex-shrink-0 text-right">
                            <p className="text-3xl font-extrabold" style={{ color: alignColor }}>{data.alignment}%</p>
                            <p className="text-xs text-zinc-700 mt-0.5">Alinhamento</p>
                            <p className="text-[10px] text-zinc-800">Municipalista</p>
                        </div>
                    )}
                </div>

                {/* KPI Row */}
                {!isEditing && data.keyStats.length > 0 && (
                    <div className="grid grid-cols-4 gap-3 mt-5">
                        {data.keyStats.map((s: any) => (
                            <div key={s.label} className="p-3 rounded-xl border border-zinc-900" style={{ background: '#111114' }}>
                                <p className="text-xl font-extrabold text-zinc-50">{s.value}</p>
                                <p className="text-[10px] text-zinc-700 mt-0.5">{s.label}</p>
                                <p className={`text-[10px] mt-1 ${s.up ? 'text-emerald-600' : 'text-red-600'}`}>{s.delta}</p>
                            </div>
                        ))}
                    </div>
                )}
            </header>

            {/* ── TABS ── */}
            <nav className="px-8 border-b border-zinc-900 flex gap-0">
                {([['projetos', 'Projetos de Lei'], ['votos', 'Histórico de Votos'], ['risco', 'Análise de Risco']] as [Tab, string][]).map(([t, label]) => (
                    <button key={t} onClick={() => setTab(t)}
                        className={`px-5 py-3.5 text-sm font-semibold border-b-2 transition-all ${tab === t
                            ? 'border-orange-500 text-orange-400'
                            : 'border-transparent text-zinc-600 hover:text-zinc-300'}`}>
                        {label}
                    </button>
                ))}
            </nav>

            {/* ── TAB CONTENT ── */}
            <main className="px-8 py-6 animate-fade-in">

                {/* PROJETOS */}
                {tab === 'projetos' && (
                    <section aria-label="Projetos de Lei">
                        <p className="text-xs text-zinc-700 mb-4">{data.projects.length} proposições monitoradas vinculadas a este parlamentar</p>
                        <div className="space-y-2">
                            {data.projects.map((p: any) => (
                                <Link key={p.id} href={`/proposicao/${p.id}`}
                                    className="flex items-center gap-4 p-4 rounded-xl border border-zinc-900 hover:border-zinc-800 transition-all group"
                                    style={{ background: '#111114' }}>
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2 mb-0.5">
                                            <span className="text-sm font-bold text-zinc-200 group-hover:text-zinc-50">{p.name}</span>
                                            {p.authored && <span className="text-[9px] font-bold text-zinc-600 border border-zinc-800 px-1.5 py-0.5 rounded">AUTORIA</span>}
                                        </div>
                                        <p className="text-xs text-zinc-600">{p.desc}</p>
                                    </div>
                                    <span className="text-xs font-bold px-2.5 py-1 rounded-full border" style={{
                                        color: p.position === 'BLOCK' ? '#f87171' : '#4ade80',
                                        background: p.position === 'BLOCK' ? 'rgba(239,68,68,0.1)' : 'rgba(74,222,128,0.1)',
                                        borderColor: p.position === 'BLOCK' ? 'rgba(239,68,68,0.25)' : 'rgba(74,222,128,0.25)',
                                    }}>{POS_MAP[p.position] || p.position}</span>
                                    <ChevronRight className="w-4 h-4 text-zinc-800 group-hover:text-zinc-600" />
                                </Link>
                            ))}
                        </div>
                    </section>
                )}

                {/* VOTOS */}
                {tab === 'votos' && (
                    <section aria-label="Histórico de votos">
                        <p className="text-xs text-zinc-700 mb-4">{data.votes.length} votos registrados em proposições monitoradas</p>
                        <div className="space-y-2">
                            {data.votes.map((v: any, i: number) => (
                                <article key={i} className="flex items-center gap-4 p-4 rounded-xl border border-zinc-900" style={{ background: '#111114' }}>
                                    <div className="flex-shrink-0 w-16 text-center">
                                        <span className="text-sm font-extrabold" style={{ color: VOTE_COLOR[v.vote] }}>{v.vote}</span>
                                    </div>
                                    <div className="flex-1">
                                        <p className="text-sm font-bold text-zinc-300">{v.pl}</p>
                                        <p className="text-xs text-zinc-600">{v.desc}</p>
                                    </div>
                                    <div className="text-right flex-shrink-0">
                                        <p className="text-[10px] font-mono text-zinc-700">{v.date}</p>
                                        <div className="flex items-center justify-end gap-1 mt-1">
                                            {v.aligned
                                                ? <><CheckCircle2 className="w-3 h-3 text-emerald-600" /><span className="text-[10px] text-emerald-700">Alinhado FNP</span></>
                                                : <><XCircle className="w-3 h-3 text-red-700" /><span className="text-[10px] text-red-700">Contra FNP</span></>}
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </div>
                    </section>
                )}

                {/* RISCO */}
                {tab === 'risco' && (
                    <section aria-label="Análise de risco" className="max-w-3xl space-y-5">
                        {/* Overall Risk */}
                        <div className="flex items-center gap-4 p-5 rounded-2xl border" style={{
                            background: 'rgba(242,101,34,0.04)',
                            borderColor: 'rgba(242,101,34,0.15)'
                        }}>
                            <div className="w-14 h-14 rounded-xl flex items-center justify-center text-2xl font-extrabold flex-shrink-0" style={{
                                color: RISK_COLOR[data.riskAnalysis.overallRisk],
                                background: `${RISK_COLOR[data.riskAnalysis.overallRisk]}10`,
                                border: `1px solid ${RISK_COLOR[data.riskAnalysis.overallRisk]}25`,
                            }}>
                                {data.riskAnalysis.overallRisk[0]}
                            </div>
                            <div>
                                <p className="text-sm font-bold text-zinc-200 mb-0.5">Risco {data.riskAnalysis.overallRisk}</p>
                                <p className="text-xs text-zinc-500 leading-relaxed">{data.riskAnalysis.aiSummary}</p>
                            </div>
                        </div>

                        {/* Flags */}
                        <div>
                            <p className="text-xs font-bold text-zinc-700 uppercase tracking-wider mb-3">Sinalizadores de Risco</p>
                            <div className="space-y-2">
                                {data.riskAnalysis.flags.map((f: any, i: number) => (
                                    <div key={i} className="flex items-center gap-3 p-3 rounded-lg border border-zinc-900" style={{ background: '#111114' }}>
                                        <AlertTriangle className="w-4 h-4 flex-shrink-0" style={{ color: RISK_COLOR[f.severity] }} />
                                        <span className="text-sm text-zinc-400">{f.label}</span>
                                        <span className="ml-auto text-[10px] font-bold" style={{ color: RISK_COLOR[f.severity] }}>{f.severity}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Recommendation */}
                        <div className="p-4 rounded-xl bg-zinc-900 border border-zinc-800">
                            <p className="text-xs font-bold text-zinc-600 uppercase tracking-wider mb-2">🎯 Recomendação Estratégica</p>
                            <p className="text-sm text-zinc-300 leading-relaxed">{data.riskAnalysis.recommendation}</p>
                        </div>
                    </section>
                )}
            </main>
        </div>
    );
}
