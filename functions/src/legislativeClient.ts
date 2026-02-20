
import axios from 'axios';

// Interfaces for API Responses (Simplified for the task)
export interface CamaraProposition {
    id: number;
    uri: string;
    siglaTipo: string;
    numero: number;
    ano: number;
    ementa: string;
    dataApresentacao: string;
    statusProposicao: {
        dataHora: string;
        sequence: number;
        siglaOrgao: string;
        uriOrgao: string;
        regime: string;
        descricaoTramitacao: string;
        idTipoTramitacao: string;
        descricaoSituacao: string;
        idSituacao: number;
        despacho: string;
        url: string;
    };
    uriAutores: string;
    descricaoTipo: string;
    keywords?: string; // Sometimes available
}

export interface SenadoProposition {
    CodigoMateria: string;
    SiglaMateria: string;
    NumeroMateria: string;
    AnoMateria: string;
    EmentaMateria: string;
    DataApresentacao: string;
    Natureza: {
        Descricao: string;
    }
    Autoria: {
        Autor: {
            NomeAutor: string;
        }[]
    };
    SituacaoAtual: {
        Autuacao: {
            DataSituacao: string;
        };
        Situacao: {
            Descricao: string;
        };
        Local: {
            SiglaLocal: string;
            NomeLocal: string;
        }
    };
    Tramitacao: {
        IdentificacaoTramitacao: {
            DataTramitacao: string;
            TextoTramitacao: string;
        }
    }[];
}


export class LegislativeClient {
    private readonly camaraBaseUrl = 'https://dadosabertos.camara.leg.br/api/v2';
    private readonly senadoBaseUrl = 'https://legis.senado.leg.br/dadosabertos';

    constructor() { }

    /**
     * Fetches a proposition from Câmara dos Deputados API
     */
    async fetchCamaraProposition(tipo: string, numero: number, ano: number): Promise<CamaraProposition | null> {
        try {
            // First search to get ID
            const searchUrl = `${this.camaraBaseUrl}/proposicoes?siglaTipo=${tipo}&numero=${numero}&ano=${ano}&ordem=ASC&ordenarPor=id`;
            const searchRes = await axios.get(searchUrl, { headers: { Accept: 'application/json' } });

            if (!searchRes.data.dados || searchRes.data.dados.length === 0) {
                console.warn(`[LegislativeClient] Câmara proposition not found: ${tipo} ${numero}/${ano}`);
                return null;
            }

            const id = searchRes.data.dados[0].id;

            // Then get full details
            const detailUrl = `${this.camaraBaseUrl}/proposicoes/${id}`;
            const detailRes = await axios.get(detailUrl, { headers: { Accept: 'application/json' } });

            return detailRes.data.dados as CamaraProposition;
        } catch (error) {
            console.error(`[LegislativeClient] Error fetching Câmara prop ${tipo} ${numero}/${ano}:`, error);
            return null;
        }
    }

    /**
     * Fetches a proposition from Senado Federal API
     */
    async fetchSenadoProposition(sigla: string, numero: number, ano: number): Promise<SenadoProposition | null> {
        try {
            // Senado API structure is a bit different, often returns XML but JSON is possible
            const url = `${this.senadoBaseUrl}/materia/${sigla}/${numero}/${ano}`;
            const res = await axios.get(url, { headers: { Accept: 'application/json' } });

            if (res.data.DetalheMateria && res.data.DetalheMateria.Materia) {
                return res.data.DetalheMateria.Materia as SenadoProposition;
            }

            console.warn(`[LegislativeClient] Senado proposition not found: ${sigla} ${numero}/${ano}`);
            return null;
        } catch (error) {
            console.error(`[LegislativeClient] Error fetching Senado prop ${sigla} ${numero}/${ano}:`, error);
            return null;
        }
    }

    /**
   * Fetches the full text URL (teor) if available
   */
    async fetchCamaraTeor(id: number): Promise<string | null> {
        // Implementation for downloading PDF/HTML of the full text would go here
        // For now, we return the link to the document if found in 'url'
        return null;
    }
}
