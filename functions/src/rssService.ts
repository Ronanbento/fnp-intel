
import Parser from 'rss-parser';

export interface NewsItem {
    title: string;
    link: string;
    pubDate: string;
    source: string;
    contentSnippet?: string;
}

export class RssService {
    private parser: Parser;

    constructor() {
        this.parser = new Parser();
    }

    async fetchLegislativeNews(query: string): Promise<NewsItem[]> {
        const feeds = [
            `https://news.google.com/rss/search?q=${encodeURIComponent(query + ' quando:7d')}&hl=pt-BR&gl=BR&ceid=BR:pt-419`,
            // Add Camara/Senado RSS feeds if available and relevant
            // 'https://www.camara.leg.br/noticias/rss/plenario' 
        ];

        let allNews: NewsItem[] = [];

        try {
            for (const url of feeds) {
                const feed = await this.parser.parseURL(url);
                const items = feed.items.map(item => ({
                    title: item.title || '',
                    link: item.link || '',
                    pubDate: item.pubDate || '',
                    source: 'Google News', // Or derive from feed
                    contentSnippet: item.contentSnippet
                }));
                allNews = [...allNews, ...items];
            }
        } catch (error) {
            console.error('[RSS] Error fetching news:', error);
        }

        return allNews.slice(0, 5); // Return top 5 recent news
    }
}
