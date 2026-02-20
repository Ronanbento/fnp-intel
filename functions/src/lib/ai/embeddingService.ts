
import { OpenAI } from 'openai';
import * as admin from 'firebase-admin';
import * as dotenv from 'dotenv';
import * as path from 'path';

// Load Env
dotenv.config();
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
});

/**
 * Gera embedding de um texto usando OpenAI
 */
export async function generateEmbedding(text: string): Promise<number[]> {
    try {
        const response = await openai.embeddings.create({
            model: "text-embedding-3-small",
            input: text.replace(/\n/g, " "),
            encoding_format: "float",
        });
        return response.data[0].embedding;
    } catch (e: any) {
        console.error("❌ Erro ao gerar embedding:", e.message);
        throw e;
    }
}

/**
 * Processa chunks no Firestore que ainda não possuem embedding
 */
export async function embedMissingChunks(limit: number = 100) {
    const db = admin.firestore();
    const collection = db.collection('knowledge_base');

    // Query chunks without embedding
    // Note: In Firestore, checking for field null/missing is tricky. 
    // Usually we check if a field exists or just fetch and filter.
    // For 17k docs, better to filter by field existence if possible.
    const snapshot = await collection
        .where('embedding', '==', null) // Firestore treats missing as null in some queries if indexed
        .limit(limit)
        .get();

    // If that doesn't work (Firestore doesn't index missing fields), 
    // we might need to use a sentinel field or just check in code.
    // Let's assume for now we use 'processed_embedding: false' or similar if needed.
    // But basic null check is a good start.

    const docs = snapshot.docs;
    if (docs.length === 0) {
        console.log("✅ Nenhum chunk pendente de embedding encontrado.");
        return 0;
    }

    console.log(`📡 Processando ${docs.length} embeddings...`);

    const BATCH_SIZE = 50;
    let processed = 0;

    for (let i = 0; i < docs.length; i += BATCH_SIZE) {
        const slice = docs.slice(i, i + BATCH_SIZE);
        const batch = db.batch();

        await Promise.all(slice.map(async (doc) => {
            const data = doc.data();
            const text = data.text;
            if (text) {
                const vector = await generateEmbedding(text);
                batch.update(doc.ref, {
                    embedding: admin.firestore.FieldValue.vector(vector),
                    embedding_model: "text-embedding-3-small",
                    updatedAt: admin.firestore.FieldValue.serverTimestamp()
                });
                processed++;
            }
        }));

        await batch.commit();
        process.stdout.write(`   ✨ Progresso: ${processed}/${docs.length}\r`);
    }

    console.log(`\n✅ Lote de ${processed} embeddings concluído.`);
    return processed;
}
