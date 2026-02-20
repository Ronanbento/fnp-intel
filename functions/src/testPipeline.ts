/**
 * ═══════════════════════════════════════════════════════════
 * TEST PIPELINE — Validação completa para PL 5473/2025
 * ═══════════════════════════════════════════════════════════
 * 
 * Executa: API → Scraping → Notícias → IA (Gemini + RAG)
 * 
 * Uso: npx ts-node src/testPipeline.ts
 */

import * as path from 'path';
import * as fs from 'fs';

// Setup credenciais
const SA_PATH = path.resolve(__dirname, '../../fnp-intel-monitor-firebase-adminsdk-fbsvc-8e7c854d21.json');
if (fs.existsSync(SA_PATH)) {
    process.env.GOOGLE_APPLICATION_CREDENTIALS = SA_PATH;
    console.log('🔑 Credenciais carregadas.');
} else {
    console.error('❌ Credenciais não encontradas:', SA_PATH);
    process.exit(1);
}

import { LegislativeClient } from './services/legislativeClient';
import { LegislativeScraper } from './services/scraper';
import { NewsService } from './services/newsService';
import { analyzeProposition, NewsForAnalysis } from './ai/propositionAnalyzer';

const PL_5473 = {
    id: 'PL-5473-2025',
    type: 'PL',
    number: 5473,
    year: 2025,
    displayName: 'PL 5473/2025',
    house: 'SENADO' as const,
    shortSummary: 'Cria fonte de compensação para perdas do IR via tributação de bets, fintechs e JCP.',
    theme: 'Finanças',
    municipalImpact: 'Nova fonte de receitas para compensar perdas estimadas em R$ 4,8 bi no FPM.',
    currentStatus: 'Aguardando deliberação no Plenário',
    fnpPosition: 'SUPPORT',
    priority: 'ALTA' as const,
};

const sep = '═'.repeat(60);

async function main() {
    console.log(sep);
    console.log('🧪 TEST PIPELINE — PL 5473/2025');
    console.log(sep);

    const client = new LegislativeClient();
    const scraper = new LegislativeScraper();
    const newsService = new NewsService();

    // ── ETAPA 1: API ──
    console.log('\n📡 ETAPA 1: API do Senado...');
    let apiData: any = null;
    try {
        apiData = await client.fetchSenadoProposition('PL', PL_5473.number, PL_5473.year);
        if (apiData) {
            console.log('✅ API OK:');
            console.log(JSON.stringify(apiData, null, 2));
        } else {
            console.warn('⚠️ API: nenhum dado retornado.');
        }
    } catch (err: any) { console.error('❌ API:', err.message); }

    // ── ETAPA 2: Scraping ──
    console.log('\n🕷️ ETAPA 2: Scraping...');
    let liveData: any = null;
    const senadoId = apiData?.Codigo;
    if (senadoId) {
        try {
            liveData = await scraper.scrapeSenado(senadoId);
            if (liveData) {
                console.log('✅ SCRAPING OK:');
                console.log(JSON.stringify(liveData, null, 2));
            }
        } catch (err: any) { console.error('❌ Scraping:', err.message); }
    } else {
        console.warn('⚠️ Sem ID do Senado para scraping.');
    }

    // ── ETAPA 3: Notícias (SEM recorte de tempo) ──
    console.log('\n📰 ETAPA 3: Notícias (histórico completo)...');
    let newsItems: any[] = [];
    try {
        newsItems = await newsService.fetchAllNews(PL_5473.displayName);
        console.log(`✅ NOTÍCIAS: ${newsItems.length} encontradas`);
        newsItems.slice(0, 10).forEach((n: any, i: number) => {
            console.log(`   ${i + 1}. [${n.pubDate}] ${n.title} (${n.source})`);
        });
    } catch (err: any) { console.error('❌ News:', err.message); }

    // ── ETAPA 4: IA (Gemini + RAG) ──
    console.log('\n🤖 ETAPA 4: Análise IA (Gemini + RAG)...');
    const newsForAI: NewsForAnalysis[] = newsItems.map(n => ({
        title: n.title,
        pubDate: n.pubDate,
        source: n.source,
        snippet: n.snippet || ''
    }));

    let analysis: any = null;
    try {
        analysis = await analyzeProposition({
            ...PL_5473,
            liveData: liveData || undefined,
            apiData: apiData ? {
                ementa: apiData.Ementa || PL_5473.shortSummary,
                authors: apiData.Autor || 'N/A'
            } : undefined
        }, newsForAI);

        if (analysis) {
            console.log('✅ ANÁLISE IA OK');
        }
    } catch (err: any) { console.error('❌ IA:', err.message); }

    // ── PAYLOAD FINAL ──
    console.log('\n' + sep);
    console.log('📦 PAYLOAD FINAL');
    console.log(sep);

    console.log(JSON.stringify({
        ...PL_5473,
        apiData: apiData || null,
        liveData: liveData || null,
        newsHistory: newsItems.slice(0, 5),
        aiAnalysis: analysis ? {
            summary: analysis.summary,
            urgencyLevel: analysis.urgencyLevel,
            keyActors: analysis.keyActors,
            newsCount: analysis.newsCount,
            ragSources: analysis.ragSources,
            generatedAt: analysis.generatedAt
        } : null,
    }, null, 2));

    if (analysis) {
        console.log('\n' + sep);
        console.log('🧠 ANÁLISE COMPLETA:');
        console.log(sep);
        console.log(analysis.impactAnalysis);
    }

    console.log('\n🏁 Teste concluído.');
}

main().catch(err => { console.error('💥 Fatal:', err); process.exit(1); });
