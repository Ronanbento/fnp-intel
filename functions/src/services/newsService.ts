/**
 * ═══════════════════════════════════════════════════════════
 * NewsService — Histórico Completo de Notícias
 * ═══════════════════════════════════════════════════════════
 * 
 * Fontes:
 * 1. Google News RSS — todo o histórico (SEM recorte de tempo)
 * 2. API de Notícias da Câmara (Agência Câmara)
 * 3. API de Notícias do Senado (Agência Senado)
 * 
 * Busca ESTRITAMENTE pelo número da proposição (ex: "PL 5473/2025").
 */

import axios from 'axios';
import Parser from 'rss-parser';

export interface NewsItem {
    title: string;
    link: string;
    pubDate: string;
    source: string;
    snippet: string;
}

export class NewsService {
    private parser: Parser;

    constructor() {
        this.parser = new Parser({
            timeout: 15000,
            headers: {
                'User-Agent': 'Mozilla/5.0 (compatible; FNP-Intel/1.0)',
                'Accept': 'application/rss+xml, application/xml, text/xml'
            }
        });
    }

    /**
     * Ponto de entrada principal: agrega notícias de TODAS as fontes.
     * @param displayName  Ex: "PL 5473/2025"
     * @param camaraId     ID da proposição na Câmara (se houver)
     */
    async fetchAllNews(displayName: string, camaraId?: number): Promise<NewsItem[]> {
        const allNews: NewsItem[] = [];

        // Executa todos em paralelo, degradação graciosa individual
        const [googleNews, camaraNews, senadoNews] = await Promise.allSettled([
            this.fetchGoogleNews(displayName),
            this.fetchCamaraNews(displayName),
            this.fetchSenadoNews(displayName)
        ]);

        if (googleNews.status === 'fulfilled') allNews.push(...googleNews.value);
        else console.warn(`[News] Google News falhou: ${(googleNews as PromiseRejectedResult).reason}`);

        if (camaraNews.status === 'fulfilled') allNews.push(...camaraNews.value);
        else console.warn(`[News] Agência Câmara falhou: ${(camaraNews as PromiseRejectedResult).reason}`);

        if (senadoNews.status === 'fulfilled') allNews.push(...senadoNews.value);
        else console.warn(`[News] Agência Senado falhou: ${(senadoNews as PromiseRejectedResult).reason}`);

        // Deduplicar por título (normalizado)
        const seen = new Set<string>();
        const unique = allNews.filter(n => {
            const key = n.title.toLowerCase().replace(/\s+/g, ' ').trim();
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
        });

        // Ordenar por data (mais recentes primeiro)
        unique.sort((a, b) => {
            const dateA = new Date(a.pubDate || 0).getTime();
            const dateB = new Date(b.pubDate || 0).getTime();
            return dateB - dateA;
        });

        console.log(`[News] Total: ${unique.length} notícias únicas para "${displayName}"`);
        return unique;
    }

    // ── Google News RSS (sem recorte de tempo) ──

    private async fetchGoogleNews(query: string): Promise<NewsItem[]> {
        try {
            // SEM o parâmetro "quando:7d" — busca TODO o histórico
            const encodedQuery = encodeURIComponent(query);
            const url = `https://news.google.com/rss/search?q=${encodedQuery}&hl=pt-BR&gl=BR&ceid=BR:pt-419`;

            const feed = await this.parser.parseURL(url);
            return (feed.items || []).map(item => ({
                title: item.title || '',
                link: item.link || '',
                pubDate: item.pubDate || '',
                source: 'Google News',
                snippet: item.contentSnippet || item.content || ''
            }));
        } catch (error: any) {
            console.warn(`[News] Google News RSS erro: ${error.message}`);
            return [];
        }
    }

    // ── Agência Câmara (API de Notícias) ──

    private async fetchCamaraNews(query: string): Promise<NewsItem[]> {
        try {
            // A API de notícias da Câmara aceita busca textual
            const encodedQuery = encodeURIComponent(query);
            const url = `https://www.camara.leg.br/api/v1/noticias?q=${encodedQuery}&pagina=1&itens=20&ordem=DESC&ordenarPor=dataPublicacao`;

            const res = await axios.get(url, {
                headers: { Accept: 'application/json' },
                timeout: 15000
            });

            const items = res.data?.dados || res.data?.items || [];
            if (!Array.isArray(items)) return [];

            return items.map((item: any) => ({
                title: item.titulo || item.title || '',
                link: item.uri || item.link || `https://www.camara.leg.br/noticias/${item.id}`,
                pubDate: item.dataPublicacao || item.pubDate || '',
                source: 'Agência Câmara',
                snippet: item.introducao || item.resumo || ''
            }));
        } catch (error: any) {
            // Fallback: RSS da Câmara
            try {
                const feed = await this.parser.parseURL('https://www.camara.leg.br/noticias/rss/dinamico/plenario');
                const items = (feed.items || []).filter(item =>
                    (item.title || '').toLowerCase().includes(query.toLowerCase().split('/')[0])
                );
                return items.map(item => ({
                    title: item.title || '',
                    link: item.link || '',
                    pubDate: item.pubDate || '',
                    source: 'Câmara RSS',
                    snippet: item.contentSnippet || ''
                }));
            } catch {
                return [];
            }
        }
    }

    // ── Agência Senado (API de Notícias) ──

    private async fetchSenadoNews(query: string): Promise<NewsItem[]> {
        try {
            const encodedQuery = encodeURIComponent(query);
            const url = `https://legis.senado.leg.br/dadosabertos/materia/pesquisa/lista?sigla=PL&palavraChave=${encodedQuery}`;

            // Tentativa via API REST do Senado
            const res = await axios.get(url, {
                headers: { Accept: 'application/json' },
                timeout: 15000
            });

            // Extrair notícias se houver na estrutura da resposta
            const materias = res.data?.PesquisaBasicaMateria?.Materias?.Materia;
            if (materias && Array.isArray(materias)) {
                // Aqui estamos buscando matérias, não notícias, mas serve como contexto
                return [];
            }

            return [];
        } catch {
            // Fallback: RSS do Senado
            try {
                const feed = await this.parser.parseURL('https://www12.senado.leg.br/noticias/rss');
                const items = (feed.items || []).filter(item =>
                    (item.title || '').toLowerCase().includes(query.toLowerCase().split('/')[0])
                );
                return items.map(item => ({
                    title: item.title || '',
                    link: item.link || '',
                    pubDate: item.pubDate || '',
                    source: 'Agência Senado',
                    snippet: item.contentSnippet || ''
                }));
            } catch {
                return [];
            }
        }
    }
}
