import { Search, Users, Landmark, MapPin, Phone, Mail, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

const parlamentares = [
  {
    nome: "Dep. Ricardo Almeida",
    partido: "PSD",
    uf: "SP",
    comissao: "Comissão de Finanças e Tributação",
    posicao: "aliado" as const,
    proposicoes: 5,
    telefone: "(61) 3215-1234",
    email: "ricardo.almeida@camara.leg.br",
  },
  {
    nome: "Sen. Maria Fernandes",
    partido: "MDB",
    uf: "MG",
    comissao: "Comissão de Assuntos Sociais",
    posicao: "neutro" as const,
    proposicoes: 3,
    telefone: "(61) 3303-5678",
    email: "maria.fernandes@senado.leg.br",
  },
  {
    nome: "Dep. Carlos Mendes",
    partido: "PT",
    uf: "RJ",
    comissao: "Comissão de Educação",
    posicao: "opositor" as const,
    proposicoes: 8,
    telefone: "(61) 3215-9012",
    email: "carlos.mendes@camara.leg.br",
  },
  {
    nome: "Sen. Ana Beatriz Costa",
    partido: "PSDB",
    uf: "RS",
    comissao: "Comissão de Infraestrutura",
    posicao: "aliado" as const,
    proposicoes: 2,
    telefone: "(61) 3303-3456",
    email: "ana.costa@senado.leg.br",
  },
  {
    nome: "Dep. Fernando Silva",
    partido: "PP",
    uf: "BA",
    comissao: "Comissão de Saúde",
    posicao: "neutro" as const,
    proposicoes: 4,
    telefone: "(61) 3215-7890",
    email: "fernando.silva@camara.leg.br",
  },
  {
    nome: "Dep. Luciana Rocha",
    partido: "PL",
    uf: "PR",
    comissao: "Comissão de Administração Pública",
    posicao: "aliado" as const,
    proposicoes: 6,
    telefone: "(61) 3215-2345",
    email: "luciana.rocha@camara.leg.br",
  },
];

const prefeitos = [
  {
    nome: "João Paulo Souza",
    municipio: "Campinas",
    uf: "SP",
    populacao: "1.2M",
    mandato: "2025–2028",
    partido: "PSD",
    prioridade: "Reforma Tributária",
    status: "ativo" as const,
  },
  {
    nome: "Carla Dias",
    municipio: "Belo Horizonte",
    uf: "MG",
    populacao: "2.5M",
    mandato: "2025–2028",
    partido: "MDB",
    prioridade: "Saneamento Básico",
    status: "ativo" as const,
  },
  {
    nome: "Roberto Nascimento",
    municipio: "Salvador",
    uf: "BA",
    populacao: "2.9M",
    mandato: "2025–2028",
    partido: "PT",
    prioridade: "Educação Infantil",
    status: "ativo" as const,
  },
  {
    nome: "Patrícia Lima",
    municipio: "Curitiba",
    uf: "PR",
    populacao: "1.9M",
    mandato: "2025–2028",
    partido: "PP",
    prioridade: "Mobilidade Urbana",
    status: "ativo" as const,
  },
  {
    nome: "André Martins",
    municipio: "Porto Alegre",
    uf: "RS",
    populacao: "1.5M",
    mandato: "2025–2028",
    partido: "PSDB",
    prioridade: "Digitalização",
    status: "inativo" as const,
  },
  {
    nome: "Beatriz Oliveira",
    municipio: "Recife",
    uf: "PE",
    populacao: "1.6M",
    mandato: "2025–2028",
    partido: "PSB",
    prioridade: "Habitação",
    status: "ativo" as const,
  },
];

function PosicaoBadge({ posicao }: { posicao: "aliado" | "neutro" | "opositor" }) {
  const config = {
    aliado: { label: "Aliado", className: "bg-accent/15 text-accent border-accent/30" },
    neutro: { label: "Neutro", className: "bg-fnp-yellow/15 text-fnp-yellow border-fnp-yellow/30" },
    opositor: { label: "Opositor", className: "bg-primary/15 text-primary border-primary/30" },
  };
  const c = config[posicao];
  return <Badge variant="outline" className={c.className}>{c.label}</Badge>;
}

function ParlamentarCard({ p }: { p: typeof parlamentares[0] }) {
  return (
    <div className="glass p-4 hover:border-primary/30 transition-all duration-200 animate-fade-in">
      <div className="flex items-start gap-3 mb-3">
        <Avatar className="w-10 h-10 border border-border">
          <AvatarFallback className="bg-secondary text-foreground text-xs font-semibold">
            {p.nome.split(" ").slice(-1)[0]?.substring(0, 2).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-semibold text-foreground truncate">{p.nome}</h3>
          <p className="text-xs text-muted-foreground">{p.partido} · {p.uf}</p>
        </div>
        <PosicaoBadge posicao={p.posicao} />
      </div>
      <p className="text-xs text-muted-foreground mb-3">{p.comissao}</p>
      <div className="flex items-center gap-4 text-[10px] text-muted-foreground mb-3">
        <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{p.telefone}</span>
      </div>
      <div className="flex items-center justify-between pt-3 border-t border-border">
        <span className="text-[10px] text-muted-foreground">{p.proposicoes} proposições vinculadas</span>
        <a href={`mailto:${p.email}`} className="text-primary hover:text-primary/80 transition-colors">
          <Mail className="w-3.5 h-3.5" />
        </a>
      </div>
    </div>
  );
}

function PrefeitoCard({ p }: { p: typeof prefeitos[0] }) {
  return (
    <div className="glass p-4 hover:border-primary/30 transition-all duration-200 animate-fade-in">
      <div className="flex items-start gap-3 mb-3">
        <Avatar className="w-10 h-10 border border-border">
          <AvatarFallback className="bg-secondary text-foreground text-xs font-semibold">
            {p.nome.split(" ")[0]?.substring(0, 2).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-semibold text-foreground truncate">{p.nome}</h3>
          <p className="text-xs text-muted-foreground">{p.partido} · {p.mandato}</p>
        </div>
        <Badge
          variant="outline"
          className={p.status === "ativo"
            ? "bg-accent/15 text-accent border-accent/30"
            : "bg-muted text-muted-foreground border-border"
          }
        >
          {p.status === "ativo" ? "Ativo" : "Inativo"}
        </Badge>
      </div>
      <div className="flex items-center gap-2 text-xs text-muted-foreground mb-3">
        <MapPin className="w-3.5 h-3.5" />
        <span>{p.municipio}, {p.uf}</span>
        <span className="text-[10px]">· Pop. {p.populacao}</span>
      </div>
      <div className="pt-3 border-t border-border flex items-center justify-between">
        <Badge variant="outline" className="text-[10px] border-border text-muted-foreground">
          {p.prioridade}
        </Badge>
        <ExternalLink className="w-3 h-3 text-muted-foreground" />
      </div>
    </div>
  );
}

export default function Stakeholders() {
  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-foreground">Stakeholders</h1>
          <p className="text-sm text-muted-foreground">Parlamentares e prefeitos monitorados pela FNP</p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Buscar stakeholder..." className="pl-9 bg-secondary border-border text-sm" />
        </div>
      </div>

      <Tabs defaultValue="parlamentares" className="space-y-4">
        <TabsList className="bg-secondary border border-border">
          <TabsTrigger value="parlamentares" className="data-[state=active]:bg-primary/15 data-[state=active]:text-primary gap-2">
            <Landmark className="w-4 h-4" />
            Parlamentares
          </TabsTrigger>
          <TabsTrigger value="prefeitos" className="data-[state=active]:bg-primary/15 data-[state=active]:text-primary gap-2">
            <Users className="w-4 h-4" />
            Prefeitos
          </TabsTrigger>
        </TabsList>

        <TabsContent value="parlamentares">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {parlamentares.map((p) => (
              <ParlamentarCard key={p.nome} p={p} />
            ))}
          </div>
        </TabsContent>

        <TabsContent value="prefeitos">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {prefeitos.map((p) => (
              <PrefeitoCard key={p.nome} p={p} />
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
