
import axios from 'axios';
import * as cheerio from 'cheerio';

export interface ScrapedData {
    realStatus: string;
    lastMovement: string;
    isInUrgency: boolean;
    isInAgenda: boolean;
    committee: string;
    rapporteur: string;
    scrapedAt: Date;
}

export class LegislativeScraper {

    async scrapeCamara(idProposicao: number): Promise<ScrapedData | null> {
        try {
            const url = `https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=${idProposicao}`;
            const { data } = await axios.get(url);
            const $ = cheerio.load(data);

            const realStatus = $('.tramitacaoStatus').first().text().trim() || 'Desconhecido';
            const lastMovement = $('.tramitacaoUltimaAcao').first().text().trim() || '';

            // Heuristics for urgency
            const isInUrgency = $('body').text().includes('Regime de Urgência') ||
                lastMovement.toLowerCase().includes('urgência');

            // Heuristics for agenda
            const isInAgenda = lastMovement.toLowerCase().includes('pauta') ||
                lastMovement.toLowerCase().includes('ordem do dia');

            // Extraction for Rappoteur/Committee is brittle, simplified here
            const rapporteur = ''; // Would need complex selector
            const committee = ''; // Would need complex selector

            return {
                realStatus,
                lastMovement,
                isInUrgency,
                isInAgenda,
                committee,
                rapporteur,
                scrapedAt: new Date()
            };

        } catch (error) {
            console.error(`[Scraper] Error scraping Camara ${idProposicao}:`, error);
            return null;
        }
    }

    async scrapeSenado(codigoMateria: string): Promise<ScrapedData | null> {
        try {
            const url = `https://www25.senado.leg.br/web/atividade/materias/-/materia/${codigoMateria}`;
            const { data } = await axios.get(url);
            const $ = cheerio.load(data);

            const realStatus = $('.dl-horizontal dd').first().text().trim() || 'Desconhecido'; // Brittle selector
            const lastMovement = ''; // Senate page structure is complex

            // Heuristics
            const isInUrgency = $('body').text().includes('Urgência');
            const isInAgenda = $('body').text().includes('Ordem do Dia');

            return {
                realStatus,
                lastMovement,
                isInUrgency,
                isInAgenda,
                committee: '',
                rapporteur: '',
                scrapedAt: new Date()
            };

        } catch (error) {
            console.error(`[Scraper] Error scraping Senado ${codigoMateria}:`, error);
            return null;
        }
    }
}
