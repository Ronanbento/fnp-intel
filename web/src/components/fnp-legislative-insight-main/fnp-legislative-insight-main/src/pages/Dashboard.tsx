import { Search, Eye, AlertTriangle, ShieldAlert, TrendingUp, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Link } from "react-router-dom";

const kpis = [
  { label: "Monitorados", value: "39", icon: Eye, color: "text-foreground" },
  { label: "Críticos", value: "3", icon: AlertTriangle, color: "text-destructive" },
  { label: "Para Barrar", value: "12", icon: ShieldAlert, color: "text-destructive" },
];

const propositions = [
  {
    id: "PL 5473/2025",
    title: "Reforma Tributária Municipal",
    position: "barrar" as const,
    risk: 87,
    summary: "Altera regras de ISS e impacta diretamente a arrecadação dos municípios com população inferior a 200 mil habitantes.",
    date: "14 Fev 2025",
    category: "Tributário",
  },
  {
    id: "PL 2891/2025",
    title: "Fundo Nacional de Infraestrutura",
    position: "apoio" as const,
    risk: 23,
    summary: "Cria fundo destinado a obras de saneamento e mobilidade urbana com repasses diretos aos municípios.",
    date: "10 Fev 2025",
    category: "Infraestrutura",
  },
  {
    id: "PL 1102/2025",
    title: "Piso Salarial de Agentes de Saúde",
    position: "barrar" as const,
    risk: 72,
    summary: "Estabelece piso salarial nacional sem previsão de compensação financeira pela União aos entes federativos.",
    date: "08 Fev 2025",
    category: "Saúde",
  },
  {
    id: "PEC 33/2025",
    title: "Autonomia Municipal Ampliada",
    position: "apoio" as const,
    risk: 15,
    summary: "Amplia a autonomia dos municípios para legislar sobre transporte público e políticas habitacionais locais.",
    date: "05 Fev 2025",
    category: "Administração",
  },
  {
    id: "PL 4420/2025",
    title: "Obrigatoriedade de Creches Noturnas",
    position: "barrar" as const,
    risk: 65,
    summary: "Obriga municípios a oferecer creches em horário noturno sem repasse de recursos federais correspondentes.",
    date: "01 Fev 2025",
    category: "Educação",
  },
  {
    id: "PL 3017/2025",
    title: "Programa Nacional de Digitalização",
    position: "apoio" as const,
    risk: 30,
    summary: "Institui programa de digitalização de serviços públicos municipais com incentivos fiscais e apoio técnico federal.",
    date: "28 Jan 2025",
    category: "Tecnologia",
  },
];

function PropositionCard({ prop }: { prop: typeof propositions[0] }) {
  const isBlock = prop.position === "barrar";

  return (
    <Link to="/legisparser" className="glass p-4 hover:border-primary/30 transition-all duration-200 group animate-fade-in block cursor-pointer">
      <div className="flex items-start justify-between mb-3">
        <div>
          <p className="font-mono text-xs text-muted-foreground">{prop.id}</p>
          <h3 className="text-sm font-semibold text-foreground mt-0.5 group-hover:text-primary transition-colors">
            {prop.title}
          </h3>
        </div>
        <Badge
          variant={isBlock ? "destructive" : "default"}
          className={isBlock
            ? "bg-destructive/15 text-destructive border-destructive/30 hover:bg-destructive/20"
            : "bg-accent/15 text-accent border-accent/30 hover:bg-accent/20"
          }
        >
          {isBlock ? "Barrar" : "Apoio"}
        </Badge>
      </div>

      <p className="text-xs text-muted-foreground leading-relaxed mb-3 line-clamp-2">
        {prop.summary}
      </p>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-[10px]">
          <span className="text-muted-foreground">Risco</span>
          <span className={isBlock ? "text-destructive font-semibold" : "text-accent font-semibold"}>
            {prop.risk}%
          </span>
        </div>
        <Progress
          value={prop.risk}
          className="h-1.5 bg-secondary"
        />
      </div>

      <div className="flex items-center justify-between mt-3 pt-3 border-t border-border">
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-[10px] border-border text-muted-foreground">
            {prop.category}
          </Badge>
          <span className="text-[10px] text-muted-foreground">{prop.date}</span>
        </div>
        <ArrowRight className="w-3 h-3 text-muted-foreground group-hover:text-primary transition-colors" />
      </div>
    </Link>
  );
}

export default function Dashboard() {
  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-foreground">Proposições Legislativas</h1>
          <p className="text-sm text-muted-foreground">Monitoramento em tempo real do Congresso Nacional</p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Buscar proposição..."
            className="pl-9 bg-secondary border-border text-sm"
          />
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="glass p-4 flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center">
              <kpi.icon className={`w-5 h-5 ${kpi.color}`} />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{kpi.value}</p>
              <p className="text-xs text-muted-foreground">{kpi.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {propositions.map((prop) => (
          <PropositionCard key={prop.id} prop={prop} />
        ))}
      </div>
    </div>
  );
}
