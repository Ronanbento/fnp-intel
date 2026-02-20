/**
 * ═══════════════════════════════════════════════════════════
 * LegislativeScraper — Dados Quentes (Cheerio)
 * ═══════════════════════════════════════════════════════════
 * Lê as fichas de tramitação HTML para obter status em tempo real,
 * detectar urgência, pauta, relator e comissão.
 */

import axios from 'axios';
import * as cheerio from 'cheerio';

export interface ScrapedData {
    realStatus: string;
    lastMovement: string;
    isInUrgency: boolean;
    isInAgenda: boolean;
    committee: string;
    rapporteur: string;
    tramitacaoRecente: string[];
    scrapedAt: Date;
}

export class LegislativeScraper {

    /**
     * Scrape da Ficha de Tramitação da Câmara dos Deputados
     */
    async scrapeCamara(idProposicao: number): Promise<ScrapedData | null> {
        try {
            const url = `https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=${idProposicao}`;
            const { data } = await axios.get(url, { timeout: 20000 });
            const $ = cheerio.load(data);

            // Status principal
            const situacao = $('span.situacao').first().text().trim();
            const realStatus = situacao || $('div.tramitacoes li').first().text().trim() || 'Desconhecido';

            // Última movimentação
            const tramitacoes: string[] = [];
            $('div.tramitacoes li, table.tramitacoes tr').each((_i, el) => {
                const text = $(el).text().replace(/\s+/g, ' ').trim();
                if (text.length > 10) tramitacoes.push(text);
            });
            const lastMovement = tramitacoes[0] || '';

            // Detecção heurística de urgência (Art. 155 RICD)
            const bodyText = $('body').text();
            const isInUrgency =
                bodyText.includes('Regime de Urgência') ||
                bodyText.includes('urgência urgentíssima') ||
                bodyText.includes('Art. 155') ||
                lastMovement.toLowerCase().includes('urgência');

            // Detecção de pauta
            const isInAgenda =
                bodyText.includes('Ordem do Dia') ||
                bodyText.includes('Pauta') ||
                lastMovement.toLowerCase().includes('pauta') ||
                lastMovement.toLowerCase().includes('ordem do dia');

            // Relator (procura na ficha)
            let rapporteur = '';
            $('dt, th').each((_i, el) => {
                const label = $(el).text().trim().toLowerCase();
                if (label.includes('relator')) {
                    const val = $(el).next('dd, td').text().trim();
                    if (val) rapporteur = val;
                }
            });

            // Comissão atual
            let committee = '';
            $('dt, th').each((_i, el) => {
                const label = $(el).text().trim().toLowerCase();
                if (label.includes('órgão') || label.includes('comissão')) {
                    const val = $(el).next('dd, td').text().trim();
                    if (val) committee = val;
                }
            });

            return {
                realStatus,
                lastMovement,
                isInUrgency,
                isInAgenda,
                committee,
                rapporteur,
                tramitacaoRecente: tramitacoes.slice(0, 10),
                scrapedAt: new Date()
            };

        } catch (error: any) {
            console.error(`[Scraper] Câmara ${idProposicao}: ${error.message}`);
            return null;
        }
    }

    /**
     * Scrape da Página de Matéria do Senado Federal
     */
    async scrapeSenado(codigoMateria: string): Promise<ScrapedData | null> {
        try {
            const url = `https://www25.senado.leg.br/web/atividade/materias/-/materia/${codigoMateria}`;
            const { data } = await axios.get(url, { timeout: 20000 });
            const $ = cheerio.load(data);

            // Status e situação
            let realStatus = 'Desconhecido';
            $('dt').each((_i, el) => {
                const label = $(el).text().trim().toLowerCase();
                if (label.includes('situação') || label.includes('local')) {
                    const val = $(el).next('dd').text().trim();
                    if (val) realStatus = val;
                }
            });

            // Tramitações recentes
            const tramitacoes: string[] = [];
            $('table.tramitacao tr, div.tramitacao li').each((_i, el) => {
                const text = $(el).text().replace(/\s+/g, ' ').trim();
                if (text.length > 10) tramitacoes.push(text);
            });

            const bodyText = $('body').text();

            return {
                realStatus,
                lastMovement: tramitacoes[0] || '',
                isInUrgency: bodyText.includes('Urgência') || bodyText.includes('urgente'),
                isInAgenda: bodyText.includes('Ordem do Dia') || bodyText.includes('pauta'),
                committee: '',
                rapporteur: '',
                tramitacaoRecente: tramitacoes.slice(0, 10),
                scrapedAt: new Date()
            };

        } catch (error: any) {
            console.error(`[Scraper] Senado ${codigoMateria}: ${error.message}`);
            return null;
        }
    }
}
