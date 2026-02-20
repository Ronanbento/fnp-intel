/**
 * ═══════════════════════════════════════════════════════════
 * MASTER PIPELINE — Carga Completa de Dados + IA
 * ═══════════════════════════════════════════════════════════
 * 
 * Fluxo:
 * 1. Lê proposições do Firestore (fnp-db)
 * 2. Para cada uma: API Câmara/Senado → Scraping → News
 * 3. Chama Gemini (Google AI Studio) para gerar análise de impacto
 * 4. Grava tudo de volta no Firestore
 * 
 * Uso: npx ts-node src/scripts/masterPipeline.ts
 * 
 * Requer:
 *   - Service Account JSON na raiz do projeto
 *   - GOOGLE_API_KEY no .env.local ou ambiente
 */

import * as path from 'path';
import * as dotenv from 'dotenv';
import * as https from 'https';

// Carregar .env.local do web/ (contém GOOGLE_API_KEY)
dotenv.config({ path: path.resolve(__dirname, '../../../web/.env.local') });

const { Firestore } = require('@google-cloud/firestore');

// ── Services ──
import { LegislativeClient } from '../services/legislativeClient';
import { LegislativeScraper, ScrapedData } from '../services/scraper';
import { NewsService, NewsItem } from '../services/newsService';

// ── Config ──
const DATABASE_ID = 'fnp-db';
const GOOGLE_API_KEY = process.env.GOOGLE_API_KEY;

// Em produção, o App Route padrão usará o Application Default Credentials do GCP
// Removido o hardcode explícito do KEY_FILE por razões de segurança.
import * as fs from 'fs';
const DEV_KEY_FILE = path.resolve(__dirname, '../../../fnp-intel-monitor-firebase-adminsdk-fbsvc-b3596573ef.json');
const useDevKey = fs.existsSync(DEV_KEY_FILE);

console.log('═══════════════════════════════════════════════════════');
console.log('  🚀 FNP-Intel Master Pipeline');
console.log('═══════════════════════════════════════════════════════');
console.log(`  🛡️  Auth Mode: ${useDevKey ? 'Local JSON Key' : 'Application Default Credentials'}`);
console.log(`  🗄️  Database: ${DATABASE_ID}`);
console.log(`  🤖 Gemini API Key: ${GOOGLE_API_KEY ? '✅ loaded' : '❌ MISSING'}`);
console.log('═══════════════════════════════════════════════════════\n');

const db = new Firestore({
    projectId: 'fnp-intel-monitor',
    databaseId: DATABASE_ID,
    ...(useDevKey && { keyFilename: DEV_KEY_FILE })
});

const client = new LegislativeClient();
const scraper = new LegislativeScraper();
const news = new NewsService();

// ═══════════════════════════════════════════════════════════
// Gemini via Google AI Studio (REST API com API Key)
// ═══════════════════════════════════════════════════════════
async function callGemini(systemPrompt: string, userPrompt: string): Promise<string> {
    if (!GOOGLE_API_KEY) {
        throw new Error('GOOGLE_API_KEY not set');
    }

    return new Promise((resolve, reject) => {
        const body = JSON.stringify({
            contents: [{ role: "user", parts: [{ text: userPrompt }] }],
            systemInstruction: { parts: [{ text: systemPrompt }] },
            generationConfig: {
                temperature: 0.1,
                maxOutputTokens: 4096,
                topP: 0.8,
                topK: 40,
                responseMimeType: "application/json"
            }
        });

        const options: https.RequestOptions = {
            hostname: 'generativelanguage.googleapis.com',
            port: 443,
            path: `/v1beta/models/gemini-2.0-flash:generateContent?key=${GOOGLE_API_KEY}`,
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(body)
            }
        };

        const req = https.request(options, (res) => {
            let data = '';
            res.on('data', c => data += c);
            res.on('end', () => {
                if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
                    try {
                        const response = JSON.parse(data);
                        const text = response.candidates?.[0]?.content?.parts?.[0]?.text || '';
                        resolve(text);
                    } catch (e) { reject(e); }
                } else {
                    reject(new Error(`Gemini Error ${res.statusCode}: ${data.substring(0, 500)}`));
                }
            });
        });

        req.on('error', (e) => reject(e));
        req.write(body);
        req.end();
    });
}

// ═══════════════════════════════════════════════════════════
// AI Analyzer — Gera Análise de Impacto Municipal
// ═══════════════════════════════════════════════════════════
async function analyzeProposition(prop: any, newsItems: NewsItem[]): Promise<any | null> {
    if (!GOOGLE_API_KEY) {
        console.log('   ⚠️ IA: Sem API Key, pulando análise.');
        return null;
    }

    try {
        const newsText = newsItems.length > 0
            ? newsItems.slice(0, 10).map((n, i) =>
                `${i + 1}. [${n.pubDate || 'Sem data'}] ${n.title} (${n.source})\n   ${n.snippet || ''}`
            ).join('\n\n')
            : '(Nenhuma notícia encontrada)';

        const tramitacaoText = prop.liveData?.tramitacaoRecente?.length
            ? prop.liveData.tramitacaoRecente.map((t: string, i: number) => `${i + 1}. ${t}`).join('\n')
            : '(Sem tramitação recente)';

        const systemPrompt = `Você é o Analista Legislativo Senior da FNP (Frente Nacional de Prefeitos).
Sua missão é gerar um PANORAMA DE IMPACTO MUNICIPAL para o tomador de decisão (Prefeito).

REGRAS:
1. O campo "Posicionamento FNP" é FONTE DA VERDADE. NÃO invente.
2. NÃO ALUCINE. Se não tem a info, diga "informação não disponível".
3. Responda em português brasileiro. Seja PRECISO e OBJETIVO.
4. Classifique a urgência: CRÍTICA, ALTA, MÉDIA ou BAIXA.
5. Use "Chain of Thought" para explicitar seu raciocínio em "raciocinio_estrategico" antes das respostas finais (Cite artigos!).
6. RESPONDA ESTRITAMENTE EM JSON, com as seguintes chaves (sem formatação \`\`\`json):
{
  "raciocinio_estrategico": "string",
  "resumo_situacional": "string",
  "impacto_municipal": "string",
  "atores_chave": "string",
  "recomendacao_estrategica": "string",
  "urgencia": "CRÍTICA" | "ALTA" | "MÉDIA" | "BAIXA"
}`;

        const userPrompt = `
ANÁLISE: ${prop.displayName}

DADOS:
- Ementa: ${prop.apiData?.ementa || prop.shortSummary || 'N/A'}
- Posicionamento FNP: ${prop.fnpPosition || 'N/A'}
- Tema: ${prop.theme || 'N/A'}
- Impacto Municipal: ${prop.municipalImpact || 'N/A'}
- Status: ${prop.currentStatus || 'N/A'}
- Última Movimentação: ${prop.liveData?.lastMovement || 'N/A'}
- Relator: ${prop.liveData?.rapporteur || 'N/A'}
- Comissão: ${prop.liveData?.committee || 'N/A'}
- Autor(es): ${prop.apiData?.authors || 'N/A'}
- Urgência: ${prop.liveData?.isInUrgency ? '⚡ SIM' : 'NÃO'}

TRAMITAÇÃO RECENTE:
${tramitacaoText}

NOTÍCIAS (${newsItems.length} registros):
${newsText}

GERE:
A resposta no formato JSON obrigatório definido no prompt do sistema.
Lembre-se do "Chain of Thought" no raciocínio.`;

        console.log(`   🧠 Chamando Gemini...`);
        const aiResponse = await callGemini(systemPrompt, userPrompt);

        if (!aiResponse || aiResponse.trim().length === 0) {
            console.warn('   ⚠️ Resposta vazia do Gemini');
            return null;
        }

        // Parse JSON
        let parsedData: any = {};
        try {
            parsedData = JSON.parse(aiResponse.replace(/```json\n|```/g, '').trim());
        } catch (e) {
            console.warn('   ⚠️ Erro ao converter JSON do Gemini', e);
        }

        const urgencyLevel = (parsedData.urgencia || 'INDEFINIDA').toUpperCase();
        const summary = parsedData.resumo_situacional || "(Falha ao extrair resumo)";

        console.log(`   ✅ Análise IA: JSON gerado, urgência=${urgencyLevel}`);

        return {
            summary,
            fullAnalysis: aiResponse,
            urgencyLevel,
            generatedAt: new Date(),
            newsCount: newsItems.length,
            modelUsed: 'gemini-2.0-flash'
        };
    } catch (err: any) {
        console.error(`   ❌ IA falhou: ${err.message}`);
        return null;
    }
}

// ═══════════════════════════════════════════════════════════
// Main Pipeline
// ═══════════════════════════════════════════════════════════
async function main() {
    const startTime = Date.now();

    // 1. Read propositions from Firestore
    console.log('📋 Lendo proposições do Firestore...');
    const snapshot = await db.collection('propositions').get();
    console.log(`   ${snapshot.size} proposições monitoradas.\n`);

    if (snapshot.size === 0) {
        console.log('❌ Nenhuma proposição no banco. Execute seedPrioritarias.ts primeiro.');
        process.exit(1);
    }

    const stats = { total: snapshot.size, apiOk: 0, scrapeOk: 0, newsOk: 0, aiOk: 0, saved: 0, errors: 0 };
    const BATCH_SIZE = 5; // Lote de concorrência
    const DELAY_BETWEEN_BATCHES_MS = 1000;

    for (let i = 0; i < snapshot.docs.length; i += BATCH_SIZE) {
        const batch = snapshot.docs.slice(i, i + BATCH_SIZE);

        await Promise.allSettled(batch.map(async (doc, idx) => {
            const prop = doc.data();
            const updates: any = {};
            const itemIndex = i + idx + 1;

            console.log(`\n═══ [${itemIndex}/${snapshot.size}] ${prop.displayName} (${prop.house}) ═══`);

            // ── 2. API (Dados Frios) ──
            let camaraId: number | undefined;
            let senadoId: string | undefined;

            try {
                if (prop.house === 'CAMARA') {
                    const apiData = await client.fetchCamaraProposition(prop.type, prop.number, prop.year);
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
                            tramitacoes: tramitacoes.slice(0, 20),
                            updatedAt: new Date()
                        };
                        if (apiData.statusProposicao?.descricaoSituacao) {
                            updates.currentStatus = apiData.statusProposicao.descricaoSituacao;
                        }
                        console.log(`   📡 API Câmara OK — id=${camaraId}`);
                        stats.apiOk++;
                    }
                } else if (prop.house === 'SENADO') {
                    const apiData = await client.fetchSenadoProposition(prop.type, prop.number, prop.year);
                    if (apiData) {
                        senadoId = apiData.Codigo;
                        updates.apiData = {
                            senadoId: apiData.Codigo,
                            ementa: apiData.Ementa,
                            authors: apiData.Autor,
                            updatedAt: new Date()
                        };
                        console.log(`   📡 API Senado OK — codigo=${senadoId}`);
                        stats.apiOk++;
                    }
                }
            } catch (apiErr: any) {
                console.warn(`   ⚠️ API: ${apiErr.message}`);
            }

            // ── 3. Scraping (Dados Quentes) ──
            try {
                let liveData: ScrapedData | null = null;
                if (prop.house === 'CAMARA' && (camaraId || prop.apiData?.camaraId)) {
                    liveData = await scraper.scrapeCamara(camaraId || prop.apiData.camaraId);
                } else if (prop.house === 'SENADO' && (senadoId || prop.apiData?.senadoId)) {
                    liveData = await scraper.scrapeSenado(senadoId || prop.apiData.senadoId);
                }

                if (liveData) {
                    updates.liveData = liveData;
                    if (liveData.realStatus && liveData.realStatus !== 'Desconhecido') {
                        updates.currentStatus = liveData.realStatus;
                    }
                    console.log(`   🕷️ Scraping OK — status="${liveData.realStatus}" urgência=${liveData.isInUrgency}`);
                    stats.scrapeOk++;
                }
            } catch (scrapeErr: any) {
                console.warn(`   ⚠️ Scraping: ${scrapeErr.message}`);
            }

            // ── 4. News ──
            let newsItems: NewsItem[] = [];
            try {
                newsItems = await news.fetchAllNews(prop.displayName, camaraId);
                if (newsItems.length > 0) {
                    updates.newsHistory = newsItems.slice(0, 30).map(n => ({
                        title: n.title,
                        link: n.link,
                        pubDate: n.pubDate,
                        source: n.source,
                        snippet: (n.snippet || '').substring(0, 300)
                    }));
                    console.log(`   📰 Notícias: ${newsItems.length} encontradas.`);
                    stats.newsOk++;
                }
            } catch (newsErr: any) {
                console.warn(`   ⚠️ Notícias: ${newsErr.message}`);
            }

            // ── 5. AI Analysis (Gemini) ──
            const mergedProp = { ...prop, ...updates };
            const analysis = await analyzeProposition(mergedProp, newsItems);
            if (analysis) {
                updates.aiAnalysis = analysis;
                stats.aiOk++;
            }

            // ── 6. Save to Firestore ──
            if (Object.keys(updates).length > 0) {
                updates.updatedAt = new Date();
                updates.lastSyncAt = new Date();
                try {
                    await doc.ref.update(updates);
                    console.log(`   💾 Gravado no Firestore.`);
                    stats.saved++;
                } catch (saveErr: any) {
                    console.error(`   ❌ Firestore save: ${saveErr.message}`);
                    stats.errors++;
                }
            }
        }));

        // Rate limit delay entre lotes
        if (i + BATCH_SIZE < snapshot.docs.length) {
            console.log(`⏱️ Aguardando ${DELAY_BETWEEN_BATCHES_MS}ms antes do próximo lote...`);
            await new Promise(r => setTimeout(r, DELAY_BETWEEN_BATCHES_MS));
        }
    }

    // ── Final Report ──
    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log('\n\n═══════════════════════════════════════════════════════');
    console.log('  🏁 PIPELINE CONCLUÍDO');
    console.log('═══════════════════════════════════════════════════════');
    console.log(`  ⏱️  Tempo: ${elapsed}s`);
    console.log(`  📋 Total: ${stats.total} proposições`);
    console.log(`  📡 API OK: ${stats.apiOk}`);
    console.log(`  🕷️  Scrape OK: ${stats.scrapeOk}`);
    console.log(`  📰 News OK: ${stats.newsOk}`);
    console.log(`  🤖 IA OK: ${stats.aiOk}`);
    console.log(`  💾 Saved: ${stats.saved}`);
    console.log(`  ❌ Errors: ${stats.errors}`);
    console.log('═══════════════════════════════════════════════════════\n');
}

main().catch(err => {
    console.error('❌ Pipeline fatal:', err);
    process.exit(1);
});
