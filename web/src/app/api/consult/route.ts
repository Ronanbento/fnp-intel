
import { NextRequest, NextResponse } from 'next/server';
import { searchSimilar } from '@/lib/ai/searchService';
import { generateContent } from '@/lib/ai/vertexService';

export async function POST(req: NextRequest) {
    try {
        const { question } = await req.json();

        if (!question) {
            return NextResponse.json({ error: "Pergunta é obrigatória" }, { status: 400 });
        }

        // 1. Busca Semântica
        console.log(`🔍 [RAG] Buscando contexto para: "${question}"`);
        let sources;
        try {
            sources = await searchSimilar(question, 8);
        } catch (searchErr: any) {
            console.error("❌ [RAG] Search failed:", searchErr.message);
            // Graceful degradation: respond without context
            const fallbackAnswer = await generateContent(
                "Você é um consultor legislativo da FNP. Responda de forma geral, informando que a busca na base de conhecimento falhou temporariamente.",
                question
            );
            return NextResponse.json({
                answer: fallbackAnswer || "Desculpe, a busca na base de conhecimento está temporariamente indisponível. Tente novamente em instantes.",
                sources: [],
                warning: "search_unavailable"
            });
        }

        if (sources.length === 0) {
            return NextResponse.json({
                answer: "Desculpe, não encontrei informações específicas sobre isso na base legislativa atual. Tente reformular sua pergunta com termos mais específicos (ex: número do artigo, nome da lei, tema).",
                sources: []
            });
        }

        // 2. Construção do Prompt (RAG)
        const contextText = sources.map((s, i) =>
            `--- TRECHO ${i + 1} [Fonte: ${s.source}, ID: ${s.id}, Hierarquia: ${s.full_hierarchy || 'N/A'}] ---\n${s.text}`
        ).join('\n\n');

        const systemPrompt = `Você é um consultor legislativo da FNP (Frente Nacional de Prefeitos) altamente especializado em Regimentos Internos e na Constituição Federal.
Sua missão é responder à pergunta do usuário baseando-se EXCLUSIVAMENTE nos trechos fornecidos abaixo.

DIRETRIZES:
1. Seja técnico, porém claro e objetivo.
2. Se a informação não estiver nos trechos, admita que não encontrou na base atual.
3. Cite os artigos, parágrafos ou incisos específicos mencionados nos trechos para validar sua resposta.
4. Ao final, liste as fontes consultadas de forma organizada.
5. Use markdown para formatar a resposta (títulos, listas, negrito).

TRECHOS DE CONTEXTO:
${contextText}`;

        // 3. Chamada à LLM (Vertex AI via Gemini 2.0 Flash)
        console.log(`🤖 [RAG] Gerando resposta com ${sources.length} trechos de contexto...`);
        const answer = await generateContent(systemPrompt, question);

        console.log(`✅ [RAG] Resposta gerada. Fontes utilizadas: ${sources.map(s => s.source).join(', ')}`);

        return NextResponse.json({
            answer,
            sources: sources.map(s => ({
                id: s.id,
                source: s.source,
                hierarchy: s.full_hierarchy,
                score: s.score,
                snippet: s.text.substring(0, 200)
            }))
        });

    } catch (e: any) {
        console.error("❌ [RAG] Erro FATAL no endpoint de consulta:");
        console.error("   - Mensagem:", e.message);
        console.error("   - Stack:", e.stack);

        return NextResponse.json({
            error: "Erro interno ao processar a consulta",
            details: e.message || String(e),
            stack: process.env.NODE_ENV === 'development' ? e.stack : undefined
        }, { status: 500 });
    }
}
