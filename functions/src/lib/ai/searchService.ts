
import * as admin from 'firebase-admin';
import { generateEmbedding } from './embeddingService';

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
 * Realiza busca semântica na base de conhecimento
 */
export async function searchSimilar(query: string, limit: number = 8): Promise<SearchResult[]> {
    const db = admin.firestore();
    const collection = db.collection('knowledge_base');

    try {
        // 1. Gerar embedding da consulta
        const queryVector = await generateEmbedding(query);

        // 2. Buscar no Firestore usando Vector Search
        // Nota: findNearest retorna um VectorQuery
        const vectorQuery = collection.findNearest('embedding', admin.firestore.FieldValue.vector(queryVector), {
            limit: limit,
            distanceMeasure: 'COSINE'
        });

        const snapshot = await vectorQuery.get();

        const results: SearchResult[] = snapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                text: data.text || "",
                source: data.source || "",
                full_hierarchy: data.full_hierarchy,
                context: data.context,
                type: data.type,
                score: (doc as any)._distance || 0 // Distância de cosseno
            };
        });

        // Ordenar por score (opcional, findNearest já ordena por proximidade)
        return results;

    } catch (e: any) {
        console.error("❌ Erro na busca semântica:", e.message);

        if (e.message.includes("FAILED_PRECONDITION")) {
            console.error("⚠️ Índice vetorial ausente. Crie o índice no console do Firebase.");
        }

        throw e;
    }
}
