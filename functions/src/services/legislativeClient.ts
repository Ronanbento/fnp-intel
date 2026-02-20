/**
 * ═══════════════════════════════════════════════════════════
 * LegislativeClient — Dados Frios (APIs Câmara e Senado)
 * ═══════════════════════════════════════════════════════════
 * Busca dados estruturados das proposições via APIs oficiais.
 */

import axios from 'axios';

export interface CamaraPropositionDetail {
    id: number;
    uri: string;
    siglaTipo: string;
    numero: number;
    ano: number;
    ementa: string;
    dataApresentacao: string;
    statusProposicao?: {
        dataHora: string;
        siglaOrgao: string;
        regime: string;
        descricaoTramitacao: string;
        descricaoSituacao: string;
        despacho: string;
        url: string;
    };
    uriAutores: string;
    descricaoTipo: string;
    keywords?: string;
}

export interface CamaraAutor {
    uri: string;
    nome: string;
    codTipo: number;
    tipo: string;
}

export interface SenadoMateriaDetail {
    Codigo: string;
    Sigla: string;
    Numero: string;
    Ano: string;
    Ementa: string;
    Autor?: string;
    CasaIniciadora?: string;
    SituacaoAtual?: {
        Autuacao?: { Situacao?: string };
        Local?: { SiglaLocal?: string; NomeLocal?: string };
    };
}

export class LegislativeClient {
    private readonly camaraBase = 'https://dadosabertos.camara.leg.br/api/v2';
    private readonly senadoBase = 'https://legis.senado.leg.br/dadosabertos';

    // ── Câmara ──

    async fetchCamaraProposition(tipo: string, numero: number, ano: number): Promise<CamaraPropositionDetail | null> {
        try {
            const searchUrl = `${this.camaraBase}/proposicoes?siglaTipo=${tipo}&numero=${numero}&ano=${ano}&ordem=ASC&ordenarPor=id`;
            const searchRes = await axios.get(searchUrl, {
                headers: { Accept: 'application/json' },
                timeout: 15000
            });

            const dados = searchRes.data?.dados;
            if (!dados || dados.length === 0) {
                console.warn(`[API] Câmara: ${tipo} ${numero}/${ano} não encontrada.`);
                return null;
            }

            const id = dados[0].id;
            const detailRes = await axios.get(`${this.camaraBase}/proposicoes/${id}`, {
                headers: { Accept: 'application/json' },
                timeout: 15000
            });

            return detailRes.data?.dados as CamaraPropositionDetail;
        } catch (error: any) {
            console.error(`[API] Câmara erro ${tipo} ${numero}/${ano}:`, error.message);
            return null;
        }
    }

    async fetchCamaraAuthors(proposicaoId: number): Promise<CamaraAutor[]> {
        try {
            const res = await axios.get(`${this.camaraBase}/proposicoes/${proposicaoId}/autores`, {
                headers: { Accept: 'application/json' },
                timeout: 10000
            });
            return res.data?.dados || [];
        } catch {
            return [];
        }
    }

    async fetchCamaraTramitacoes(proposicaoId: number): Promise<any[]> {
        try {
            const res = await axios.get(`${this.camaraBase}/proposicoes/${proposicaoId}/tramitacoes`, {
                headers: { Accept: 'application/json' },
                timeout: 10000
            });
            return res.data?.dados || [];
        } catch {
            return [];
        }
    }

    // ── Senado ──

    async fetchSenadoProposition(sigla: string, numero: number, ano: number): Promise<SenadoMateriaDetail | null> {
        try {
            // Tentativa 1: endpoint de busca por lista
            const url = `${this.senadoBase}/materia/pesquisa/lista?sigla=${sigla}&numero=${numero}&ano=${ano}`;
            const res = await axios.get(url, {
                headers: { Accept: 'application/json' },
                timeout: 15000
            });

            const materias = res.data?.PesquisaBasicaMateria?.Materias?.Materia;
            if (materias && (Array.isArray(materias) ? materias.length > 0 : materias)) {
                const materia = Array.isArray(materias) ? materias[0] : materias;
                return {
                    Codigo: materia.CodigoMateria || materia.Codigo,
                    Sigla: materia.SiglaSubtipoMateria || sigla,
                    Numero: materia.NumeroMateria || String(numero),
                    Ano: materia.AnoMateria || String(ano),
                    Ementa: materia.EmentaMateria || materia.Ementa || '',
                    Autor: materia.NomeAutor || '',
                } as SenadoMateriaDetail;
            }

            // Tentativa 2: endpoint direto
            const url2 = `${this.senadoBase}/materia/${sigla}/${numero}/${ano}`;
            const res2 = await axios.get(url2, {
                headers: { Accept: 'application/json' },
                timeout: 15000
            });

            const detalhe = res2.data?.DetalheMateria?.Materia;
            if (detalhe) {
                return {
                    Codigo: detalhe.CodigoMateria,
                    Sigla: detalhe.SiglaMateria || sigla,
                    Numero: detalhe.NumeroMateria || String(numero),
                    Ano: detalhe.AnoMateria || String(ano),
                    Ementa: detalhe.EmentaMateria || '',
                    Autor: detalhe.Autoria?.Autor?.map?.((a: any) => a.NomeAutor)?.join(', ') || '',
                } as SenadoMateriaDetail;
            }

            console.warn(`[API] Senado: ${sigla} ${numero}/${ano} não encontrada.`);
            return null;
        } catch (error: any) {
            console.error(`[API] Senado erro ${sigla} ${numero}/${ano}:`, error.message);
            return null;
        }
    }
}
