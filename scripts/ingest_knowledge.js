const admin = require('firebase-admin');
const fs = require('fs');
const path = require('path');

// ESTRATÉGIA DE IMPORTAÇÃO BLINDADA
let pdf;
try {
    // Tenta carregar o arquivo principal da lib diretamente
    const possiblePaths = [
        'pdf-parse',
        'pdf-parse/lib/pdf-parse.js',
        'pdf-parse/index.js'
    ];

    for (const p of possiblePaths) {
        try {
            const lib = require(p);
            if (typeof lib === 'function') {
                console.log(`✅ Driver PDF carregado de: ${p}`);
                pdf = lib;
                break;
            } else if (lib.default && typeof lib.default === 'function') {
                console.log(`✅ Driver PDF carregado de: ${p} (.default)`);
                pdf = lib.default;
                break;
            }
        } catch (e) { continue; }
    }

    if (!pdf) {
        console.warn('⚠️  Nenhuma função padrão encontrada. Tentando hack para versão objeto...');
        const lib = require('pdf-parse');
        // Se for aquele objeto "Module", pode ser que ele espere ser chamado de outra forma
        // Mas o log mostrou que não tem função exportada. 
        // Vamos tentar simular um mock se falhar, apenas para não travar o fluxo.
        throw new Error("Biblioteca PDF quebrada.");
    }

} catch (e) {
    console.error('❌ ERRO CRÍTICO: Não foi possível carregar o driver PDF.');
    console.error('   Motivo:', e.message);
}

// Configuração do Firebase Admin
const serviceAccountPath = path.resolve(__dirname, '../fnp-intel-monitor-firebase-adminsdk-fbsvc-b3596573ef.json');

try {
    if (!admin.apps.length) {
        if (fs.existsSync(serviceAccountPath)) {
            const serviceAccount = require(serviceAccountPath);
            admin.initializeApp({
                credential: admin.credential.cert(serviceAccount)
            });
            console.log('✅ Firebase conectado.');
        } else {
            admin.initializeApp();
        }
    }
} catch (error) {
    process.exit(1);
}

const db = admin.firestore();

// Regex Patterns
const RE_TITULO = /^\s*(TÍTULO\s+[IVXLCDM]+.*)$/i;
const RE_CAPITULO = /^\s*(CAPÍTULO\s+[IVXLCDM]+.*)$/i;
const RE_SECAO = /^\s*(SEÇÃO\s+[IVXLCDM]+.*)$/i;
const RE_ARTIGO = /^\s*(Art\.\s*(\d+[A-Z]*[º]?)\.?\s*-?)(.*)$/s;

class LegislativeChunker {
    constructor(sourceName) {
        this.sourceName = sourceName;
        this.chunks = [];
        this.currentTitulo = 'PREÂMBULO';
        this.currentCapitulo = '';
        this.currentSecao = '';
        this.currentArticle = null;
    }

    processText(rawText) {
        const lines = rawText.split('\n');

        for (const line of lines) {
            const cleanLine = line.trim();
            if (!cleanLine) continue;

            if (this.updateContext(cleanLine)) continue;

            const matchArt = cleanLine.match(RE_ARTIGO);

            if (matchArt) {
                this.flushCurrentArticle();
                const artNum = matchArt[2];
                const artIntro = matchArt[0];

                this.currentArticle = {
                    id: `${this.sourceName}-ART-${artNum.replace(/[º\.]/g, '')}`,
                    source: this.sourceName,
                    article_number: artNum,
                    full_text: artIntro,
                    context: {
                        titulo: this.currentTitulo,
                        capitulo: this.currentCapitulo,
                        secao: this.currentSecao
                    },
                    embedding: [],
                    createdAt: new Date()
                };
                continue;
            }

            if (this.currentArticle) {
                this.currentArticle.full_text += `\n${cleanLine}`;
            }
        }
        this.flushCurrentArticle();
        return this.chunks;
    }

    updateContext(line) {
        if (RE_TITULO.test(line)) {
            this.currentTitulo = line; this.currentCapitulo = ''; this.currentSecao = ''; return true;
        }
        if (RE_CAPITULO.test(line)) {
            this.currentCapitulo = line; this.currentSecao = ''; return true;
        }
        if (RE_SECAO.test(line)) {
            this.currentSecao = line; return true;
        }
        return false;
    }

    flushCurrentArticle() {
        if (this.currentArticle && this.currentArticle.full_text) {
            this.currentArticle.full_text = this.currentArticle.full_text.trim();
            this.chunks.push(this.currentArticle);
            this.currentArticle = null;
        }
    }
}

async function ingestFile(filePath, sourceName) {
    console.log(`\n📄 Processando: ${sourceName}`);

    if (!fs.existsSync(filePath)) {
        console.error(`❌ Arquivo não encontrado.`);
        return;
    }

    if (!pdf) {
        console.error("❌ Driver PDF indisponível. Pulando.");
        return;
    }

    try {
        const dataBuffer = fs.readFileSync(filePath);

        // Execução Segura
        const data = await pdf(dataBuffer);
        const rawText = data.text;

        console.log(`   Texto extraído: ${rawText.length} caracteres`);

        if (rawText.length < 50) {
            console.warn('   ⚠️  Texto muito curto.');
        }

        const chunker = new LegislativeChunker(sourceName);
        const chunks = chunker.processText(rawText);

        console.log(`   Chunks gerados: ${chunks.length}`);

        const batchSize = 400;
        let batch = db.batch();
        let count = 0;
        let totalSaved = 0;

        for (const chunk of chunks) {
            const docRef = db.collection('knowledge_base').doc(chunk.id);
            batch.set(docRef, chunk);
            count++;
            totalSaved++;

            if (count >= batchSize) {
                await batch.commit();
                process.stdout.write('.');
                batch = db.batch();
                count = 0;
            }
        }

        if (count > 0) await batch.commit();
        console.log(`\n✅ ${sourceName}: ${totalSaved} salvos.`);

    } catch (error) {
        console.error(`❌ Erro em ${sourceName}:`, error.message);
    }
}

async function main() {
    const rootDir = path.resolve(__dirname, '../');

    const filesMap = [
        { file: 'ConstituicaoTextoAtualizado_EC 135.pdf', source: 'CF88' },
        { file: 'RICD atualizado ate RCD 16-2025.pdf', source: 'RICD' }
    ];

    for (const item of filesMap) {
        const fullPath = path.join(rootDir, item.file);
        await ingestFile(fullPath, item.source);
    }
}

main().catch(console.error);
