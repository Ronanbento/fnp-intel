'use client';
import { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Loader2, BookOpen, ChevronDown, AlertCircle, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';

/* ──────────────────── Types ──────────────────── */
interface Source {
    id: string;
    source: string;
    hierarchy?: string;
    score?: number;
    snippet?: string;
}

interface Message {
    role: 'user' | 'assistant' | 'system';
    content: string;
    sources?: Source[];
    warning?: string;
    timestamp: Date;
}

const SUGGESTIONS = [
    "Qual o quórum para aprovar uma PEC na Câmara?",
    "Como funciona o regime de urgência no Regimento Interno?",
    "Quais são as competências dos municípios na Constituição Federal?",
    "O que diz o Art. 155 do RICD sobre urgência?",
    "Como funciona o trâmite de uma Medida Provisória?",
    "O que é o Fundo de Participação dos Municípios (FPM)?",
];

/* ──────────────────── Bold renderer ──────────────────── */
function RichText({ text }: { text: string }) {
    return (
        <span>
            {text.split(/(\*\*.*?\*\*)/).map((part, j) =>
                part.startsWith('**') && part.endsWith('**') ? (
                    <strong key={j} className="font-semibold">{part.slice(2, -2)}</strong>
                ) : (
                    <span key={j}>{part}</span>
                )
            )}
        </span>
    );
}

/* ──────────────────── Main ──────────────────── */
export default function ConsultarPage() {
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
    }, [messages]);

    async function handleSubmit(questionOverride?: string) {
        const question = questionOverride || input.trim();
        if (!question || isLoading) return;

        const userMsg: Message = { role: 'user', content: question, timestamp: new Date() };
        setMessages(prev => [...prev, userMsg]);
        setInput('');
        setIsLoading(true);

        try {
            const res = await fetch('/api/consult', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ question }),
            });

            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();

            const assistantMsg: Message = {
                role: 'assistant',
                content: data.answer || 'Sem resposta.',
                sources: data.sources,
                warning: data.warning,
                timestamp: new Date(),
            };
            setMessages(prev => [...prev, assistantMsg]);
        } catch (err: any) {
            console.error('API Error:', err);
            setMessages(prev => [...prev, {
                role: 'system',
                content: `⚠️ Erro ao consultar: ${err.message}. O servidor pode estar iniciando ou as credenciais precisam ser configuradas.`,
                timestamp: new Date(),
            }]);
        } finally {
            setIsLoading(false);
        }
    }

    return (
        <div className="flex flex-col h-[calc(100vh-3rem)]">
            {/* Header */}
            <div className="p-4 border-b border-border shrink-0">
                <div className="max-w-3xl mx-auto flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-fnp-orange to-orange-600 flex items-center justify-center">
                        <Sparkles className="w-4 h-4 text-white" />
                    </div>
                    <div>
                        <h1 className="text-lg font-bold text-foreground">Consultar IA</h1>
                        <p className="text-xs text-muted-foreground">
                            Terminal de inteligência legislativa • Base: CF88, RICD, RISF, RCCN
                        </p>
                    </div>
                </div>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 overflow-auto p-4">
                {messages.length === 0 ? (
                    /* Empty state */
                    <div className="max-w-2xl mx-auto text-center py-16">
                        <div className="w-16 h-16 rounded-2xl glass flex items-center justify-center mx-auto mb-6">
                            <BookOpen className="w-7 h-7 text-muted-foreground" />
                        </div>
                        <h2 className="text-xl font-semibold text-foreground mb-2">
                            Pergunte sobre legislação
                        </h2>
                        <p className="text-sm text-muted-foreground mb-8 max-w-md mx-auto">
                            Consulte a Constituição Federal, Regimentos Internos da Câmara, do Senado e do Congresso Nacional com inteligência artificial.
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-w-lg mx-auto">
                            {SUGGESTIONS.map((s, i) => (
                                <button
                                    key={i}
                                    onClick={() => handleSubmit(s)}
                                    className="text-left p-3 glass hover:border-primary/30 transition-all text-xs text-muted-foreground hover:text-foreground"
                                >
                                    {s}
                                </button>
                            ))}
                        </div>
                    </div>
                ) : (
                    /* Chat messages */
                    <div className="max-w-3xl mx-auto space-y-4">
                        {messages.map((msg, i) => (
                            <div
                                key={i}
                                className={`flex gap-3 animate-fade-in ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                            >
                                {msg.role !== 'user' && (
                                    <div className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 mt-1 ${msg.role === 'system'
                                        ? 'bg-fnp-yellow/10'
                                        : 'bg-gradient-to-br from-fnp-orange to-orange-600'
                                        }`}>
                                        {msg.role === 'system'
                                            ? <AlertCircle className="w-4 h-4 text-fnp-yellow" />
                                            : <Bot className="w-4 h-4 text-white" />
                                        }
                                    </div>
                                )}

                                <div className={`max-w-[85%] ${msg.role === 'user'
                                    ? 'bg-secondary rounded-2xl rounded-br-sm px-4 py-3'
                                    : msg.role === 'system'
                                        ? 'bg-fnp-yellow/10 border border-fnp-yellow/20 rounded-2xl rounded-bl-sm px-4 py-3'
                                        : 'glass-strong rounded-2xl rounded-bl-sm px-4 py-3'
                                    }`}>
                                    <div className="text-sm text-foreground leading-relaxed whitespace-pre-line">
                                        <RichText text={msg.content} />
                                    </div>

                                    {/* Sources collapsible */}
                                    {msg.sources && msg.sources.length > 0 && (
                                        <Collapsible className="mt-3 pt-3 border-t border-border">
                                            <CollapsibleTrigger className="flex items-center gap-1.5 text-[10px] text-muted-foreground hover:text-foreground transition-colors group">
                                                <BookOpen className="w-3 h-3" />
                                                <span>Fontes Consultadas ({msg.sources.length})</span>
                                                <ChevronDown className="w-3 h-3 group-data-[state=open]:rotate-180 transition-transform" />
                                            </CollapsibleTrigger>
                                            <CollapsibleContent className="mt-2 space-y-1">
                                                {msg.sources.map((src, k) => (
                                                    <div
                                                        key={k}
                                                        className="flex items-center gap-2 text-[11px] py-1 px-2 rounded bg-secondary/50"
                                                    >
                                                        <code className="font-mono text-primary text-[10px]">{src.source}</code>
                                                        {(src.hierarchy || (src as any).full_hierarchy) && (
                                                            <>
                                                                <span className="text-muted-foreground">—</span>
                                                                <span className="text-muted-foreground">{src.hierarchy || (src as any).full_hierarchy}</span>
                                                            </>
                                                        )}
                                                    </div>
                                                ))}
                                            </CollapsibleContent>
                                        </Collapsible>
                                    )}

                                    {msg.warning && (
                                        <div className="mt-2 text-[10px] text-fnp-yellow flex items-center gap-1">
                                            <AlertCircle className="w-3 h-3" /> Busca semântica indisponível
                                        </div>
                                    )}
                                </div>

                                {msg.role === 'user' && (
                                    <div className="w-7 h-7 rounded-md bg-secondary flex items-center justify-center shrink-0 mt-1">
                                        <User className="w-4 h-4 text-foreground" />
                                    </div>
                                )}
                            </div>
                        ))}

                        {/* Loading indicator */}
                        {isLoading && (
                            <div className="flex gap-3 animate-fade-in">
                                <div className="w-7 h-7 rounded-md bg-gradient-to-br from-fnp-orange to-orange-600 flex items-center justify-center shrink-0">
                                    <Bot className="w-4 h-4 text-white" />
                                </div>
                                <div className="glass-strong rounded-2xl rounded-bl-sm px-4 py-3 flex items-center gap-2">
                                    <Loader2 className="w-4 h-4 animate-spin text-primary" />
                                    <span className="text-xs text-muted-foreground">Consultando base legislativa...</span>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Input */}
            <div className="p-4 border-t border-border shrink-0">
                <div className="max-w-3xl mx-auto">
                    <div className="glass-strong flex items-center gap-2 p-2 focus-within:ring-1 focus-within:ring-primary/50 transition-shadow">
                        <input
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
                            placeholder="Consulte a legislação, analise impactos..."
                            disabled={isLoading}
                            className="flex-1 bg-transparent border-0 outline-none text-sm text-foreground placeholder:text-muted-foreground px-2 disabled:opacity-50"
                        />
                        <Button
                            size="sm"
                            onClick={() => handleSubmit()}
                            disabled={isLoading || !input.trim()}
                            className="bg-primary hover:bg-primary/90 text-primary-foreground"
                        >
                            <Send className="w-4 h-4" />
                        </Button>
                    </div>
                    <p className="text-[10px] text-muted-foreground text-center mt-2">
                        FNP-Intel IA • Respostas baseadas na legislação vigente • Não constitui parecer jurídico
                    </p>
                </div>
            </div>
        </div>
    );
}
