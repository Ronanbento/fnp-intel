'use client';

import React from 'react';

interface EntityHighlighterProps {
    text: string;
}

export function EntityHighlighter({ text }: EntityHighlighterProps) {
    if (!text || text.trim().length === 0) {
        return (
            <div className="flex flex-col items-center justify-center h-64 border border-dashed border-zinc-800 rounded-xl mt-8 bg-zinc-900/20">
                <span className="text-zinc-600 font-mono text-sm">// Nenhum texto de lei disponível.</span>
                <span className="text-zinc-700 font-mono text-xs mt-1">// Execute o pipeline de sincronização.</span>
            </div>
        );
    }

    const lines = text.split('\n');

    const getLineStyle = (line: string): { cls: string; indent: string } => {
        const t = line.trim();
        if (!t) return { cls: '', indent: '' };
        if (/^(TÍTULO|CAPITULO|CAPÍTULO|LIVRO|PARTE|SEÇÃO)/i.test(t)) {
            return { cls: 'text-zinc-50 font-bold text-sm tracking-wider mt-8 mb-2 border-l-2 border-[#F26522] pl-4', indent: '' };
        }
        if (/^Art\.?\s?\d+/i.test(t)) {
            return { cls: 'text-zinc-100 font-semibold mt-5 mb-1 text-sm', indent: '' };
        }
        if (/^Parágrafo|^§\s?\d+/i.test(t)) {
            return { cls: 'text-zinc-300 italic mt-2', indent: 'ml-6' };
        }
        if (/^[IVXLCDM]+\s?[–\-]\s?/i.test(t)) {
            return { cls: 'text-zinc-400 mt-1', indent: 'ml-10' };
        }
        if (/^[a-z]\)\s/.test(t)) {
            return { cls: 'text-zinc-500 mt-0.5', indent: 'ml-14' };
        }
        // Regular paragraph
        return { cls: 'text-zinc-400 mt-1', indent: '' };
    };

    return (
        <div className="py-10 max-w-3xl mx-auto">
            {/* Line number gutter + text */}
            <div className="font-mono text-[13px] leading-7">
                {lines.map((line, idx) => {
                    if (!line.trim()) {
                        return <div key={idx} className="h-3" />;
                    }
                    const { cls, indent } = getLineStyle(line);
                    return (
                        <div
                            key={idx}
                            className={`group flex gap-4 hover:bg-zinc-900/30 transition-colors rounded px-2 -mx-2`}
                        >
                            {/* Line number */}
                            <span className="w-8 text-right text-zinc-800 select-none flex-shrink-0 text-xs leading-7 pt-[1px]">
                                {idx + 1}
                            </span>
                            {/* Content */}
                            <span className={`flex-1 select-text break-words ${cls} ${indent}`}>
                                {line.trim()}
                            </span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
