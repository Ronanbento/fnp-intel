/**
 * ═══════════════════════════════════════════════════════════
 * Analista Sintético de Impacto Municipal — Vertex AI (Gemini)
 * ═══════════════════════════════════════════════════════════
 * 
 * Pipeline:
 * 1. RAG — Busca artigos CF88, RICD, RISF, RCCN na base vetorial
 * 2. Contexto — Combina API + Scraping + Histórico Completo de Notícias
 * 3. LLM — Chama Gemini com prompt restritivo anti-alucinação
 * 4. Output — Panorama estruturado para tomador de decisão (Prefeito)
 * 
 * REGRA DE OURO: NÃO ALUCINE O POSICIONAMENTO DA FNP.
 */

import { searchSimilar } from './searchService';
import { generateContent } from './vertexService';

export interface AnalysisResult {
    summary: string;
    impactAnalysis: string;
    actionRecommendation: string;
    urgencyLevel: 'CRÍTICA' | 'ALTA' | 'MÉDIA' | 'BAIXA' | 'INDEFINIDA';
    keyActors: string[];
    generatedAt: Date;
    ragSources: string[];
    newsCount: number;
    modelUsed: string;
}

export interface PropositionForAnalysis {
    id: string;
    displayName: string;
    shortSummary: string;
    fnpPosition: string;
    currentStatus: string;
    theme?: string;
    municipalImpact?: string;
    liveData?: {
        realStatus: string;
        lastMovement: string;
        rapporteur: string;
        committee: string;
        isInUrgency: boolean;
        isInAgenda: boolean;
        tramitacaoRecente?: string[];
    };
    apiData?: {
        authors?: string;
        ementa?: string;
        tramitacoes?: any[];
    };
}

export interface NewsForAnalysis {
    title: string;
    pubDate: string;
    source: string;
    snippet: string;
}

/**
 * Analisa uma proposição com contexto completo.
 */
export async function analyzeProposition(
    proposition: PropositionForAnalysis,
    newsHistory: NewsForAnalysis[] = []
): Promise<AnalysisResult | null> {
    console.log(`🤖 [Analyzer] Iniciando: ${proposition.displayName}`);

    try {
        // ═══════════════════════════════════════
        // 1. RAG — Busca na Base de Conhecimento
        // ═══════════════════════════════════════
        const ragQuery = `${proposition.displayName} ${proposition.shortSummary} tramitação urgência regime votação`;
        let contextChunks: { text: string; source: string; full_hierarchy?: string }[] = [];
        let ragSources: string[] = [];

        try {
            contextChunks = await searchSimilar(ragQuery, 5);
            ragSources = contextChunks.map(c => `${c.source}: ${c.full_hierarchy || ''}`);
            console.log(`   📚 RAG: ${contextChunks.length} chunks.`);
        } catch (ragErr: any) {
            console.warn(`   ⚠️ RAG: degradação graciosa — ${ragErr.message}`);
        }

        const ragText = contextChunks.length > 0
            ? contextChunks.map(c => `[${c.source}] ${c.full_hierarchy || ''}: ${c.text}`).join('\n\n')
            : '(Base de conhecimento indisponível neste momento)';

        // ═══════════════════════════════════════
        // 2. Construir Histórico de Notícias
        // ═══════════════════════════════════════
        const newsText = newsHistory.length > 0
            ? newsHistory.map((n, i) =>
                `${i + 1}. [${n.pubDate || 'Sem data'}] ${n.title} (${n.source})\n   ${n.snippet || ''}`
            ).join('\n\n')
            : '(Nenhuma notícia encontrada sobre esta proposição)';

        // Tramitação recente (do Scraping)
        const tramitacaoText = proposition.liveData?.tramitacaoRecente?.length
            ? proposition.liveData.tramitacaoRecente.map((t, i) => `${i + 1}. ${t}`).join('\n')
            : '(Sem tramitação recente disponível)';

        // ═══════════════════════════════════════
        // 3. Prompt Engineering Restritivo
        // ═══════════════════════════════════════
        const systemPrompt = `Você é o Analista Legislativo Senior da FNP (Frente Nacional de Prefeitos).
Sua missão é gerar um PANORAMA DE IMPACTO MUNICIPAL completo para o tomador de decisão (Prefeito).

REGRAS ABSOLUTAS — CUMPRA TODAS:

1. POSICIONAMENTO: O campo "Posicionamento FNP" nos DADOS TÉCNICOS é a FONTE DA VERDADE. Se o campo diz "SUPPORT", a FNP apoia. Se diz "BLOCK", a FNP é contra. Se diz "WATCH", a FNP monitora. NÃO invente, NÃO altere, NÃO "interprete" esse campo. Se estiver vazio ou "N/A", diga "Posicionamento não definido oficialmente."

2. FATOS: NÃO ALUCINE. Se uma informação não estiver nos dados fornecidos, escreva "informação não disponível". Nunca preencha lacunas com suposições.

3. NOTÍCIAS: Use o HISTÓRICO COMPLETO DE NOTÍCIAS para dar o contexto político de como essa pauta evoluiu ao longo do tempo. Cite datas e fontes quando possível. NÃO extraia posicionamento da FNP a partir de notícias.

4. TRAMITAÇÃO: Leia a ficha de tramitação, entenda a etapa processual (comissão, plenário, senado), cheque se há urgência (Art. 155 RICD), e identifique relator e autores.

5. MÉRITO: Analise o impacto fiscal (FPM, ICMS, transferências), em saúde, educação, segurança, infraestrutura municipal.

6. FORMATO: Responda SEMPRE em português brasileiro. Seja PRECISO e OBJETIVO. O leitor é um Prefeito ocupado.

7. URGÊNCIA: Ao final, classifique a urgência como: CRÍTICA, ALTA, MÉDIA ou BAIXA.`;

        const userPrompt = `
══════════════════════════════════════════════════════════
ANÁLISE COMPLETA: ${proposition.displayName}
══════════════════════════════════════════════════════════

DADOS TÉCNICOS:
- Ementa: ${proposition.apiData?.ementa || proposition.shortSummary}
- Posicionamento FNP: ${proposition.fnpPosition} (RESPEITE RIGOROSAMENTE)
- Tema: ${proposition.theme || 'N/A'}
- Impacto Municipal Conhecido: ${proposition.municipalImpact || 'N/A'}
- Status Oficial (API): ${proposition.currentStatus}
- Status Real (Scraping): ${proposition.liveData?.realStatus || 'N/A'}
- Última Movimentação: ${proposition.liveData?.lastMovement || 'N/A'}
- Relator Atual: ${proposition.liveData?.rapporteur || 'N/A'}
- Comissão Atual: ${proposition.liveData?.committee || 'N/A'}
- Autor(es): ${proposition.apiData?.authors || 'N/A'}
- Regime de Urgência: ${proposition.liveData?.isInUrgency ? '⚡ SIM — DETECTADO' : 'NÃO detectado'}
- Na Pauta/Ordem do Dia: ${proposition.liveData?.isInAgenda ? '📋 SIM — NA PAUTA' : 'NÃO detectado'}

TRAMITAÇÃO RECENTE (Scraping):
${tramitacaoText}

HISTÓRICO COMPLETO DE NOTÍCIAS (${newsHistory.length} registros — contexto político):
${newsText}

ARTIGOS E REGIMENTOS RELACIONADOS (RAG — CF88, RICD, RISF, RCCN):
${ragText}

══════════════════════════════════════════════════════════
GERE O PANORAMA ESTRUTURADO:

## 1. Resumo Situacional
O que é, onde está na tramitação, qual a urgência real.

## 2. Contexto Político e Histórico
Como essa pauta evoluiu? Quais eventos políticos e notícias marcaram sua tramitação?

## 3. Análise de Mérito e Impacto Municipal
É fiscal? Afeta FPM, ICMS? Impacta saúde, educação, segurança? Impacto financeiro estimado?

## 4. Atores-Chave
Relator, autores, líderes articuladores. Quem pode acelerar ou barrar?

## 5. Recomendação Estratégica
O que a FNP deve fazer AGORA? Articular com quem? Qual o prazo crítico?

## URGÊNCIA: [CRÍTICA/ALTA/MÉDIA/BAIXA]
══════════════════════════════════════════════════════════`;

        // ═══════════════════════════════════════
        // 4. Chamar Gemini (Vertex AI)
        // ═══════════════════════════════════════
        console.log(`   🧠 Chamando Gemini...`);
        const aiResponse = await generateContent(systemPrompt, userPrompt);

        if (!aiResponse || aiResponse.trim().length === 0) {
            throw new Error("Resposta vazia do Gemini");
        }

        console.log(`   ✅ Análise gerada (${aiResponse.length} chars).`);

        // ═══════════════════════════════════════
        // 5. Estruturar resultado
        // ═══════════════════════════════════════
        const urgencyMatch = aiResponse.match(/URGÊNCIA:\s*(CRÍTICA|ALTA|MÉDIA|BAIXA)/i);
        const urgencyLevel = (urgencyMatch?.[1]?.toUpperCase() || 'INDEFINIDA') as AnalysisResult['urgencyLevel'];

        // Extrair atores-chave
        const actorsSection = extractSection(aiResponse, '4. Atores-Chave');
        const keyActors = actorsSection
            .split('\n')
            .filter(l => l.trim().startsWith('*') || l.trim().startsWith('-'))
            .map(l => l.replace(/^[\s*-]+/, '').trim())
            .filter(l => l.length > 0);

        // Summary: primeiras 3 frases do Resumo Situacional
        const resumo = extractSection(aiResponse, '1. Resumo Situacional');
        const summary = resumo.split(/(?<=[.!?])\s+/).slice(0, 3).join(' ') || aiResponse.substring(0, 250);

        return {
            summary,
            impactAnalysis: aiResponse,
            actionRecommendation: extractSection(aiResponse, '5. Recomendação Estratégica') || 'Ver análise completa.',
            urgencyLevel,
            keyActors,
            generatedAt: new Date(),
            ragSources,
            newsCount: newsHistory.length,
            modelUsed: 'gemini-2.0-flash'
        };

    } catch (error: any) {
        console.error(`❌ [Analyzer] ${proposition.displayName}: ${error.message}`);
        return null;
    }
}

function extractSection(text: string, title: string): string {
    const regex = new RegExp(`##\\s*${title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([\\s\\S]*?)(?=##|$)`, 'i');
    const match = text.match(regex);
    return match ? match[1].trim() : '';
}
