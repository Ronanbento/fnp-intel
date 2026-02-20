/**
 * ═══════════════════════════════════════════════════════════
 * Seed: 39 Proposições Prioritárias FNP
 * ═══════════════════════════════════════════════════════════
 * Lê o CSV de monitoramento e popula o Firestore.
 * Uso: npx ts-node functions/src/scripts/seedPrioritarias.ts
 */

import * as admin from 'firebase-admin';
import * as fs from 'fs';
import * as path from 'path';

// ── Init ──
const serviceAccountPath = path.resolve(__dirname, '../../../fnp-intel-monitor-firebase-adminsdk-fbsvc-8e7c854d21.json');
const serviceAccount = require(serviceAccountPath);

const app = admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
});

// Use the named database 'fnp-db'
const { initializeFirestore } = require('firebase-admin/firestore');
let db: admin.firestore.Firestore;
try {
    db = initializeFirestore(app, {}, 'fnp-db');
} catch {
    // Fallback to default if fnp-db doesn't exist
    db = admin.firestore();
    console.warn('⚠️ fnp-db not found, using default database');
}

// ── CSV Parser simplificado (trata aspas e vírgulas internas) ──
function parseCSVLine(line: string): string[] {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"') {
            inQuotes = !inQuotes;
        } else if (char === ',' && !inQuotes) {
            result.push(current.trim());
            current = '';
        } else {
            current += char;
        }
    }
    result.push(current.trim());
    return result;
}

// ── Mapear posição FNP do CSV para enum ──
function mapPosition(pos: string): 'SUPPORT' | 'BLOCK' | 'WATCH' | 'NEUTRAL' {
    const lower = pos.toLowerCase();
    if (lower.includes('apoio') || lower.includes('favoráve')) return 'SUPPORT';
    if (lower.includes('barrar') || lower.includes('contrário') || lower.includes('contra')) return 'BLOCK';
    if (lower.includes('monitorar') || lower.includes('preocupação')) return 'WATCH';
    return 'NEUTRAL';
}

// ── Mapear prioridade do CSV ──
function mapPriority(prioText: string): 'ALTA' | 'MEDIA' | 'BAIXA' {
    const lower = prioText.toLowerCase();
    if (lower.includes('alta') || lower.includes('ameaça') || lower.includes('alerta') || lower.includes('barrar') || lower.includes('estratégic') || lower.includes('vitória')) return 'ALTA';
    if (lower.includes('média') || lower.includes('media')) return 'MEDIA';
    if (lower.includes('baixa')) return 'BAIXA';
    return 'ALTA'; // default para prioridades não especificadas
}

// ── Mapear casa ──
function mapHouse(local: string): 'CAMARA' | 'SENADO' {
    const lower = local.toLowerCase();
    if (lower.includes('senado')) return 'SENADO';
    if (lower.includes('congresso')) return 'CAMARA'; // default
    return 'CAMARA';
}

// ── Gerar ID único ──
function generateId(proposicao: string): string {
    // "PL 5473/2025" → "pl-5473-2025"
    return proposicao
        .toLowerCase()
        .replace(/\s+/g, '-')
        .replace(/\//g, '-')
        .replace(/\./g, '')
        .replace(/[^a-z0-9-]/g, '');
}

// ── Extrair tipo/número/ano ──
function parseProposicaoName(name: string): { type: string; number: number; year: number } {
    const match = name.match(/^([A-Z]+)\s*\.?\s*(\d+(?:\.\d+)?)\s*\/\s*(\d{4})/i);
    if (match) {
        return {
            type: match[1].toUpperCase(),
            number: parseInt(match[2].replace('.', '')),
            year: parseInt(match[3])
        };
    }
    return { type: 'PL', number: 0, year: 2025 };
}

async function main() {
    const csvPath = path.resolve(__dirname, '../../../Legislativo - Monitoramento - Prioridades.csv');

    if (!fs.existsSync(csvPath)) {
        console.error('❌ CSV não encontrado:', csvPath);
        process.exit(1);
    }

    const content = fs.readFileSync(csvPath, 'utf-8');
    const lines = content.split('\n').filter(l => l.trim().length > 0);

    // Pular header
    const dataLines = lines.slice(1);
    console.log(`📋 ${dataLines.length} proposições encontradas no CSV.`);

    const batch = db.batch();
    let count = 0;

    for (const line of dataLines) {
        const cols = parseCSVLine(line);
        if (cols.length < 7 || !cols[0]) continue;

        const [proposicao, ementa, tema, status, impacto, prioridade, local, proximos, interlocutores, acoes, posicionamento, riscos] = cols;

        const parsed = parseProposicaoName(proposicao);
        const docId = generateId(proposicao);

        const doc = {
            id: docId,
            displayName: proposicao.trim(),
            shortSummary: ementa || '',
            theme: tema || 'Geral',
            municipalImpact: impacto || '',
            currentStatus: status || 'Em tramitação',
            house: mapHouse(local || ''),
            fnpPosition: mapPosition(posicionamento || prioridade || ''),
            priority: mapPriority(prioridade || ''),

            // Metadados extendidos do CSV
            type: parsed.type,
            number: parsed.number,
            year: parsed.year,
            interlocutores: interlocutores || '',
            proximosEventos: proximos || '',
            acoesIncidencia: acoes || '',
            riscosOportunidades: riscos || '',

            // Campos para sync futuro
            apiData: {},
            liveData: null,
            newsHistory: [],
            aiAnalysis: null,
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
            lastSyncAt: null,
            lastEnrichedAt: null,
            isPriority: true,  // Flag que marca como prioritária FNP
        };

        const ref = db.collection('propositions').doc(docId);
        batch.set(ref, doc, { merge: true }); // merge: não sobrescreve dados existentes
        count++;
        console.log(`   ✅ ${docId} — ${proposicao.trim()} [${doc.fnpPosition}/${doc.priority}]`);
    }

    console.log(`\n💾 Gravando ${count} proposições no Firestore...`);
    await batch.commit();
    console.log(`🏁 Seed concluído: ${count} proposições prioritárias inseridas.`);
    process.exit(0);
}

main().catch(err => {
    console.error('❌ Erro fatal:', err);
    process.exit(1);
});
