export type FnpPosition = 'SUPPORT' | 'BLOCK' | 'WATCH' | 'NEUTRAL';
export type RiskLevel = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
export type House = 'CAMARA' | 'SENADO';
export type Priority = 'ALTA' | 'MEDIA' | 'BAIXA';
export type UrgencyLevel = 'CRÍTICA' | 'ALTA' | 'MÉDIA' | 'BAIXA' | 'INDEFINIDA';

export interface NewsHistoryItem {
    title: string;
    link: string;
    pubDate: string;
    source: string;
    snippet: string;
}

export interface AiAnalysis {
    summary: string;
    impactAnalysis: string;
    actionRecommendation: string;
    urgencyLevel: UrgencyLevel;
    keyActors: string[];
    generatedAt: any;
    ragSources: string[];
    newsCount: number;
    modelUsed: string;
}

export interface LiveData {
    realStatus: string;
    lastMovement: string;
    isInUrgency: boolean;
    isInAgenda: boolean;
    committee: string;
    rapporteur: string;
    tramitacaoRecente: string[];
    scrapedAt: any;
    text?: string;
}

export interface ApiData {
    camaraId?: number;
    senadoId?: string;
    ementa?: string;
    authors?: string;
    tramitacoes?: { dataHora: string; descricaoTramitacao: string; descricaoSituacao: string }[];
    updatedAt?: any;
}

export interface Proposition {
    id: string;
    displayName: string;
    shortSummary: string;
    theme: string;
    municipalImpact: string;
    currentStatus: string;
    house: House;
    fnpPosition: FnpPosition;
    priority: Priority;
    apiData?: ApiData;
    liveData?: LiveData;
    newsHistory?: NewsHistoryItem[];
    aiAnalysis?: AiAnalysis;
    updatedAt?: any;
    lastSyncAt?: any;
    lastEnrichedAt?: any;
}

export interface Parlamentar {
    id: string;
    nome: string;
    nomeCompleto: string;
    partido: string;
    uf: string;
    casa: House;
    foto: string;
    email?: string;
    telefone?: string;
    urlPerfil?: string;
    proposicoesRelacionadas?: string[]; // IDs das proposições onde é autor/relator
}

export interface Prefeito {
    id: string;
    nome: string;
    municipio: string;
    uf: string;
    partido: string;
    populacao?: number;
    regiao?: string;
}
