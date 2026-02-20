/**
 * ═══════════════════════════════════════════════════════════
 * SyncService — Orquestrador de Sincronização
 * ═══════════════════════════════════════════════════════════
 * 
 * Pipeline: API (Dados Frios) → Scraping (Dados Quentes) → Notícias (Histórico) → Firestore
 * Execução: Cloud Function agendada (a cada 60 min)
 */

import * as admin from 'firebase-admin';
import { LegislativeClient } from './legislativeClient';
import { LegislativeScraper, ScrapedData } from './scraper';
import { NewsService, NewsItem } from './newsService';

const client = new LegislativeClient();
const scraper = new LegislativeScraper();
const news = new NewsService();

export interface SyncResult {
    total: number;
    success: number;
    errors: string[];
}

/**
 * Sincroniza todas as proposições monitoradas.
 * Chamada pelo scheduled Cloud Function.
 */
export async function syncAllPropositions(): Promise<SyncResult> {
    // Uses admin already initialized by index.ts entry point
    const db = admin.firestore();
    console.log('🔄 ══════ SYNC INICIANDO ══════');

    const snapshot = await db.collection('propositions').get();
    console.log(`📋 ${snapshot.size} proposições monitoradas.`);

    const result: SyncResult = { total: snapshot.size, success: 0, errors: [] };

    for (const doc of snapshot.docs) {
        const prop = doc.data();
        try {
            await syncSingleProposition(doc, prop);
            result.success++;
        } catch (err: any) {
            const msg = `${prop.displayName}: ${err.message}`;
            result.errors.push(msg);
            console.error(`❌ ${msg}`);
        }
    }

    console.log(`🏁 Sync concluído: ${result.success}/${result.total} OK, ${result.errors.length} erros.`);
    return result;
}

/**
 * Sincroniza uma única proposição (API + Scraping + Notícias)
 */
async function syncSingleProposition(doc: admin.firestore.DocumentSnapshot, prop: any): Promise<void> {
    const { type, number, year, house, displayName } = prop;
    const updates: any = {};

    console.log(`\n── Sincronizando: ${displayName} (${house}) ──`);

    // ═══════════════════════════════════════
    // 1. API (Dados Frios)
    // ═══════════════════════════════════════
    let camaraId: number | undefined;
    let senadoId: string | undefined;

    try {
        if (house === 'CAMARA') {
            const apiData = await client.fetchCamaraProposition(type, number, year);
            if (apiData) {
                camaraId = apiData.id;
                const authors = await client.fetchCamaraAuthors(apiData.id);
                const tramitacoes = await client.fetchCamaraTramitacoes(apiData.id);

                updates.apiData = {
                    camaraId: apiData.id,
                    ementa: apiData.ementa,
                    uri: apiData.uri,
                    descricaoTipo: apiData.descricaoTipo,
                    dataApresentacao: apiData.dataApresentacao,
                    authors: authors.map(a => a.nome).join(', '),
                    statusProposicao: apiData.statusProposicao || null,
                    tramitacoes: tramitacoes.slice(0, 20), // Últimas 20 tramitações
                    updatedAt: admin.firestore.FieldValue.serverTimestamp()
                };

                if (apiData.statusProposicao?.descricaoSituacao) {
                    updates.currentStatus = apiData.statusProposicao.descricaoSituacao;
                }

                console.log(`   📡 API Câmara OK — id=${camaraId}`);
            }
        } else if (house === 'SENADO') {
            const apiData = await client.fetchSenadoProposition(type, number, year);
            if (apiData) {
                senadoId = apiData.Codigo;
                updates.apiData = {
                    senadoId: apiData.Codigo,
                    ementa: apiData.Ementa,
                    authors: apiData.Autor,
                    updatedAt: admin.firestore.FieldValue.serverTimestamp()
                };
                console.log(`   📡 API Senado OK — codigo=${senadoId}`);
            }
        }
    } catch (apiErr: any) {
        console.warn(`   ⚠️ API falhou para ${displayName}: ${apiErr.message}`);
    }

    // ═══════════════════════════════════════
    // 2. Scraping (Dados Quentes)
    // ═══════════════════════════════════════
    let liveData: ScrapedData | null = null;

    try {
        if (house === 'CAMARA' && (camaraId || prop.apiData?.camaraId)) {
            const id = camaraId || prop.apiData.camaraId;
            liveData = await scraper.scrapeCamara(id);
        } else if (house === 'SENADO' && (senadoId || prop.apiData?.senadoId)) {
            const id = senadoId || prop.apiData.senadoId;
            liveData = await scraper.scrapeSenado(id);
        }

        if (liveData) {
            updates.liveData = liveData;
            if (liveData.realStatus && liveData.realStatus !== 'Desconhecido') {
                updates.currentStatus = liveData.realStatus;
            }
            console.log(`   🕷️ Scraping OK — status="${liveData.realStatus}" urgência=${liveData.isInUrgency}`);
        }
    } catch (scrapeErr: any) {
        console.warn(`   ⚠️ Scraping falhou para ${displayName}: ${scrapeErr.message}`);
    }

    // ═══════════════════════════════════════
    // 3. Notícias (Histórico Completo)
    // ═══════════════════════════════════════
    let newsItems: NewsItem[] = [];

    try {
        newsItems = await news.fetchAllNews(displayName, camaraId);
        if (newsItems.length > 0) {
            // Salva apenas os 30 mais relevantes no Firestore para não estourar 1MB
            updates.newsHistory = newsItems.slice(0, 30).map(n => ({
                title: n.title,
                link: n.link,
                pubDate: n.pubDate,
                source: n.source,
                snippet: (n.snippet || '').substring(0, 300) // Limita snippet
            }));
            console.log(`   📰 Notícias: ${newsItems.length} encontradas (${updates.newsHistory.length} salvas)`);
        }
    } catch (newsErr: any) {
        console.warn(`   ⚠️ Notícias falharam para ${displayName}: ${newsErr.message}`);
    }

    // ═══════════════════════════════════════
    // 4. Salvar no Firestore
    // ═══════════════════════════════════════
    if (Object.keys(updates).length > 0) {
        updates.updatedAt = admin.firestore.FieldValue.serverTimestamp();
        updates.lastSyncAt = admin.firestore.FieldValue.serverTimestamp();
        await doc.ref.update(updates);
        console.log(`   💾 Firestore atualizado.`);
    } else {
        console.log(`   ⚙️ Nenhuma atualização necessária.`);
    }
}
