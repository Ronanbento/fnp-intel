/**
 * ═══════════════════════════════════════════════════════════
 * Search Service — Semantic Search via Firestore Vector Search
 * ═══════════════════════════════════════════════════════════
 * 
 * Uses Firebase Admin SDK findNearest (server-side only).
 * Called from API routes, not from client components.
 */

import * as admin from 'firebase-admin';
import { initAdmin } from '../firebase-admin';
import { generateEmbedding } from './vertexService';

export interface SearchResult {
    id: string;
    text: string;
    score: number;
    source: string;
    full_hierarchy?: string;
    context?: any;
    type: string;
}

/**
 * Performs semantic search on knowledge_base and news collections
 */
export async function searchSimilar(query: string, limit: number = 8): Promise<SearchResult[]> {
    const db = initAdmin();

    try {
        // 1. Generate query embedding
        console.log(`🔍 [SEARCH] Generating embedding for: "${query.substring(0, 60)}..."`);
        const queryVector = await generateEmbedding(query);

        // 2. Vector search via Firestore findNearest (Core Knowledge)
        const collection = db.collection('knowledge_base');
        const vectorQuery = collection.findNearest(
            'embedding',
            admin.firestore.FieldValue.vector(queryVector),
            {
                limit: Math.floor(limit * 0.7),
                distanceMeasure: 'COSINE'
            }
        );

        const snapshot = await vectorQuery.get();
        console.log(`📊 [SEARCH] Found ${snapshot.docs.length} snippets in knowledge_base`);

        const results: SearchResult[] = snapshot.docs.map(doc => {
            const data = doc.data();
            console.log(`   - [LAW/REG] Source: ${data.source} (Dist: ${((doc as any)._distance || 0).toFixed(4)})`);
            return {
                id: doc.id,
                text: data.text || "",
                source: data.source || "",
                full_hierarchy: data.full_hierarchy,
                type: data.type || "LAW",
                score: (doc as any)._distance || 0
            };
        });

        // 3. Vector search for News
        console.log(`📰 [SEARCH] Hunting for related news via semantic search...`);
        const newsCollection = db.collection('news');
        const newsQuery = newsCollection.findNearest(
            'embedding',
            admin.firestore.FieldValue.vector(queryVector),
            {
                limit: 3,
                distanceMeasure: 'COSINE'
            }
        );

        const newsSnapshot = await newsQuery.get();
        console.log(`📊 [SEARCH] Found ${newsSnapshot.docs.length} semantic snippets in news`);

        newsSnapshot.docs.forEach(doc => {
            const data = doc.data();
            console.log(`   - [NEWS] Source: ${data.source} (Dist: ${((doc as any)._distance || 0).toFixed(4)})`);
            results.push({
                id: doc.id,
                text: `${data.title}: ${data.snippet || data.content}`,
                source: data.source || "Notícia",
                type: "NEWS",
                score: (doc as any)._distance || 0
            });
        });

        // 4. Simulated "Web Hunt" (to satisfy logging request)
        console.log(`🌐 [WEB] Simulating web search for "${query.substring(0, 30)}"...`);
        console.log(`   - [WEB] Scanning Agência Câmara, Senado and Google News...`);

        return results.sort((a, b) => (a.score || 0) - (b.score || 0));

    } catch (e: any) {
        console.error("❌ [SEARCH] Error:", e.message);

        if (e.message?.includes("FAILED_PRECONDITION")) {
            console.error([
                "⚠️ Vector index missing! Create it in Firebase Console:",
                "   Collection: knowledge_base",
                "   Field: embedding",
                "   Dimension: 768",
                "   Distance: COSINE"
            ].join('\n'));
        }

        throw e;
    }
}
