/**
 * ═══════════════════════════════════════════════════════════
 * AI Enrichment Pipeline — Gemini via Vertex AI (Service Account)
 * ═══════════════════════════════════════════════════════════
 * 
 * Reads propositions from Firestore (fnp-db) that already have
 * apiData/liveData/newsHistory from the master pipeline, then
 * generates AI analysis using Vertex AI with service account OAuth2.
 * 
 * Uso: npx ts-node src/scripts/enrichAI.ts
 */

import * as path from 'path';
import * as https from 'https';
import * as crypto from 'crypto';

const { Firestore } = require('@google-cloud/firestore');

// ── Config ──
const KEY_FILE = path.resolve(__dirname, '../../../fnp-intel-monitor-firebase-adminsdk-fbsvc-b3596573ef.json');
const DATABASE_ID = 'fnp-db';

const serviceAccount = require(KEY_FILE);
const PROJECT_ID = serviceAccount.project_id;
const LOCATION = 'us-central1';

console.log('═══════════════════════════════════════════════════════');
console.log('  🤖 FNP-Intel AI Enrichment Pipeline');
console.log('═══════════════════════════════════════════════════════');
console.log(`  📁 Project: ${PROJECT_ID}`);
console.log(`  🗄️  Database: ${DATABASE_ID}`);
console.log('═══════════════════════════════════════════════════════\n');

const db = new Firestore({
    projectId: PROJECT_ID,
    databaseId: DATABASE_ID,
    keyFilename: KEY_FILE
});

// ═══════════════════════════════════════════════════════════
// Generate OAuth2 Access Token from Service Account (JWT)
// ═══════════════════════════════════════════════════════════
async function getAccessToken(): Promise<string> {
    const now = Math.floor(Date.now() / 1000);
    const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
    const payload = Buffer.from(JSON.stringify({
        iss: serviceAccount.client_email,
        scope: 'https://www.googleapis.com/auth/cloud-platform',
        aud: 'https://oauth2.googleapis.com/token',
        iat: now,
        exp: now + 3600
    })).toString('base64url');

    const signInput = `${header}.${payload}`;
    const sign = crypto.createSign('RSA-SHA256');
    sign.update(signInput);
    const signature = sign.sign(serviceAccount.private_key, 'base64url');

    const jwt = `${signInput}.${signature}`;

    return new Promise((resolve, reject) => {
        const body = `grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=${jwt}`;
        const req = https.request({
            hostname: 'oauth2.googleapis.com',
            port: 443,
            path: '/token',
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                'Content-Length': Buffer.byteLength(body)
            }
        }, (res) => {
            let data = '';
            res.on('data', c => data += c);
            res.on('end', () => {
                try {
                    const json = JSON.parse(data);
                    if (json.access_token) resolve(json.access_token);
                    else reject(new Error(`Token error: ${data}`));
                } catch (e) { reject(e); }
            });
        });
        req.on('error', reject);
        req.write(body);
        req.end();
    });
}

// ═══════════════════════════════════════════════════════════
// Call Gemini via Vertex AI (OAuth2 Bearer Token)
// ═══════════════════════════════════════════════════════════
let cachedToken: string | null = null;
let tokenExpiry = 0;

async function callGemini(systemPrompt: string, userPrompt: string): Promise<string> {
    // Refresh token if expired (1 hour lifetime, refresh at 50 min)
    if (!cachedToken || Date.now() > tokenExpiry) {
        console.log('   🔑 Refreshing OAuth2 token...');
        cachedToken = await getAccessToken();
        tokenExpiry = Date.now() + 50 * 60 * 1000;
    }

    return new Promise((resolve, reject) => {
        const body = JSON.stringify({
            contents: [{ role: "user", parts: [{ text: userPrompt }] }],
            systemInstruction: { parts: [{ text: systemPrompt }] },
            generationConfig: {
                temperature: 0.2,
                maxOutputTokens: 4096,
                topP: 0.8,
                topK: 40
            }
        });

        const options: https.RequestOptions = {
            hostname: `${LOCATION}-aiplatform.googleapis.com`,
            port: 443,
            path: `/v1/projects/${PROJECT_ID}/locations/${LOCATION}/publishers/google/models/gemini-2.0-flash:generateContent`,
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${cachedToken}`,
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
                    reject(new Error(`Gemini ${res.statusCode}: ${data.substring(0, 300)}`));
                }
            });
        });

        req.on('error', reject);
        req.write(body);
        req.end();
    });
}

// ═══════════════════════════════════════════════════════════
// Analyze a single proposition
// ═══════════════════════════════════════════════════════════
async function analyzeProposition(prop: any): Promise<any | null> {
    const newsHistory = prop.newsHistory || [];

    const newsText = newsHistory.length > 0
        ? newsHistory.slice(0, 10).map((n: any, i: number) =>
            `${i + 1}. [${n.pubDate || 'Sem data'}] ${n.title} (${n.source})\n   ${n.snippet || ''}`
        ).join('\n\n')
        : '(Nenhuma notícia encontrada)';

    const tramitacaoText = prop.liveData?.tramitacaoRecente?.length
        ? prop.liveData.tramitacaoRecente.slice(0, 5).map((t: string, i: number) => `${i + 1}. ${t}`).join('\n')
        : '(Sem tramitação recente)';

    const systemPrompt = `Você é o Analista Legislativo Senior da FNP (Frente Nacional de Prefeitos).
Gere um PANORAMA DE IMPACTO MUNICIPAL para o tomador de decisão (Prefeito).

REGRAS:
1. O "Posicionamento FNP" é FONTE DA VERDADE. NÃO invente.
2. NÃO ALUCINE. Se não tem a info, diga "informação não disponível".
3. Responda em português brasileiro. Seja PRECISO e OBJETIVO.
4. Classifique a urgência: CRÍTICA, ALTA, MÉDIA ou BAIXA.`;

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

NOTÍCIAS (${newsHistory.length}):
${newsText}

GERE:
## 1. Resumo Situacional
## 2. Impacto Municipal
## 3. Atores-Chave
## 4. Recomendação Estratégica
## URGÊNCIA: [CRÍTICA/ALTA/MÉDIA/BAIXA]`;

    const aiResponse = await callGemini(systemPrompt, userPrompt);

    if (!aiResponse || aiResponse.trim().length === 0) return null;

    const urgencyMatch = aiResponse.match(/URGÊNCIA:\s*(CRÍTICA|ALTA|MÉDIA|BAIXA)/i);
    const urgencyLevel = urgencyMatch?.[1]?.toUpperCase() || 'INDEFINIDA';

    const resumoMatch = aiResponse.match(/## 1\. Resumo Situacional\s*([\s\S]*?)(?=## 2|$)/i);
    const summary = resumoMatch?.[1]?.trim().split(/(?<=[.!?])\s+/).slice(0, 3).join(' ') || aiResponse.substring(0, 300);

    return {
        summary,
        fullAnalysis: aiResponse,
        urgencyLevel,
        generatedAt: new Date(),
        newsCount: newsHistory.length,
        modelUsed: 'gemini-2.0-flash'
    };
}

// ═══════════════════════════════════════════════════════════
// Main
// ═══════════════════════════════════════════════════════════
async function main() {
    const startTime = Date.now();

    console.log('📋 Lendo proposições do Firestore...');
    const snapshot = await db.collection('propositions').get();
    console.log(`   ${snapshot.size} proposições.\n`);

    let aiOk = 0, aiSkip = 0, aiError = 0;

    for (let i = 0; i < snapshot.docs.length; i++) {
        const doc = snapshot.docs[i];
        const prop = doc.data();

        console.log(`[${i + 1}/${snapshot.size}] ${prop.displayName}`);

        // Skip if already has AI analysis
        if (prop.aiAnalysis?.fullAnalysis) {
            console.log('   ⏭️ Já tem análise IA, pulando.');
            aiSkip++;
            continue;
        }

        try {
            const analysis = await analyzeProposition(prop);
            if (analysis) {
                await doc.ref.update({
                    aiAnalysis: analysis,
                    updatedAt: new Date()
                });
                console.log(`   ✅ IA: ${analysis.urgencyLevel} (${analysis.fullAnalysis.length} chars)`);
                aiOk++;
            } else {
                console.warn('   ⚠️ Resposta vazia');
            }
        } catch (err: any) {
            console.error(`   ❌ ${err.message.substring(0, 100)}`);
            aiError++;
        }

        // Rate limit: Gemini has 15 RPM for free tier
        await new Promise(r => setTimeout(r, 4500));
    }

    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log('\n═══════════════════════════════════════════════════════');
    console.log(`  🏁 AI Enrichment: ${aiOk} OK, ${aiSkip} skipped, ${aiError} errors (${elapsed}s)`);
    console.log('═══════════════════════════════════════════════════════\n');
}

main().catch(err => {
    console.error('❌ Fatal:', err);
    process.exit(1);
});
