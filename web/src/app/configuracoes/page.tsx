'use client';

import React from 'react';
import { Settings, Sliders, Database, Shield } from 'lucide-react';

export default function ConfigPage() {
    return (
        <div className="p-8 bg-zinc-950 min-h-screen">
            <header className="mb-6">
                <h1 className="text-2xl font-extrabold text-zinc-50 flex items-center gap-2">
                    <Settings className="w-6 h-6 text-[#F26522]" />
                    Configurações do Sistema
                </h1>
                <p className="text-zinc-600 text-sm mt-0.5">Gestão de credenciais, LLMs e agendamento de sincronização</p>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
                <div className="p-6 rounded-2xl border border-zinc-800 bg-zinc-900">
                    <div className="flex items-center gap-3 mb-4">
                        <Database className="w-5 h-5 text-emerald-500" />
                        <h3 className="text-md font-bold text-zinc-200">Integração de Dados</h3>
                    </div>
                    <p className="text-sm text-zinc-500 mb-4">Gerencie as chaves de API do Congresso e manipule execuções do scraper de prefeitos locais manualmente.</p>
                    <button className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-md text-sm font-medium transition-colors">
                        Forçar Ingestão (masterPipeline)
                    </button>
                </div>

                <div className="p-6 rounded-2xl border border-zinc-800 bg-zinc-900">
                    <div className="flex items-center gap-3 mb-4">
                        <Sliders className="w-5 h-5 text-purple-500" />
                        <h3 className="text-md font-bold text-zinc-200">Motor RAG & LLM</h3>
                    </div>
                    <p className="text-sm text-zinc-500 mb-4">Painel de gerenciamento paramétrico (Temperatura, Tokens, Top-K) do Gemini Flash 2.0.</p>
                    <button className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-md text-sm font-medium transition-colors">
                        Ajustar Parâmetros Vertex AI
                    </button>
                </div>

                <div className="p-6 rounded-2xl border border-zinc-800 bg-zinc-900">
                    <div className="flex items-center gap-3 mb-4">
                        <Shield className="w-5 h-5 text-blue-500" />
                        <h3 className="text-md font-bold text-zinc-200">Segurança RBAC</h3>
                    </div>
                    <p className="text-sm text-zinc-500 mb-4">Gestão de papéis do Firebase Auth para Controle de Acesso Baseado em Cargos.</p>
                    <button className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-md text-sm font-medium transition-colors">
                        Gerenciar Permissões
                    </button>
                </div>
            </div>
        </div>
    );
}
