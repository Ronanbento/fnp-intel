import * as admin from 'firebase-admin';
import { FieldValue } from 'firebase-admin/firestore';

// Interface do Documento Vetorizado
interface RegimentalDoc {
    id: string;
    source: string;        // RICD, RISF
    article_number: string;
    full_text: string;
    context_text: string;  // Título > Capítulo > Artigo
    embedding_vector: number[]; // [0.1, 0.2, ...]
}

/**
 * Cérebro Jurídico que busca precedentes regimentais.
 */
export class LegalBrain {
    private db = admin.firestore();
    private collection = this.db.collection('regimental_knowledge');

    /**
     * Busca os N artigos mais relevantes para uma dúvida.
     * @param queryText Pergunta do usuário ou contexto da proposição.
     * @param limit Número de artigos a retornar (padrão 5).
     */
    async searchLegalPrecedent(queryText: string, limit: number = 5): Promise<RegimentalDoc[]> {
        console.log(`🧠 Buscando precedentes para: "${queryText.substring(0, 50)}..."`);

        // 1. Gerar Embedding da Query (Mock ou Real)
        const queryVector = await this.generateEmbedding(queryText);

        // 2. Busca Vetorial (Vector Search)
        // NOTA: Em produção, usar Vector Search do Firestore ou Pinecone.
        // Aqui simulamos uma busca "bruta" ou usamos a query vetorial nativa se disponível (Preview).

        try {
            // Firestore Vector Search (Preview)
            // Requer índice vetorial criado no console do GCP
            const vectorQuery = this.collection.findNearest(
                'embedding_vector',
                FieldValue.vector(queryVector),
                {
                    limit: limit,
                    distanceMeasure: 'COSINE'
                }
            );

            const snapshot = await vectorQuery.get();

            const results: RegimentalDoc[] = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            } as RegimentalDoc));

            console.log(`✅ ${results.length} precedentes encontrados.`);
            return results;

        } catch (error) {
            console.error("❌ Erro na busca vetorial (Índice não existe?):", error);
            // Fallback: Busca manual se o dataset for pequeno (não recomendado para produção)
            return [];
        }
    }

    /**
     * Gera embedding (deve ser consistente com o Python Script).
     * Idealmente chamar uma Cloud Function dedicada ou usar libs de IA.
     */
    private async generateEmbedding(text: string): Promise<number[]> {
        // TODO: Chamar OpenAI API ou Vertex AI
        // Por enquanto retorna mock para compilar
        return new Array(1536).fill(0).map(() => Math.random());
    }
}
