'use client';

import React from 'react';
import { Bell, AlertTriangle } from 'lucide-react';

export default function AlertasPage() {
    return (
        <div className="p-8 bg-zinc-950 min-h-screen">
            <header className="mb-6">
                <h1 className="text-2xl font-extrabold text-zinc-50 flex items-center gap-2">
                    <Bell className="w-6 h-6 text-[#F26522]" />
                    Central de Alertas
                </h1>
                <p className="text-zinc-600 text-sm mt-0.5">Notificações e gatilhos de inteligência legislativa</p>
            </header>

            <div className="flex flex-col items-center justify-center p-12 text-center rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/50 mt-12">
                <AlertTriangle className="w-12 h-12 text-zinc-600 mb-4" />
                <h2 className="text-lg font-bold text-zinc-300">Módulo em Desenvolvimento</h2>
                <p className="text-zinc-500 max-w-md mt-2 mb-6">
                    A infraestrutura de alertas ativos (E-mail, WhatsApp, Webhooks via Firebase Cloud Functions) está sendo modelada para a próxima etapa da arquitetura.
                </p>

                <div className="flex gap-4">
                    <button className="px-4 py-2 opacity-50 cursor-not-allowed bg-[#F26522]/20 text-[#F26522] rounded-md text-sm font-bold border border-[#F26522]/30">
                        Configurar Webhook Firebase
                    </button>
                </div>
            </div>
        </div>
    );
}
