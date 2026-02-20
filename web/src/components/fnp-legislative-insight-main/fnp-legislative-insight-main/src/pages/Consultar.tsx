import { useState } from "react";
import { Send, Bot, User, BookOpen, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

interface Message {
  role: "user" | "ai";
  content: string;
  sources?: { ref: string; desc: string }[];
}

const initialMessages: Message[] = [
  {
    role: "ai",
    content:
      "Olá! Sou o assistente de inteligência legislativa da FNP. Posso analisar proposições, comparar impactos municipais e consultar a legislação vigente. Como posso ajudar?",
  },
  {
    role: "user",
    content: "Qual o impacto do PL 5473/2025 na arrecadação dos municípios de pequeno porte?",
  },
  {
    role: "ai",
    content: `O **PL 5473/2025** propõe alterações significativas nas regras do ISS que impactam diretamente os municípios com população inferior a 200 mil habitantes.

**Principais impactos identificados:**

1. **Redução de arrecadação**: Estimativa de queda de 12-18% na receita de ISS para municípios de pequeno porte, segundo projeções da CNM.

2. **Transferência de competência tributária**: O projeto centraliza a cobrança do ISS no município do tomador do serviço, prejudicando cidades-sede de empresas prestadoras.

3. **Impacto fiscal**: Sem mecanismo de compensação previsto, o déficit estimado é de R$ 2,3 bilhões/ano para o conjunto dos municípios afetados.

**Recomendação FNP**: Posição de **BARRAR**. Sugere-se emenda substitutiva com mecanismo de transição de 5 anos e fundo compensatório.`,
    sources: [
      { ref: "CF88 - Art. 156, III", desc: "Competência municipal para ISS" },
      { ref: "LC 116/2003 - Art. 3º", desc: "Local da prestação do serviço" },
      { ref: "RICD - Art. 155", desc: "Tramitação de matéria tributária" },
      { ref: "Nota Técnica CNM 47/2025", desc: "Projeção de impacto fiscal" },
    ],
  },
];

export default function Consultar() {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [input, setInput] = useState("");

  const handleSend = () => {
    if (!input.trim()) return;
    setMessages((prev) => [...prev, { role: "user", content: input }]);
    setInput("");
    // Simulate AI response
    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          role: "ai",
          content:
            "Analisando sua consulta... Esta é uma demonstração do protótipo. Em produção, a resposta seria gerada pela IA com base na legislação vigente e nos dados do sistema FNP-Intel.",
          sources: [
            { ref: "CF88 - Art. 30", desc: "Competência dos Municípios" },
          ],
        },
      ]);
    }, 1200);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-3rem)]">
      {/* Header */}
      <div className="p-4 border-b border-border shrink-0">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-lg font-bold text-foreground">Consultar IA</h1>
          <p className="text-xs text-muted-foreground">
            Terminal de inteligência legislativa • Base: CF88, Leis Complementares, Regimentos
          </p>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-auto p-4">
        <div className="max-w-3xl mx-auto space-y-4">
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`flex gap-3 animate-fade-in ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              {msg.role === "ai" && (
                <div className="w-7 h-7 rounded-md bg-secondary flex items-center justify-center shrink-0 mt-1">
                  <Bot className="w-4 h-4 text-primary" />
                </div>
              )}

              <div
                className={`max-w-[85%] ${
                  msg.role === "user"
                    ? "bg-secondary rounded-2xl rounded-br-sm px-4 py-3"
                    : "glass-strong rounded-2xl rounded-bl-sm px-4 py-3"
                }`}
              >
                <div className="text-sm text-foreground leading-relaxed whitespace-pre-line">
                  {msg.content.split(/(\*\*.*?\*\*)/).map((part, j) =>
                    part.startsWith("**") && part.endsWith("**") ? (
                      <strong key={j} className="font-semibold">{part.slice(2, -2)}</strong>
                    ) : (
                      <span key={j}>{part}</span>
                    )
                  )}
                </div>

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
                          <code className="font-mono text-primary text-[10px]">{src.ref}</code>
                          <span className="text-muted-foreground">—</span>
                          <span className="text-muted-foreground">{src.desc}</span>
                        </div>
                      ))}
                    </CollapsibleContent>
                  </Collapsible>
                )}
              </div>

              {msg.role === "user" && (
                <div className="w-7 h-7 rounded-md bg-secondary flex items-center justify-center shrink-0 mt-1">
                  <User className="w-4 h-4 text-foreground" />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Input */}
      <div className="p-4 border-t border-border shrink-0">
        <div className="max-w-3xl mx-auto">
          <div className="glass-strong flex items-center gap-2 p-2 focus-within:ring-1 focus-within:ring-primary/50 transition-shadow">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSend()}
              placeholder="Consulte a legislação, analise impactos..."
              className="flex-1 bg-transparent border-0 outline-none text-sm text-foreground placeholder:text-muted-foreground px-2"
            />
            <Button
              size="sm"
              onClick={handleSend}
              className="bg-primary hover:bg-primary/90 text-primary-foreground animate-pulse-glow"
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
