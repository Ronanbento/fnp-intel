import { ArrowLeft, AlertTriangle, DollarSign, Clock, Users, FileText, Scale } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Link } from "react-router-dom";
import { Separator } from "@/components/ui/separator";

const docLines = [
  { type: "normal", text: "PROJETO DE LEI Nº 5.473, DE 2025" },
  { type: "normal", text: "" },
  { type: "normal", text: '(Do Sr. Deputado Federal Exemplo da Silva)' },
  { type: "normal", text: "" },
  { type: "normal", text: "Altera a Lei Complementar nº 116, de 31 de julho de" },
  { type: "normal", text: "2003, para modificar as regras de incidência do" },
  { type: "normal", text: "Imposto sobre Serviços de Qualquer Natureza - ISS." },
  { type: "normal", text: "" },
  { type: "normal", text: "O CONGRESSO NACIONAL decreta:" },
  { type: "normal", text: "" },
  { type: "removal", text: '  Art. 3º O serviço considera-se prestado, e o imposto,' },
  { type: "removal", text: "  devido, no local do estabelecimento prestador ou," },
  { type: "removal", text: "  na falta do estabelecimento, no local do domicílio" },
  { type: "removal", text: "  do prestador." },
  { type: "normal", text: "" },
  { type: "addition", text: '  Art. 3º O serviço considera-se prestado, e o imposto,' },
  { type: "addition", text: "  devido, no local do domicílio do tomador do serviço," },
  { type: "addition", text: "  independentemente do local do estabelecimento" },
  { type: "addition", text: "  prestador." },
  { type: "normal", text: "" },
  { type: "addition", text: "  § 1º Para fins desta Lei Complementar, considera-se" },
  { type: "addition", text: "  tomador do serviço a pessoa jurídica ou física que" },
  { type: "addition", text: "  efetuar o pagamento pelo serviço prestado." },
  { type: "normal", text: "" },
  { type: "normal", text: "  Art. 4º Esta Lei Complementar entra em vigor na data" },
  { type: "removal", text: "  de sua publicação." },
  { type: "addition", text: "  do primeiro dia do exercício financeiro subsequente" },
  { type: "addition", text: "  ao de sua publicação." },
  { type: "normal", text: "" },
  { type: "normal", text: "  Art. 5º Revogam-se as disposições em contrário." },
  { type: "normal", text: "" },
  { type: "normal", text: "Sala das Sessões, 14 de fevereiro de 2025." },
  { type: "normal", text: "" },
  { type: "normal", text: "Deputado Exemplo da Silva" },
  { type: "normal", text: "Partido/UF" },
];

const metadata = [
  { label: "Autor", value: "Dep. Exemplo da Silva", icon: Users },
  { label: "Apresentação", value: "14/02/2025", icon: Clock },
  { label: "Regime", value: "Urgência", icon: Scale },
  { label: "Comissão", value: "CFT", icon: FileText },
];

export default function LegisParser() {
  return (
    <div className="flex flex-col h-[calc(100vh-3rem)]">
      {/* Header */}
      <div className="p-4 border-b border-border shrink-0 flex items-center gap-3">
        <Link to="/proposicoes" className="text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-bold text-foreground">PL 5473/2025</h1>
            <Badge className="bg-primary/15 text-primary border-primary/30 text-[10px]">
              Barrar
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">Reforma Tributária Municipal — ISS</p>
        </div>
      </div>

      {/* Split Pane */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left: Impact Summary */}
        <div className="w-[30%] min-w-[280px] border-r border-border overflow-auto p-4 space-y-4">
          {/* Risk */}
          <div className="glass p-4 space-y-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-primary" />
              <span className="text-xs font-semibold text-foreground">Nível de Risco</span>
            </div>
            <div className="flex items-end gap-2">
              <span className="text-3xl font-bold text-primary">87%</span>
              <span className="text-xs text-muted-foreground mb-1">Crítico</span>
            </div>
            <Progress value={87} className="h-2 bg-secondary" />
          </div>

          {/* Financial Impact */}
          <div className="glass p-4 space-y-2">
            <div className="flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-primary" />
              <span className="text-xs font-semibold text-foreground">Impacto Financeiro</span>
            </div>
            <p className="text-2xl font-bold text-foreground">
              R$ 2,3 <span className="text-sm text-muted-foreground font-normal">bi/ano</span>
            </p>
            <p className="text-[10px] text-muted-foreground">
              Perda estimada de arrecadação para o conjunto dos municípios afetados
            </p>
          </div>

          {/* Position */}
          <div className="glass p-4 space-y-2">
            <span className="text-xs font-semibold text-foreground">Posição FNP</span>
            <div className="flex items-center gap-2 mt-1">
              <div className="w-2 h-2 rounded-full bg-primary" />
              <span className="text-sm font-semibold text-primary">BARRAR</span>
            </div>
            <p className="text-[10px] text-muted-foreground leading-relaxed">
              Recomenda-se emenda substitutiva com mecanismo de transição de 5 anos e criação de fundo compensatório.
            </p>
          </div>

          <Separator className="bg-border" />

          {/* Metadata */}
          <div className="space-y-3">
            <span className="text-[10px] uppercase tracking-widest text-muted-foreground">Metadados</span>
            {metadata.map((item) => (
              <div key={item.label} className="flex items-center gap-3">
                <item.icon className="w-3.5 h-3.5 text-muted-foreground" />
                <div>
                  <p className="text-[10px] text-muted-foreground">{item.label}</p>
                  <p className="text-xs text-foreground">{item.value}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Document Viewer */}
        <div className="flex-1 overflow-auto p-4">
          <div className="glass-strong p-6">
            <div className="font-mono text-[13px] leading-relaxed space-y-0">
              {docLines.map((line, i) => (
                <div
                  key={i}
                  className={`px-3 py-0.5 rounded-sm ${
                    line.type === "addition"
                      ? "bg-accent/10 text-accent border-l-2 border-accent"
                      : line.type === "removal"
                      ? "bg-primary/10 text-primary/70 border-l-2 border-primary line-through"
                      : "text-foreground"
                  }`}
                >
                  <span className="text-muted-foreground/40 select-none inline-block w-8 text-right mr-4 text-[10px]">
                    {i + 1}
                  </span>
                  {line.text || "\u00A0"}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
