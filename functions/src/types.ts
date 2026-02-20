
// Duplicating types to ensure self-contained Functions environment
export type FnpPosition = 'SUPPORT' | 'BLOCK' | 'WATCH' | 'NEUTRAL';
export type RiskLevel = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
export type House = 'CAMARA' | 'SENADO';
export type Priority = 'ALTA' | 'MEDIA' | 'BAIXA';

export interface Proposition {
    id: string; // "PL-5473-2025"
    type: string;
    number: number;
    year: number;
    displayName: string; // "PL 5473/2025"
    shortSummary: string;
    theme: string;
    municipalImpact: string;

    // Status and House
    currentStatus: string;
    house: House;

    // FNP Intelligence
    fnpPosition: FnpPosition;
    priority: Priority;

    // Data from API (Cold)
    apiData?: {
        camaraId?: number;
        senadoId?: string;
        ementa?: string;
        uri?: string;
        authors?: string;
        updatedAt: Date;
    };

    // Data from Scraping (Hot)
    liveData?: {
        realStatus: string;
        lastMovement: string;
        isInUrgency: boolean;
        isInAgenda: boolean;
        scrapedAt: Date;
    };

    timeline?: {
        date: string;
        action: string;
    }[];
}
