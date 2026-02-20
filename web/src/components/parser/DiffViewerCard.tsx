'use client';

import React from 'react';
import { FileDiff, Minus, Plus, ArrowRight } from 'lucide-react';

export function DiffViewerCard() {
    const diffs = [
        {
            lineNum: 12,
            original: 'O Prefeito Municipal poderá, <del>a qualquer tempo</del>, decretar...',
            revised: 'O Prefeito Municipal poderá, <ins>mediante aprovação da Câmara</ins>, decretar...',
            rawOld: 'a qualquer tempo',
            rawNew: 'mediante aprovação da Câmara',
            context: 'O Prefeito Municipal poderá, {}, decretar...',
        },
        {
            lineNum: 45,
            original: 'Art. 5º – Esta lei entra em vigor <del>na data de sua publicação</del>.',
            revised: 'Art. 5º – Esta lei entra em vigor <ins>após 90 (noventa) dias</ins> de sua publicação.',
            rawOld: 'na data de sua publicação',
            rawNew: 'após 90 (noventa) dias de sua publicação',
            context: 'Art. 5º – {}.',
        },
    ];

    return (
        <div className="border border-zinc-800 rounded-xl overflow-hidden bg-zinc-900/20">
            {/* Toolbar */}
            <div className="bg-zinc-900 border-b border-zinc-800 px-4 py-2.5 flex items-center justify-between">
                <div className="flex items-center gap-2 text-zinc-400">
                    <FileDiff className="w-4 h-4" />
                    <span className="text-xs font-semibold uppercase tracking-wider">Diff — Original vs. Substitutivo do Relator</span>
                </div>
                <div className="flex items-center gap-3 text-xs">
                    <span className="flex items-center gap-1 text-red-400"><Minus className="w-3 h-3" /> Removido</span>
                    <span className="flex items-center gap-1 text-emerald-400"><Plus className="w-3 h-3" /> Adicionado</span>
                </div>
            </div>

            {/* Diff rows */}
            <div className="font-mono text-xs leading-relaxed divide-y divide-zinc-900">
                {diffs.map((diff, i) => (
                    <div key={i}>
                        {/* Hunk header */}
                        <div className="px-4 py-1 bg-zinc-900/80 text-zinc-600 text-[10px]">
                            @@ linha {diff.lineNum} @@
                        </div>
                        {/* Removed line */}
                        <div className="flex items-start gap-3 px-4 py-2 bg-red-950/20 border-l-2 border-red-700">
                            <Minus className="w-3 h-3 text-red-500 flex-shrink-0 mt-0.5" />
                            <span className="text-zinc-400">
                                {diff.context.replace('{}', '')}
                                <span className="bg-red-900/40 text-red-300 line-through decoration-red-600/60 px-0.5 rounded">
                                    {diff.rawOld}
                                </span>
                            </span>
                        </div>
                        {/* Added line */}
                        <div className="flex items-start gap-3 px-4 py-2 bg-emerald-950/15 border-l-2 border-emerald-700">
                            <Plus className="w-3 h-3 text-emerald-500 flex-shrink-0 mt-0.5" />
                            <span className="text-zinc-400">
                                {diff.context.replace('{}', '')}
                                <span className="bg-emerald-900/40 text-emerald-300 font-semibold px-0.5 rounded">
                                    {diff.rawNew}
                                </span>
                            </span>
                        </div>
                    </div>
                ))}
            </div>

            {/* Footer CTA */}
            <div className="bg-zinc-900/50 border-t border-zinc-800 px-4 py-2">
                <button className="text-xs text-[#F26522] hover:text-orange-400 font-medium flex items-center gap-1.5 transition-colors">
                    Ver diff completo do substitutivo <ArrowRight className="w-3 h-3" />
                </button>
            </div>
        </div>
    );
}
