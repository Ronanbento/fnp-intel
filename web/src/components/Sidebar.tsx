'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
    LayoutDashboard,
    FileText,
    AlertTriangle,
    Users,
    Search,
    Activity,
    Bell
} from 'lucide-react';

const NAV_ITEMS = [
    { href: '/', label: 'Dashboard', icon: LayoutDashboard, sub: 'Visão geral' },
    { href: '/proposicoes', label: 'Proposições', icon: FileText, sub: '39 monitoradas' },
    { href: '/prioridades', label: 'Prioridades', icon: AlertTriangle, sub: 'Urgentes e bloqueios' },
    { href: '/parlamentares', label: 'Stakeholders', icon: Users, sub: 'Senados/Câmara/Prefeitos' },
    { href: '/consultar', label: 'Consultar RAG', icon: Search, sub: 'CF88, RICD, RISF' },
];

const SYS_ITEMS = [
    { href: '/alertas', label: 'Alertas', icon: Bell, sub: 'Notificações ativas' },
    { href: '/configuracoes', label: 'Configurações', icon: Activity, sub: 'Motor e sistema' },
];

export function Sidebar() {
    const pathname = usePathname();

    return (
        <aside className="w-64 min-h-screen flex flex-col fixed left-0 top-0 z-40 bg-zinc-950 border-r border-zinc-800">
            {/* Logo */}
            <div className="px-5 py-5 border-b border-zinc-800">
                <Link href="/" className="block group">
                    <h1 className="text-lg font-extrabold tracking-tight text-zinc-50">
                        FNP<span style={{ color: '#F26522' }}>-INTEL</span>
                    </h1>
                    <p className="text-[11px] text-zinc-600 mt-0.5 tracking-widest uppercase">
                        Monitor Legislativo
                    </p>
                </Link>
            </div>

            {/* Navigation */}
            <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
                <p className="px-3 text-[10px] font-bold text-zinc-700 uppercase tracking-widest mb-2">
                    Painel
                </p>
                {NAV_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const isActive = pathname === item.href ||
                        (item.href !== '/' && pathname?.startsWith(item.href));
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all group ${isActive
                                ? 'bg-zinc-900 border border-zinc-800'
                                : 'hover:bg-zinc-900/50 border border-transparent'
                                }`}
                        >
                            <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? 'text-[#F26522]' : 'text-zinc-600 group-hover:text-zinc-400'
                                }`} />
                            <div>
                                <span className={`block text-sm font-medium leading-none mb-0.5 ${isActive ? 'text-zinc-50' : 'text-zinc-400 group-hover:text-zinc-200'
                                    }`}>
                                    {item.label}
                                </span>
                                <span className="block text-[10px] text-zinc-700 leading-none">
                                    {item.sub}
                                </span>
                            </div>
                            {isActive && (
                                <div className="ml-auto w-1.5 h-1.5 rounded-full bg-[#F26522]" />
                            )}
                        </Link>
                    );
                })}
                <p className="px-3 text-[10px] font-bold text-zinc-700 uppercase tracking-widest mt-6 mb-2">
                    Sistema
                </p>
                {SYS_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const isActive = pathname === item.href;
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all group ${isActive
                                ? 'bg-zinc-900 border border-zinc-800'
                                : 'hover:bg-zinc-900/50 border border-transparent'
                                }`}
                        >
                            <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? 'text-[#F26522]' : 'text-zinc-600 group-hover:text-zinc-400'
                                }`} />
                            <div>
                                <span className={`block text-sm font-medium leading-none mb-0.5 ${isActive ? 'text-zinc-50' : 'text-zinc-400 group-hover:text-zinc-200'
                                    }`}>
                                    {item.label}
                                </span>
                                <span className="block text-[10px] text-zinc-700 leading-none">
                                    {item.sub}
                                </span>
                            </div>
                            {isActive && (
                                <div className="ml-auto w-1.5 h-1.5 rounded-full bg-[#F26522]" />
                            )}
                        </Link>
                    );
                })}
            </nav>

            {/* Footer */}
            <div className="px-5 py-4 border-t border-zinc-800">
                <div className="flex items-center gap-2">
                    <Activity className="w-3 h-3 text-emerald-500" />
                    <span className="text-[10px] text-zinc-500">Sistema ativo · Sync a cada 60min</span>
                </div>
                <div className="mt-2 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-[10px] font-mono text-zinc-700">
                        Alimentado por CF88 · RICD · RISF · RCCN
                    </span>
                </div>
            </div>
        </aside>
    );
}
