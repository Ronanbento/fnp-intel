/**
 * ═══════════════════════════════════════════════════════════
 * Firebase Functions — Entry Point
 * ═══════════════════════════════════════════════════════════
 * 
 * Exports:
 * 1. syncPropositions — Scheduled (a cada 60 min)
 * 2. analyzeRisk — Trigger no update de proposição
 */

import * as functions from "firebase-functions";
import * as admin from "firebase-admin";
import { syncAllPropositions } from './services/syncService';
import { analyzeProposition } from './ai/propositionAnalyzer';
import { NewsService } from './services/newsService';

admin.initializeApp();

const newsService = new NewsService();

// ============================================================================
// 1. SYNC — Agendado a cada 60 minutos
// ============================================================================
export const syncPropositions = functions
    .runWith({ timeoutSeconds: 540, memory: '1GB' })
    .pubsub
    .schedule('every 60 minutes')
    .timeZone('America/Sao_Paulo')
    .onRun(async (_context) => {
        const result = await syncAllPropositions();
        console.log(`Sync finalizado: ${JSON.stringify(result)}`);
        return null;
    });

// ============================================================================
// 2. ANALYZE — Trigger quando proposição é atualizada
// ============================================================================
export const analyzeRisk = functions
    .runWith({ timeoutSeconds: 300, memory: '512MB' })
    .firestore
    .document('propositions/{propId}')
    .onUpdate(async (change, context) => {
        const newData = change.after.data();
        const prevData = change.before.data();

        // ── Evita loops: só roda se dados relevantes mudaram ──
        const relevantChange =
            newData?.currentStatus !== prevData?.currentStatus ||
            newData?.liveData?.realStatus !== prevData?.liveData?.realStatus ||
            JSON.stringify(newData?.apiData?.ementa) !== JSON.stringify(prevData?.apiData?.ementa);

        if (!relevantChange) return null;

        // ── Evita reprocessar: se análise é mais recente que update ──
        if (newData?.aiAnalysis?.generatedAt && newData?.lastSyncAt) {
            const analysisTime = toDate(newData.aiAnalysis.generatedAt);
            const syncTime = toDate(newData.lastSyncAt);
            if (analysisTime > syncTime) return null;
        }

        console.log(`🤖 Trigger analyzeRisk: ${context.params.propId}`);

        try {
            // Buscar notícias do histórico (já salvas pelo sync ou buscar frescas)
            let newsHistory = newData.newsHistory || [];

            // Se não há notícias salvas, buscar agora
            if (newsHistory.length === 0) {
                try {
                    const freshNews = await newsService.fetchAllNews(
                        newData.displayName,
                        newData.apiData?.camaraId
                    );
                    newsHistory = freshNews.slice(0, 30).map((n: any) => ({
                        title: n.title,
                        pubDate: n.pubDate,
                        source: n.source,
                        snippet: (n.snippet || '').substring(0, 300)
                    }));
                } catch { /* Degradação graciosa */ }
            }

            const analysis = await analyzeProposition(newData as any, newsHistory);

            if (analysis) {
                await change.after.ref.update({
                    aiAnalysis: analysis,
                    lastEnrichedAt: admin.firestore.FieldValue.serverTimestamp()
                });
                console.log(`✅ Análise salva: ${context.params.propId}`);
            }
        } catch (err: any) {
            console.error(`❌ analyzeRisk ${context.params.propId}: ${err.message}`);
        }

        return null;
    });

function toDate(val: any): Date {
    if (val?.toDate) return val.toDate();
    return new Date(val);
}
